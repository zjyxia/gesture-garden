#!/bin/bash
# 双击启动本地游戏与聊天服务并打开浏览器
cd "$(dirname "$0")" || exit 1

PORT=8123
if curl -s --max-time 0.3 "http://127.0.0.1:$PORT/" >/dev/null 2>&1; then
  echo "游戏服务已在运行。请先在原来的游戏终端按 Ctrl+C，再重新启动。"
  echo "保留相同端口可以继续使用原来的游戏存档。"
  read -r -p "按回车关闭…"
  exit 1
fi

PY=python3
if [ -x /Library/Frameworks/Python.framework/Versions/3.12/bin/python3 ]; then
  PY=/Library/Frameworks/Python.framework/Versions/3.12/bin/python3
fi
if ! command -v "$PY" >/dev/null 2>&1; then
  PY=python
fi
if ! command -v "$PY" >/dev/null 2>&1; then
  echo "未找到 Python 3。"
  echo "请先安装 Python 3（https://www.python.org/downloads/），或手动运行任意静态服务器。"
  read -r -p "按回车关闭…"
  exit 1
fi

"$PY" game_server.py --port "$PORT" &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT INT TERM

READY=0
for _ in $(seq 1 25); do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "启动失败，请将上面的报错发给我。"
    read -r -p "按回车关闭…"
    exit 1
  fi
  if curl -s --max-time 0.3 "http://127.0.0.1:$PORT/index.html" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 0.2
done

if [ "$READY" != 1 ]; then
  echo "本地服务没有就绪，请将上面的报错发给我。"
  read -r -p "按回车关闭…"
  exit 1
fi

open "http://127.0.0.1:$PORT/index.html"

echo ""
echo "Grow by Hand is ready: http://127.0.0.1:$PORT/index.html"
echo "关闭此终端窗口或按 Ctrl+C 即可停止本地服务。"
wait "$SERVER_PID"
