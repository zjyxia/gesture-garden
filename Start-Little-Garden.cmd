@echo off
setlocal
cd /d "%~dp0"
py -3 -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1
if errorlevel 1 goto use_python
py -3 game_server.py --port 8123 --open-browser
goto finished
:use_python
python -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1
if errorlevel 1 goto missing_python
python game_server.py --port 8123 --open-browser
goto finished
:missing_python
echo Please install Python 3.10 or newer from https://www.python.org/downloads/windows/
echo Enable "Add python.exe to PATH" during installation, then run this file again.
pause
exit /b 1
:finished
if not errorlevel 1 exit /b 0
echo Could not start Little Garden. If port 8123 is busy, close the previous game terminal first.
pause
exit /b 1
