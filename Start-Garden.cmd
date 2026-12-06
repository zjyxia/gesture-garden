@echo off
setlocal
where py.exe >nul 2>&1
if not errorlevel 1 (
  py -3 "%~dp0start_garden.py"
  goto finished
)
where python.exe >nul 2>&1
if not errorlevel 1 (
  python "%~dp0start_garden.py"
  goto finished
)
echo Python 3 was not found. Install Python 3, then run this launcher again.
pause
:finished
endlocal
