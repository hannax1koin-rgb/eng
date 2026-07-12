$argList = '/c "echo AdminElevatedWin > D:\6-19-2026\deploy\uac-test.txt"'
Start-Process cmd -Verb RunAs -ArgumentList $argList -Wait
if (Test-Path "D:\6-19-2026\deploy\uac-test.txt") {
    Write-Host "UAC test passed - file created"
    Get-Content "D:\6-19-2026\deploy\uac-test.txt"
} else {
    Write-Host "UAC test failed - no file created"
}