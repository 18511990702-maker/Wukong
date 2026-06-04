@echo off
cd /d "%~dp0"
echo 正在启动本地服务： http://localhost:8000/  （关闭本窗口即停止）
start "" "http://localhost:8000/index.html"
python -m http.server 8000 || py -m http.server 8000
pause
