param(
    [switch]$RotationCandidate,
    [Parameter(Mandatory=$true,Position=0)][string]$Command,
    [Parameter(ValueFromRemainingArguments=$true)][string[]]$CommandArgs
)
$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'local-signing-credentials.psm1') -Force -DisableNameChecking
$signingRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$privateDir = Join-Path $signingRoot '.release-signing'
$credentialFile = Join-Path $privateDir 'credentials.dpapi'
$policy = [IO.File]::ReadAllText((Join-Path $signingRoot 'scripts/release-signing-policy.json')) | ConvertFrom-Json
if ($policy.activeSigningMode -ne 'legacy-continuity' -or $policy.rotationStatus -ne 'deferred') { throw 'Approved legacy signing policy required' }
if ($RotationCandidate -and ($Command -ne 'node' -or $CommandArgs.Count -ne 1 -or [IO.Path]::GetFullPath($CommandArgs[0]) -ne (Join-Path $signingRoot 'scripts/check-release-rotation-readiness.mjs'))) { throw 'Inactive candidate credentials are restricted to the read-only proof checker' }
$password = $null
$names = @('ELECTRO_RELEASE_STORE_FILE','ELECTRO_RELEASE_STORE_PASSWORD','ELECTRO_RELEASE_KEY_ALIAS','ELECTRO_RELEASE_KEY_PASSWORD','ELECTRO_LEGACY_STORE_FILE','ELECTRO_LEGACY_PASSWORD','ELECTRO_RELEASE_LINEAGE_FILE')
$original = @{}
foreach ($name in $names) { $original[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
try {
    $env:ELECTRO_LEGACY_STORE_FILE = Join-Path $privateDir 'legacy-debug.keystore'
    $env:ELECTRO_RELEASE_LINEAGE_FILE = Join-Path $privateDir 'debug-to-release.lineage'
    $gradle = [IO.File]::ReadAllText((Join-Path $signingRoot 'android/app/build.gradle'))
    $debugBlock = [regex]::Match($gradle, '(?s)debug\s*\{\s*storeFile.*?\}').Value
    $env:ELECTRO_LEGACY_PASSWORD = [regex]::Match($debugBlock, "storePassword\s+'([^']+)'").Groups[1].Value
    $legacyAlias = [regex]::Match($debugBlock, "keyAlias\s+'([^']+)'").Groups[1].Value
    if (!$env:ELECTRO_LEGACY_PASSWORD -or !$legacyAlias) { throw 'Legacy credential source unavailable' }
    if ($RotationCandidate) {
        # Read-only candidate proof check only: the signing helper rejects deferred rotation.
        $password = Read-LocalSigningCredential $credentialFile
        $env:ELECTRO_RELEASE_STORE_FILE = Join-Path $privateDir 'release-identity.p12'
        $env:ELECTRO_RELEASE_STORE_PASSWORD = $password
        $env:ELECTRO_RELEASE_KEY_PASSWORD = $password
        $env:ELECTRO_RELEASE_KEY_ALIAS = 'electrocatalysis-release'
    } else {
        $env:ELECTRO_RELEASE_STORE_FILE = $env:ELECTRO_LEGACY_STORE_FILE
        $env:ELECTRO_RELEASE_STORE_PASSWORD = $env:ELECTRO_LEGACY_PASSWORD
        $env:ELECTRO_RELEASE_KEY_PASSWORD = $env:ELECTRO_LEGACY_PASSWORD
        $env:ELECTRO_RELEASE_KEY_ALIAS = $legacyAlias
    }
    & $Command @CommandArgs
    $resultCode = $LASTEXITCODE
} finally {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $original[$name], 'Process') }
    $password=$null; $gradle=$null
}
exit $resultCode
