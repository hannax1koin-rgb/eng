$arguments = '/c "D:\6-19-2026\deploy\test-run.bat" > "D:\6-19-2026\deploy\test-run-output.txt" 2>&1'
Start-Process cmd -Verb RunAs -ArgumentList $arguments -Wait