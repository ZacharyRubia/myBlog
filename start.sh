#!/bin/bash

echo "正在启动博客系统..."

echo "启动后端服务器 (http://localhost:3001)..."
# 让后端在后台运行
(cd "$(dirname "$0")" && node ./server/server.js > backend.log 2>&1 &)

echo "等待后端服务器启动..."
sleep 3

echo "启动前端开发服务器..."
# 让前端在前台运行，这样脚本就不会退出
(cd "$(dirname "$0")" && npm run dev)

# 注意：上面的命令会一直占用终端，因此下面的两行不会被执行，这是正常的
# echo "博客系统启动完成！"
# echo "后端地址: http://localhost:3001"
# echo "前端地址: 请查看前端终端窗口显示的URL (通常是 http://localhost:5173 或其他端口)"
