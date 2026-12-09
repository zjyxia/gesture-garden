Option Explicit
Dim shell, fso, folder, python, command, quote
Set shell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
folder = fso.GetParentFolderName(WScript.ScriptFullName)
quote = Chr(34)
shell.CurrentDirectory = folder
python = shell.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\Programs\Python\Python312\pythonw.exe"
If fso.FileExists(python) Then
  command = quote & python & quote
Else
  command = "pyw.exe -3"
End If

On Error Resume Next
shell.Run command & " " & quote & folder & "\serve.py" & quote, 0, False
If Err.Number <> 0 Then
  Err.Clear
  shell.Run "pythonw.exe " & quote & folder & "\serve.py" & quote, 0, False
End If
If Err.Number <> 0 Then
  MsgBox "Python 3 for Windows was not found. Install Python and try again.", 48, "Gesture Garden"
End If
