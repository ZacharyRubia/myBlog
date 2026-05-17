#!/bin/bash

echo "========================================"
echo "  MyBlog 博客系统启动脚本"
echo "========================================"
echo ""

echo "[1/2] 启动后端服务 (端口 3001)..."
cd backend
npm install
npm start &
BACKEND_PID=$!
cd ..

sleep 3

echo "[2/2] 启动前端服务 (端口 5173)..."
cd frontend
npm install
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "========================================"
echo "  服务启动中..."
echo "  后端: http://localhost:3001"
echo "  前端: http://localhost:5173"
echo "========================================"
echo ""
echo "按 Ctrl+C 停止所有服务"

trap "echo '正在停止服务...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT
wait
