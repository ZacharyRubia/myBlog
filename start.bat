@echo off
echo 正在启动博客系统...

echo 启动后端服务器 (http://localhost:3001)...
start cmd /k "cd /d "%~dp0" && node ./server/server.js"

echo 等待后端服务器启动...
timeout /t 3 /nobreak >nul

echo 启动前端开发服务器...
start cmd /k "cd /d "%~dp0" && npm run dev"

echo 博客系统启动完成！
echo 后端地址: http://localhost:3001
echo 前端地址: 请查看前端终端窗口显示的URL (通常是http://localhost:5173或其他端口)