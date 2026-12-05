@echo off
setlocal
where py.exe >nul 2>&1
if errorlevel 1 goto use_python
py -3 -c "import sys" >nul 2>&1
if errorlevel 1 goto use_python
py -3 "%~dp0start_garden_edge.py"
goto finished

:use_python
python "%~dp0start_garden_edge.py"

:finished
if not errorlevel 1 exit /b 0
echo.
echo Could not start Gesture Garden. Check the message above.
pause
exit /b 1
