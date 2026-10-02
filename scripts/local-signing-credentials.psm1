function Protect-LocalSigningCredential([string]$Password) {
    $entropy = [Text.Encoding]::UTF8.GetBytes('ElectrocatalysisLab/ReleaseIdentity/v1')
    $bytes = [Text.Encoding]::UTF8.GetBytes($Password)
    try {
        $protected = [Security.Cryptography.ProtectedData]::Protect($bytes, $entropy, [Security.Cryptography.DataProtectionScope]::LocalMachine)
        return (@{ version=2; protection='Windows-DPAPI-LocalMachine'; ciphertext=[Convert]::ToBase64String($protected) } | ConvertTo-Json -Compress)
    } finally { [Array]::Clear($bytes, 0, $bytes.Length) }
}
function Read-LocalSigningCredential([string]$Path) {
    $envelope = [IO.File]::ReadAllText($Path) | ConvertFrom-Json
    if ($envelope.version -ne 2 -or $envelope.protection -ne 'Windows-DPAPI-LocalMachine') { throw 'Unsupported credential envelope' }
    $entropy = [Text.Encoding]::UTF8.GetBytes('ElectrocatalysisLab/ReleaseIdentity/v1')
    $bytes = [Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($envelope.ciphertext), $entropy, [Security.Cryptography.DataProtectionScope]::LocalMachine)
    try { return [Text.Encoding]::UTF8.GetString($bytes) }
    finally { [Array]::Clear($bytes, 0, $bytes.Length) }
}
function Set-LocalSigningAccess([string]$Directory) {
    $profile = @(Get-ChildItem -LiteralPath 'HKLM:/SOFTWARE/Microsoft/Windows NT/CurrentVersion/ProfileList' | Where-Object { (Get-ItemProperty -LiteralPath $_.PSPath).ProfileImagePath -eq 'C:\Users\minc' })
    if ($profile.Count -ne 1) { throw 'Owner Windows account could not be resolved safely' }
    $directoryInfo = [IO.DirectoryInfo]::new([IO.Path]::GetFullPath($Directory))
    # Read/write only the DACL: writing an empty audit section needs SeSecurityPrivilege.
    $acl = [IO.FileSystemAclExtensions]::GetAccessControl($directoryInfo, [Security.AccessControl.AccessControlSections]::Access)
    $acl.SetAccessRuleProtection($true, $false)
    foreach ($rule in $acl.GetAccessRules($true, $false, [Security.Principal.SecurityIdentifier])) { [void]$acl.RemoveAccessRuleSpecific($rule) }
    $sids = @([Security.Principal.WindowsIdentity]::GetCurrent().User.Value, $profile[0].PSChildName, 'S-1-5-18') | Select-Object -Unique
    foreach ($sid in $sids) {
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new($sid), 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
    }
    [IO.FileSystemAclExtensions]::SetAccessControl($directoryInfo, $acl)
}
Export-ModuleMember -Function Protect-LocalSigningCredential,Read-LocalSigningCredential,Set-LocalSigningAccess
