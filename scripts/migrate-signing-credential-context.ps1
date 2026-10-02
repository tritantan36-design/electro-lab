$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'local-signing-credentials.psm1') -Force -DisableNameChecking
$privateDir = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../.release-signing'))
$credential = Join-Path $privateDir 'credentials.dpapi'
$text = [IO.File]::ReadAllText($credential)
if ($text.TrimStart().StartsWith('{')) { throw 'Credential already migrated; do not overwrite' }
$secure = $text | ConvertTo-SecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$keyPath = Join-Path $privateDir 'release-identity.p12'
$before = (Get-FileHash -LiteralPath $keyPath -Algorithm SHA256).Hash
try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    $replacement = Protect-LocalSigningCredential $password
    Copy-Item -LiteralPath $credential -Destination (Join-Path $privateDir 'credentials.initial-context.dpapi')
    [IO.File]::WriteAllText($credential, $replacement)
    Set-LocalSigningAccess $privateDir
    if ((Read-LocalSigningCredential $credential) -ne $password -or (Get-FileHash -LiteralPath $keyPath -Algorithm SHA256).Hash -ne $before) { throw 'Credential protection migration verification failed' }
    Write-Output 'Credential protection migrated; key bytes unchanged; owner account granted access; no secret output'
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    $password=$null; $replacement=$null; $text=$null; $secure=$null
}
