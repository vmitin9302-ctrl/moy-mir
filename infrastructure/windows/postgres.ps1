#requires -Version 7.4
[CmdletBinding()]
param(
    [Parameter(Mandatory, Position=0)]
    [ValidateSet('setup','start','stop','status')]
    [string] $Command,
    [string] $WorkDir,
    [ValidateRange(1024,65535)]
    [int] $Port = 55847
)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Windows x64 is required.' }
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$local = Join-Path $root '.local'
$urlFile = Join-Path $local 'postgres-admin.url'
if (-not $WorkDir) { $WorkDir = Join-Path $local 'postgres18' }
$WorkDir = [IO.Path]::GetFullPath($WorkDir, $PWD.Path)
$bin = Join-Path $WorkDir 'pgsql/bin'
$data = Join-Path $WorkDir 'data'
$ctl = Join-Path $bin 'pg_ctl.exe'
$log = Join-Path $WorkDir 'postgres.log'
$archive = 'postgresql-18.7-4-windows-x64-binaries.zip'
$expected = 'c9bf7cec5fc3943bd89a3212db22d23394b1b14fa021432395bd1cbd05e77347'

function Write-PrivateFile([string]$Path, [string]$Value) {
    $file = [IO.File]::Open($Path, 'CreateNew', 'Write', 'None')
    $file.Dispose()
    $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = Get-Acl -LiteralPath $Path
    $acl.SetAccessRuleProtection($true, $false)
    $acl.SetAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid, 'FullControl', 'Allow'))
    Set-Acl -LiteralPath $Path -AclObject $acl
    [IO.File]::WriteAllText($Path, $Value)
}

function Start-LocalDatabase {
    & $ctl -D $data -l $log -w -t 45 start
    if ($LASTEXITCODE) { throw 'PostgreSQL startup failed. Inspect postgres.log.' }
}

if ($Command -ne 'setup') {
    if (-not (Test-Path -LiteralPath (Join-Path $data 'PG_VERSION'))) { throw 'Run setup first or supply the original WorkDir.' }
    switch ($Command) {
        'start' { Start-LocalDatabase }
        'stop' {
            & $ctl -D $data -w -m fast stop
            if ($LASTEXITCODE) { throw 'PostgreSQL shutdown failed.' }
        }
        'status' { & $ctl -D $data status; exit $LASTEXITCODE }
    }
    return
}

if ((Test-Path -LiteralPath $data) -or (Test-Path -LiteralPath $urlFile)) {
    throw 'Existing data or credentials found. Use start for an initialized cluster.'
}
[IO.Directory]::CreateDirectory($local) | Out-Null
[IO.Directory]::CreateDirectory($WorkDir) | Out-Null
$zip = Join-Path $WorkDir $archive
if (-not (Test-Path -LiteralPath $zip)) {
    Invoke-WebRequest "https://get.enterprisedb.com/postgresql/$archive" -OutFile $zip
}
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $expected) { throw 'EDB SHA256 mismatch.' }
& tar.exe -xf $zip -C $WorkDir pgsql/bin pgsql/lib pgsql/share
if ($LASTEXITCODE) { throw 'Extraction failed.' }

$pw = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$pwFile = Join-Path $WorkDir ([IO.Path]::GetRandomFileName())
Write-PrivateFile $pwFile $pw
try {
    & (Join-Path $bin 'initdb.exe') -D $data -U postgres -A scram-sha-256 "--pwfile=$pwFile" --locale=C --encoding=UTF8
    if ($LASTEXITCODE) { throw 'PostgreSQL initialization failed.' }
} finally {
    [IO.File]::Delete($pwFile)
}
Add-Content -LiteralPath (Join-Path $data 'postgresql.conf') -Encoding ascii -Value @(
    "listen_addresses = '127.0.0.1'",
    "port = $Port",
    "password_encryption = 'scram-sha-256'"
)
Write-PrivateFile $urlFile ("postgresql://postgres:{0}@127.0.0.1:{1}/moy_mir" -f $pw,$Port)
Start-LocalDatabase
$previousPassword = $env:PGPASSWORD
try {
    $env:PGPASSWORD = $pw
    & (Join-Path $bin 'createdb.exe') -h 127.0.0.1 -p $Port -U postgres -w moy_mir
    if ($LASTEXITCODE) { throw 'Creation of moy_mir failed.' }
} finally {
    $env:PGPASSWORD = $previousPassword
}
Write-Host "PostgreSQL ready on 127.0.0.1:$Port. Credentials saved in .local."
