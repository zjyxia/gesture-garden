#!/bin/bash
# 双击启动本地静态服务并打开浏览器
cd "$(dirname "$0")" || exit 1

PORT=""
for P in 8123 8124 8125 8126 8127 8128; do
  if ! curl -s --max-time 0.3 "http://127.0.0.1:$P/" >/dev/null 2>&1; then
    PORT="$P"
    break
  fi
done
[ -z "$PORT" ] && PORT=8129

PY=python3
if ! command -v "$PY" >/dev/null 2>&1; then
  PY=python
fi
if ! command -v "$PY" >/dev/null 2>&1; then
  echo "未找到 Python 3。"
  echo "请先安装 Python 3（https://www.python.org/downloads/），或手动运行任意静态服务器。"
  read -r -p "按回车关闭…"
  exit 1
fi

"$PY" -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null' EXIT INT TERM

for _ in $(seq 1 25); do
  if curl -s --max-time 0.3 "http://127.0.0.1:$PORT/index.html" >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done

open "http://127.0.0.1:$PORT/index.html"

echo ""
echo "Grow by Hand is ready: http://127.0.0.1:$PORT/index.html"
echo "关闭此终端窗口或按 Ctrl+C 即可停止本地服务。"
wait "$SERVER_PID"
