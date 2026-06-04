#!/bin/bash
cd "$(dirname "$0")"
PORT=8000
echo "正在启动本地服务： http://localhost:$PORT/  （关闭本窗口即停止）"
# 优先 python3，其次 python
( command -v python3 >/dev/null && python3 -m http.server $PORT ) || \
( command -v python  >/dev/null && python  -m http.server $PORT ) &
SVPID=$!
sleep 1
( command -v open >/dev/null && open "http://localhost:$PORT/index.html" ) || \
( command -v xdg-open >/dev/null && xdg-open "http://localhost:$PORT/index.html" )
wait $SVPID
