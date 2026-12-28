# Run in a normal interactive PowerShell. Only synthetic data in the disposable TiDB instance.
param(
  [string]$DbHost='gateway01.sa-east-1.prod.aws.tidbcloud.com',
  [int]$Port=4000,
  [string]$DbUsername,
  [string]$CaFile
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
Push-Location (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
try {
  $env:MINERVA_E2E_MYSQL='1'
  $env:MINERVA_E2E_TIDB_HOST=$DbHost
  $env:MINERVA_E2E_DB_PORT=[string]$Port
  $env:MINERVA_E2E_DB_USERNAME=$DbUsername
  $env:MINERVA_E2E_DB_PASSWORD=[System.Net.NetworkCredential]::new('', $credential).Password
  $env:MINERVA_E2E_REMOTE_DISPOSABLE='1'
  Remove-Item Env:MINERVA_MYSQL_BIN,Env:MINERVA_E2E_DB_CA -ErrorAction SilentlyContinue
  if ($CaFile) { $env:MINERVA_E2E_DB_CA=$CaFile }
  npm.cmd run test:e2e -- --runInBand
  if ($LASTEXITCODE -ne 0) { throw 'TiDB homologation failed. Do not deploy.' }
  Write-Host 'TiDB HTTP integration passed. Native backup and remote restore still require validation.'
} finally {
  foreach ($key in $keys) { [Environment]::SetEnvironmentVariable($key,$saved[$key],'Process') }
  $credential.Dispose()
  Pop-Location
}
