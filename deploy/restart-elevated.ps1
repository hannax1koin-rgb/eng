$nssm = "D:\6-19-2026\deploy\nssm\nssm.exe"
$log = "D:\6-19-2026\deploy\restart-result.txt"

"Starting restart at $(Get-Date)" | Out-File $log

# Restart each service using sc (built-in) since it's more reliable
try {
    Restart-Service -Name EngineeringBackend -ErrorAction Stop
    "OK: EngineeringBackend restarted" | Out-File $log -Append
} catch {
    "FAIL: EngineeringBackend - $_" | Out-File $log -Append
    # fallback to nssm
    & $nssm restart EngineeringBackend *>> $log
}

try {
    Restart-Service -Name EngineeringFrontend -ErrorAction Stop
    "OK: EngineeringFrontend restarted" | Out-File $log -Append
} catch {
    "FAIL: EngineeringFrontend - $_" | Out-File $log -Append
    & $nssm restart EngineeringFrontend *>> $log
}

try {
    Restart-Service -Name EngineeringAdminPanel -ErrorAction Stop
    "OK: EngineeringAdminPanel restarted" | Out-File $log -Append
} catch {
    "FAIL: EngineeringAdminPanel - $_" | Out-File $log -Append
    & $nssm restart EngineeringAdminPanel *>> $log
}

"Done at $(Get-Date)" | Out-File $log -Append
