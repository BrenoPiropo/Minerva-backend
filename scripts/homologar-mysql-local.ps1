# Isolated native MySQL alternative for Windows when Docker is unavailable.
# No application .env, existing database, service, or MySQL data directory is used.
param([string]$MySqlHome='C:\Program Files\MySQL\MySQL Server 8.0',[int]$Port=33307,[switch]$RemoteRestore)
$ErrorActionPreference='Stop'
if($RemoteRestore -and ($env:MINERVA_E2E_REMOTE_DISPOSABLE -ne '1' -or $env:MINERVA_E2E_TIDB_HOST -notmatch '^[a-z0-9][a-z0-9.-]*\.tidbcloud\.com$' -or -not $env:MINERVA_E2E_DB_CA)){throw 'Remote restore drill requires an explicitly disposable TiDB source and verified TLS CA.'}
$backend=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$mysql=(Resolve-Path -LiteralPath (Join-Path $MySqlHome 'bin\mysqld.exe')).Path
$base=(Resolve-Path -LiteralPath $MySqlHome).Path
if($Port -lt 1024 -or $Port -gt 65535 -or $Port -eq 3306){throw 'Use a dedicated non-default test port.'}
$listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,$Port)
try {$listener.Start()} catch {throw "Dedicated port $Port unavailable."} finally {$listener.Stop()}
$parent=(Resolve-Path -LiteralPath ([IO.Path]::GetTempPath())).Path
$dir=Join-Path $parent ('minerva-e2e-native-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $dir | Out-Null
$dir=(Resolve-Path -LiteralPath $dir).Path
$data=Join-Path $dir 'data'
$init=Join-Path $dir 'init.sql'
$err=Join-Path $dir 'mysql-error.log'
$password='Fixture-'+[guid]::NewGuid().ToString('N')
$keys=@('MINERVA_E2E_MYSQL','MINERVA_E2E_DB_USERNAME','MINERVA_E2E_DB_PASSWORD','MINERVA_E2E_DB_PORT','MINERVA_MYSQL_BIN','MINERVA_E2E_DB_CA','MINERVA_E2E_TIDB_HOST','MINERVA_E2E_REMOTE_DISPOSABLE','MINERVA_E2E_RESTORE_PORT','MINERVA_E2E_RESTORE_PASSWORD','MINERVA_E2E_RESTORE_CA')
$saved=@{};foreach($key in $keys){$saved[$key]=[Environment]::GetEnvironmentVariable($key,'Process')}
$process=$null
Push-Location $backend
try {
  if(!$RemoteRestore){Remove-Item Env:MINERVA_E2E_TIDB_HOST,Env:MINERVA_E2E_REMOTE_DISPOSABLE -ErrorAction SilentlyContinue}
  $env:MINERVA_E2E_RESTORE_PORT=[string]$Port; $env:MINERVA_E2E_RESTORE_PASSWORD=$password; $env:MINERVA_E2E_RESTORE_CA=Join-Path $data 'ca.pem'
  $common=@('--no-defaults',('--basedir="'+$base+'"'),('--datadir="'+$data+'"'),('--log-error="'+$err+'"'))
  $setup=Start-Process -FilePath $mysql -ArgumentList ($common+@('--initialize-insecure')) -WindowStyle Hidden -PassThru -Wait
  if($setup.ExitCode -ne 0){throw "Native MySQL initialization failed (exit $($setup.ExitCode))."}
  [IO.File]::WriteAllText($init, "ALTER USER 'root'@'localhost' IDENTIFIED BY '$password';")
  $process=Start-Process -FilePath $mysql -ArgumentList ($common+@('--bind-address=127.0.0.1',"--port=$Port",'--mysqlx=OFF','--skip-log-bin',('--init-file="'+$init+'"'),('--pid-file="'+(Join-Path $dir 'mysql.pid')+'"'))) -WindowStyle Hidden -PassThru
  $env:MINERVA_E2E_MYSQL='1'; $env:MINERVA_MYSQL_BIN=Join-Path $base 'bin'
  if(!$RemoteRestore){$env:MINERVA_E2E_DB_USERNAME='root';$env:MINERVA_E2E_DB_PASSWORD=$password;$env:MINERVA_E2E_DB_PORT=[string]$Port;$env:MINERVA_E2E_DB_CA=$env:MINERVA_E2E_RESTORE_CA}
  $ready=$false;$limit=(Get-Date).AddSeconds(90)
  while((Get-Date) -lt $limit){
   $process.Refresh();if($process.HasExited){throw "Native MySQL exited ($($process.ExitCode))."}
   node.exe -e "require('mysql2/promise').createConnection({host:'127.0.0.1',port:Number(process.env.MINERVA_E2E_RESTORE_PORT),user:'root',password:process.env.MINERVA_E2E_RESTORE_PASSWORD,connectTimeout:1000,ssl:{ca:require('fs').readFileSync(process.env.MINERVA_E2E_RESTORE_CA),rejectUnauthorized:true}}).then(c=>c.end()).catch(()=>process.exit(1))" 2>$null
   if($LASTEXITCODE -eq 0){$ready=$true;break}
   Start-Sleep -Seconds 1
  }
  if(!$ready){throw 'Native MySQL did not become ready.'}
  Remove-Item -LiteralPath $init -Force
  Write-Output "Isolated native MySQL ready on port $Port."
  npm.cmd run test:e2e -- --runInBand
  if($LASTEXITCODE -ne 0){throw 'MySQL E2E failed.'}
} finally {
  if($process){$process.Refresh();if(!$process.HasExited){
    # Graceful shutdown via dedicated connection, never target a Windows service.
    node.exe -e "require('mysql2/promise').createConnection({host:'127.0.0.1',port:Number(process.env.MINERVA_E2E_RESTORE_PORT),user:'root',password:process.env.MINERVA_E2E_RESTORE_PASSWORD,connectTimeout:1000,ssl:{ca:require('fs').readFileSync(process.env.MINERVA_E2E_RESTORE_CA),rejectUnauthorized:true}}).then(async c=>{try{await c.query('SHUTDOWN')}finally{await c.end()}}).catch(()=>process.exit(1))" 2>$null
    if(!$process.WaitForExit(10000)){Stop-Process -Id $process.Id -Force; $process.WaitForExit()}
  }}
  foreach($key in $keys){[Environment]::SetEnvironmentVariable($key,$saved[$key],'Process')}
  Pop-Location
  # Verify exact resolved target before deleting only the newly created test data.
  $resolved=(Resolve-Path -LiteralPath $dir).Path
  if([IO.Path]::GetDirectoryName($resolved) -eq $parent -and [IO.Path]::GetFileName($resolved) -match '^minerva-e2e-native-[0-9a-f]{32}$'){Remove-Item -LiteralPath $resolved -Recurse -Force}
}
