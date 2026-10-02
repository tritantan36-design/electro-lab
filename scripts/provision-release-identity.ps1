$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'local-signing-credentials.psm1') -Force -DisableNameChecking
$signingRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$privateDir = Join-Path $signingRoot '.release-signing'
$legacySource = 'C:/Users/minc/.android/debug.keystore'
$signer = 'D:/GPT/tools/android-sdk/build-tools/36.0.0/apksigner.bat'
if (-not (Test-Path -LiteralPath $legacySource)) { throw 'Original signing identity unavailable' }
if (Test-Path -LiteralPath $privateDir) { throw 'Signing directory already exists; never regenerate or overwrite an identity' }
& git -C $signingRoot check-ignore --quiet -- .release-signing/probe
if ($LASTEXITCODE -ne 0) { throw 'Signing directory must be Git ignored before provisioning' }
New-Item -ItemType Directory -Path $privateDir | Out-Null
Set-LocalSigningAccess $privateDir
$newKey = Join-Path $privateDir 'release-identity.p12'
$legacyKey = Join-Path $privateDir 'legacy-debug.keystore'
$lineage = Join-Path $privateDir 'debug-to-release.lineage'
$alias = 'electrocatalysis-release'
$password = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$encrypted = Protect-LocalSigningCredential $password
[IO.File]::WriteAllText((Join-Path $privateDir 'credentials.dpapi'), $encrypted)
Copy-Item -LiteralPath $legacySource -Destination $legacyKey
$gradle = [IO.File]::ReadAllText((Join-Path $signingRoot 'android/app/build.gradle'))
$debugBlock = [regex]::Match($gradle, '(?s)debug\s*\{\s*storeFile.*?\}').Value
$legacyPassword = [regex]::Match($debugBlock, "storePassword\s+'([^']+)'").Groups[1].Value
if (-not $legacyPassword) { throw 'Legacy credential reference unavailable' }
$env:ELECTRO_RELEASE_STORE_PASSWORD = $password
$env:ELECTRO_RELEASE_KEY_PASSWORD = $password
$env:ELECTRO_LEGACY_PASSWORD = $legacyPassword
try {
    $null = & keytool -genkeypair -keystore $newKey -storetype PKCS12 -storepass:env ELECTRO_RELEASE_STORE_PASSWORD -keypass:env ELECTRO_RELEASE_KEY_PASSWORD -alias $alias -keyalg RSA -keysize 3072 -sigalg SHA256withRSA -validity 10950 -dname 'CN=Electrocatalysis Lab' 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'Release key generation failed; partial directory preserved for inspection' }
    $null = & $signer rotate --out $lineage --old-signer --ks $legacyKey --ks-key-alias AndroidDebugKey --ks-pass env:ELECTRO_LEGACY_PASSWORD --key-pass env:ELECTRO_LEGACY_PASSWORD --set-installed-data true --set-shared-uid false --set-permission false --set-rollback false --set-auth false --new-signer --ks $newKey --ks-key-alias $alias --ks-pass env:ELECTRO_RELEASE_STORE_PASSWORD --key-pass env:ELECTRO_RELEASE_KEY_PASSWORD 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'Signing lineage generation failed; identity preserved, no automatic retry' }
    $listing = & keytool -list -v -keystore $newKey -storepass:env ELECTRO_RELEASE_STORE_PASSWORD -alias $alias 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'New certificate verification failed' }
    $match = [regex]::Match(($listing -join "`n"), 'SHA256:\s*([0-9A-Fa-f:]+)')
    $fingerprint = $match.Groups[1].Value.Replace(':', '').ToLowerInvariant()
    if ($fingerprint.Length -ne 64) { throw 'New certificate fingerprint unavailable' }
    $metadata = [ordered]@{ certificateSha256=$fingerprint; lineageSha256=(Get-FileHash -LiteralPath $lineage -Algorithm SHA256).Hash.ToLowerInvariant(); legacyCertificateSha256='3660dfb189306e49d973a7f91c9cbc1cb35cc93921f0292e8db28b3fa10b4094'; rotationMinSdkVersion=33; validationSdkVersion=36 }
    [IO.File]::WriteAllText((Join-Path $privateDir 'public-identity.json'), ($metadata | ConvertTo-Json))
    $metadata | ConvertTo-Json
} finally {
    foreach ($name in @('ELECTRO_RELEASE_STORE_PASSWORD','ELECTRO_RELEASE_KEY_PASSWORD','ELECTRO_LEGACY_PASSWORD')) { Remove-Item -LiteralPath "Env:/$name" -ErrorAction SilentlyContinue }
    $password=$null; $legacyPassword=$null; $encrypted=$null; $listing=$null
}
