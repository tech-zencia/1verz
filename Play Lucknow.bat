@echo off
rem Starts the game on this computer and opens it. Keep the small window open while playing.
cd /d "%~dp0"
title Lucknow game server
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', 8137); $c.Close(); exit 0 } catch { exit 1 }"
if not errorlevel 1 (
  start "" http://localhost:8137
  exit /b
)
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep 2; Start-Process http://localhost:8137"
echo The game is running at http://localhost:8137
echo Keep this window open while you play. Close it to stop.
python tools\serve.py 8137
echo.
echo The server stopped. If it never started, Python may be missing.
pause
