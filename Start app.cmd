@echo off
cd /d "%~dp0"
if exist "%LOCALAPPDATA%\Programs\node-v24.24.0-win-x64\node.exe" set "PATH=%LOCALAPPDATA%\Programs\node-v24.24.0-win-x64;%PATH%"
node private.cjs
pause
