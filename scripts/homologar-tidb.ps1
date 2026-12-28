# Run in a normal interactive PowerShell. Only synthetic data in the disposable TiDB instance.
param(
  [string]$DbHost='gateway01.sa-east-1.prod.aws.tidbcloud.com',
  [int]$Port=4000,
  [string]$DbUsername,
  [string]$CaFile,
  [switch]$ValidateBackup,
  [string]$MySqlHome='C:\Program Files\MySQL\MySQL Server 8.0',
  [int]$RestorePort=33307
)
$ErrorActionPreference='Stop'
if ($DbHost -notmatch '^[a-z0-9][a-z0-9.-]*\.tidbcloud\.com$' -or $Port -lt 1 -or $Port -gt 65535) { throw 'Use the official TiDB Cloud hostname and port.' }
if ((Read-Host 'Confirm the disposable instance name (minerva-homologacao)') -cne 'minerva-homologacao') { throw 'Cancelled: do not run against production.' }
if (-not $DbUsername) { $DbUsername=Read-Host 'TiDB Username from Connect (including the instance prefix)' }
if ([string]::IsNullOrWhiteSpace($DbUsername)) { throw 'Username is required.' }
if ($CaFile) { $CaFile=(Resolve-Path -LiteralPath $CaFile).Path }
$credential=Read-Host 'Password of this disposable instance' -AsSecureString
if ($credential.Length -eq 0) { throw 'Password is required.' }
$keys=@('MINERVA_E2E_MYSQL','MINERVA_E2E_DB_USERNAME','MINERVA_E2E_DB_PASSWORD','MINERVA_E2E_DB_PORT','MINERVA_MYSQL_BIN','MINERVA_E2E_DB_CA','MINERVA_E2E_TIDB_HOST','MINERVA_E2E_REMOTE_DISPOSABLE')
$saved=@{}; foreach ($key in $keys) { $saved[$key]=[Environment]::GetEnvironmentVariable($key,'Process') }
$temporaryCa=$null
Push-Location (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
try {
  $env:MINERVA_E2E_MYSQL='1'
  $env:MINERVA_E2E_TIDB_HOST=$DbHost
  $env:MINERVA_E2E_DB_PORT=[string]$Port
  $env:MINERVA_E2E_DB_USERNAME=$DbUsername
  $env:MINERVA_E2E_DB_PASSWORD=[System.Net.NetworkCredential]::new('', $credential).Password
  $env:MINERVA_E2E_REMOTE_DISPOSABLE='1'
  Remove-Item Env:MINERVA_MYSQL_BIN,Env:MINERVA_E2E_DB_CA -ErrorAction SilentlyContinue
  if ($ValidateBackup -and -not $CaFile) {
    # TiDB's Connect panel specifies ISRG Root X1. Use Node's trusted bundled copy;
    # never download or accept an unverified server certificate.
    $temporaryCa=Join-Path ([IO.Path]::GetTempPath()) ('minerva-tidb-ca-'+[guid]::NewGuid().ToString('N')+'.pem')
    node.exe -e "const {rootCertificates}=require('node:tls');const {X509Certificate}=require('node:crypto');const ca=rootCertificates.find(pem=>new X509Certificate(pem).subject.split('\n').includes('CN=ISRG Root X1'));if(!ca)throw Error('ISRG Root X1 unavailable; supply -CaFile');require('node:fs').writeFileSync(process.argv[1],ca+'\n',{flag:'wx'});" $temporaryCa
    if ($LASTEXITCODE -ne 0) { throw 'Unable to prepare trusted CA; use -CaFile from official TiDB Connect instructions.' }
    $CaFile=$temporaryCa
  }
  if ($CaFile) { $env:MINERVA_E2E_DB_CA=$CaFile }
  if ($ValidateBackup) {
    & (Join-Path $PSScriptRoot 'homologar-mysql-local.ps1') -MySqlHome $MySqlHome -Port $RestorePort -RemoteRestore
    Write-Host 'TiDB backup and isolated local MySQL restoration passed. External storage and remote TiDB restore still require validation.'
  } else {
    npm.cmd run test:e2e -- --runInBand
    if ($LASTEXITCODE -ne 0) { throw 'TiDB homologation failed. Do not deploy.' }
    Write-Host 'TiDB HTTP integration passed. Native backup and remote restore still require validation.'
  }
} finally {
  foreach ($key in $keys) { [Environment]::SetEnvironmentVariable($key,$saved[$key],'Process') }
  if ($temporaryCa -and (Test-Path -LiteralPath $temporaryCa)) { Remove-Item -LiteralPath $temporaryCa -Force }
  $credential.Dispose()
  Pop-Location
}
