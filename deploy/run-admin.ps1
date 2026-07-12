$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = "cmd.exe"
$psi.Arguments = '/c "D:\6-19-2026\deploy\windows-start.bat" > "D:\6-19-2026\deploy\admin-output.txt" 2>&1'
$psi.Verb = "RunAs"
$psi.UseShellExecute = $true
$proc = [System.Diagnostics.Process]::Start($psi)
$proc.WaitForExit()