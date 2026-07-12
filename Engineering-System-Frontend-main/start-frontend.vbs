Set objShell = CreateObject("WScript.Shell")
scriptDir = Left(WScript.ScriptFullName, InStrRev(WScript.ScriptFullName, "\") - 1)
frontendHost = "0.0.0.0"
frontendPort = "5173"
apiBaseUrl = "http://localhost:5000/api"
proxyTarget = "http://localhost:5000"

objShell.CurrentDirectory = scriptDir
objShell.Run "cmd /c set VITE_API_BASE_URL=" & apiBaseUrl & " && set VITE_PROXY_TARGET=" & proxyTarget & " && npx vite --host " & frontendHost & " --port " & frontendPort, 0, False
