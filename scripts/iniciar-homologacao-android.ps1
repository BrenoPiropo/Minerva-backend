# Run from an ordinary local PowerShell, outside the restricted agent sandbox.
# Synthetic MySQL on 33310 and API on 3100; never uses the existing database.
param([string]$MySqlHome='C:\Program Files\MySQL\MySQL Server 8.0')
$ErrorActionPreference='Stop'
$backend=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$frontend=(Resolve-Path (Join-Path $backend '..\AppEnglish')).Path
$base=(Resolve-Path -LiteralPath $MySqlHome).Path
$mysql=(Resolve-Path -LiteralPath (Join-Path $base 'bin\mysqld.exe')).Path
foreach($port in @(3100,33310)){
 $listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$port)
 try{$listener.Start()}catch{throw "Port $port unavailable; do not stop unrelated processes."}finally{$listener.Stop()}
}
if(!(adb.exe devices | Select-String '^emulator-[0-9]+\s+device\s*$')){throw 'Start the Android emulator in Android Studio first.'}
$parent=(Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path
$dir=Join-Path $parent ('minerva-android-fixture-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $dir|Out-Null
$dir=(Resolve-Path -LiteralPath $dir).Path
$data=Join-Path $dir 'data';$init=Join-Path $dir 'init.sql';$err=Join-Path $dir 'mysql.log'
$password='Fixture-'+[guid]::NewGuid().ToString('N')
$schema='minerva_android_fixture'
$envs=@{
 NODE_ENV='test';DB_HOST='127.0.0.1';DB_PORT='33310';DB_USERNAME='root';DB_PASSWORD=$password;DB_DATABASE=$schema
 DB_SSL='true';DB_SSL_CA_FILE=(Join-Path $data 'ca.pem');DB_SSL_CA='';DB_SYNCHRONIZE='false';PORT='3100';BIND_HOST='127.0.0.1'
 JWT_SECRET=([guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'));JWT_EXPIRES_IN='1h';ADMIN_USER_IDS='';CORS_ORIGIN=''
 MINERVA_JOURNAL_DIR=(Join-Path $dir 'journal');MINERVA_JOURNAL_KEY=([guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N'))
 MINERVA_ANDROID_HOMOLOGATION='1';EXPO_PUBLIC_API_URL='http://10.0.2.2:3100/'
 ANDROID_HOME='C:\Android\Sdk';JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'
}
$saved=@{};foreach($key in $envs.Keys){$saved[$key]=[Environment]::GetEnvironmentVariable($key,'Process');[Environment]::SetEnvironmentVariable($key,$envs[$key],'Process')}
$mysqlProcess=$null;$apiProcess=$null
Push-Location $backend
try{
 $common=@('--no-defaults',('--basedir="'+$base+'"'),('--datadir="'+$data+'"'),('--log-error="'+$err+'"'))
 $setup=Start-Process -FilePath $mysql -ArgumentList ($common+@('--initialize-insecure')) -WindowStyle Hidden -PassThru -Wait
 if($setup.ExitCode -ne 0){throw 'Synthetic MySQL initialization failed.'}
 [IO.File]::WriteAllText($init,"ALTER USER 'root'@'localhost' IDENTIFIED BY '$password'; CREATE DATABASE $schema CHARACTER SET utf8mb4;")
 $mysqlProcess=Start-Process -FilePath $mysql -ArgumentList ($common+@('--bind-address=127.0.0.1','--port=33310','--mysqlx=OFF','--skip-log-bin',('--init-file="'+$init+'"'),('--pid-file="'+(Join-Path $dir 'mysql.pid')+'"'))) -WindowStyle Hidden -PassThru
 $ready=$false;$limit=(Get-Date).AddSeconds(90)
 while((Get-Date)-lt $limit){
  $mysqlProcess.Refresh();if($mysqlProcess.HasExited){throw 'Synthetic MySQL exited.'}
  node.exe -e "require('mysql2/promise').createConnection({host:process.env.DB_HOST,port:Number(process.env.DB_PORT),user:process.env.DB_USERNAME,password:process.env.DB_PASSWORD,database:process.env.DB_DATABASE,ssl:{ca:require('fs').readFileSync(process.env.DB_SSL_CA_FILE),rejectUnauthorized:true},connectTimeout:1000}).then(c=>c.end()).catch(()=>process.exit(1))" 2>$null
  if($LASTEXITCODE -eq 0){$ready=$true;break};Start-Sleep -Seconds 1
 }
 if(!$ready){throw 'Synthetic MySQL did not respond.'}
 Remove-Item -LiteralPath $init -Force
 npm.cmd run build;if($LASTEXITCODE -ne 0){throw 'Backend build failed.'}
 New-Item -ItemType Directory -Path $env:MINERVA_JOURNAL_DIR|Out-Null
 npm.cmd run backup:ops -- init-journal;if($LASTEXITCODE -ne 0){throw 'Journal init failed.'}
 npm.cmd run migration:run;if($LASTEXITCODE -ne 0){throw 'Synthetic migrations failed.'}
 # Seed vocabulary using the same WordService tested in the backend; no admin HTTP endpoint.
 node.exe -e "const {NestFactory}=require('@nestjs/core');const {AppModule}=require('./dist/app.module');const {WordService}=require('./dist/word/word.service');(async()=>{const app=await NestFactory.createApplicationContext(AppModule,{logger:false});try{await app.get(WordService).seedWords()}finally{await app.close()}})().catch(()=>process.exit(1))"
 if($LASTEXITCODE -ne 0){throw 'Synthetic seed failed.'}
 $apiProcess=Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList 'dist/main.js' -WorkingDirectory $backend -RedirectStandardOutput (Join-Path $dir 'api.log') -RedirectStandardError (Join-Path $dir 'api-error.log') -PassThru -WindowStyle Hidden
 $ready=$false;$limit=(Get-Date).AddSeconds(60)
 while((Get-Date)-lt $limit){try{if((Invoke-RestMethod 'http://127.0.0.1:3100/ready' -TimeoutSec 2).status -eq 'ready'){$ready=$true;break}}catch{};Start-Sleep -Seconds 1}
 if(!$ready){throw 'Fixture API not ready.'}
 Pop-Location;Push-Location $frontend
 if(!(Test-Path -LiteralPath 'android/app/build.gradle')){
  & .\node_modules\.bin\expo.cmd prebuild --platform android --no-install
  if($LASTEXITCODE -ne 0){throw 'Android prebuild failed.'}
 }
 if(!(Select-String -LiteralPath 'android/app/build.gradle' -SimpleMatch 'br.com.brenopiropo.minerva.homologacao')){throw 'Native project not isolated; do not overwrite or install the normal application.'}
 Write-Host 'Register a synthetic account (example.test) only. Exit Expo with Ctrl+C to discard fixture.'
 & .\node_modules\.bin\expo.cmd run:android
}finally{
 if($apiProcess){$apiProcess.Refresh();if(!$apiProcess.HasExited){Stop-Process -Id $apiProcess.Id -Force;$apiProcess.WaitForExit()}}
 if($mysqlProcess){$mysqlProcess.Refresh();if(!$mysqlProcess.HasExited){Stop-Process -Id $mysqlProcess.Id -Force;$mysqlProcess.WaitForExit()}}
 foreach($key in $saved.Keys){[Environment]::SetEnvironmentVariable($key,$saved[$key],'Process')}
 Pop-Location
 $resolved=(Resolve-Path -LiteralPath $dir).Path
 if([IO.Path]::GetDirectoryName($resolved) -eq $parent -and [IO.Path]::GetFileName($resolved) -match '^minerva-android-fixture-[0-9a-f]{32}$'){Remove-Item -LiteralPath $resolved -Recurse -Force}
}
