param(
    [Parameter(Mandatory=$true,Position=0)][string]$Command,
    [Parameter(ValueFromRemainingArguments=$true)][string[]]$CommandArgs
)
$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'local-signing-credentials.psm1') -Force -DisableNameChecking
$signingRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$privateDir = Join-Path $signingRoot '.release-signing'
$credentialFile = Join-Path $privateDir 'credentials.dpapi'
$password = Read-LocalSigningCredential $credentialFile
$names = @('ELECTRO_RELEASE_STORE_FILE','ELECTRO_RELEASE_STORE_PASSWORD','ELECTRO_RELEASE_KEY_ALIAS','ELECTRO_RELEASE_KEY_PASSWORD','ELECTRO_LEGACY_STORE_FILE','ELECTRO_LEGACY_PASSWORD','ELECTRO_RELEASE_LINEAGE_FILE')
$original = @{}
foreach ($name in $names) { $original[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
try {
    $env:ELECTRO_RELEASE_STORE_FILE = Join-Path $privateDir 'release-identity.p12'
    $env:ELECTRO_RELEASE_STORE_PASSWORD = $password
    $env:ELECTRO_RELEASE_KEY_PASSWORD = $password
    $env:ELECTRO_RELEASE_KEY_ALIAS = 'electrocatalysis-release'
    $env:ELECTRO_LEGACY_STORE_FILE = Join-Path $privateDir 'legacy-debug.keystore'
    $env:ELECTRO_RELEASE_LINEAGE_FILE = Join-Path $privateDir 'debug-to-release.lineage'
    $gradle = [IO.File]::ReadAllText((Join-Path $signingRoot 'android/app/build.gradle'))
    $debugBlock = [regex]::Match($gradle, '(?s)debug\s*\{\s*storeFile.*?\}').Value
    $env:ELECTRO_LEGACY_PASSWORD = [regex]::Match($debugBlock, "storePassword\s+'([^']+)'").Groups[1].Value
    & $Command @CommandArgs
    $resultCode = $LASTEXITCODE
} finally {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $original[$name], 'Process') }
    $password=$null; $gradle=$null
}
exit $resultCode
