# Docker 部署完整测试文档

## 目录
1. [环境准备测试](#1-环境准备测试)
2. [镜像构建测试](#2-镜像构建测试)
3. [容器启动测试](#3-容器启动测试)
4. [日志和健康检查](#4-日志和健康检查)
5. [前端页面访问测试](#5-前端页面访问测试)
6. [API 功能测试](#6-api-功能测试)
7. [数据持久化测试](#7-数据持久化测试)
8. [重启和停止测试](#8-重启和停止测试)
9. [资源限制测试（可选）](#9-资源限制测试可选)
10. [Docker Compose 测试](#10-docker-compose-测试)
11. [完整测试脚本](#11-完整测试脚本)
12. [清理环境](#12-清理环境)

---

## 1. 环境准备测试

```powershell
# 检查 Docker 版本
docker --version
docker compose version

# 检查 Docker 运行状态
docker info
```

**预期结果**：Docker 正常运行，版本信息正确显示

---

## 2. 镜像构建测试

```powershell
# 清理旧镜像（可选）
docker rmi my-blog-test -f

# 构建生产环境镜像（带时间统计）
Measure-Command { docker build --no-cache --target production -t my-blog-test . }

# 查看构建的镜像
docker images my-blog-test

# 检查镜像大小和层信息
docker history my-blog-test
```

**预期结果**：
- 构建成功，无错误
- 镜像大小约 300-400MB
- 基础层是 `node:20-alpine`

---

## 3. 容器启动测试

```powershell
# 先清理旧容器
docker rm -f my-blog 2>$null

# 启动容器
docker run -d `
  --name my-blog `
  -p 3001:3001 `
  -e NODE_ENV=production `
  -e PORT=3001 `
  -v D:\Code\myBlog\posts:/app/posts `
  -v D:\Code\myBlog\uploads:/app/uploads `
  -v D:\Code\myBlog\trash:/app/trash `
  my-blog-test

# 等待 2 秒后检查容器状态
Start-Sleep -Seconds 2
docker ps
```

**预期结果**：
- 容器状态为 `Up`
- 端口映射正确：`0.0.0.0:3001->3001/tcp`

---

## 4. 日志和健康检查

```powershell
# 查看容器日志
docker logs my-blog

# 实时查看日志
docker logs -f my-blog

# 检查容器资源使用
docker stats my-blog --no-stream

# 检查容器详细信息
docker inspect my-blog | Select-String -Pattern "State|PortBindings|Mounts"
```

**预期结果**：
- 日志显示 `✅ backend http://localhost:3001`
- 无错误信息
- 挂载点正确显示

---

## 5. 前端页面访问测试

```powershell
# 测试主页访问
Invoke-WebRequest -Uri "http://localhost:3001" -UseBasicParsing

# 测试静态资源访问（CSS/JS）
Invoke-WebRequest -Uri "http://localhost:3001/assets/index.css" -UseBasicParsing -ErrorAction SilentlyContinue

# 在浏览器中打开（可选）
Start-Process "http://localhost:3001"
```

**预期结果**：
- HTTP 状态码 200
- 返回 HTML 内容
- 静态资源可访问

---

## 6. API 功能测试

```powershell
# 测试文章列表 API
Invoke-RestMethod -Uri "http://localhost:3001/api/posts?page=1&limit=5" -Method Get

# 测试搜索 API
Invoke-RestMethod -Uri "http://localhost:3001/api/search?q=test" -Method Get

# 测试 404 API
try {
  Invoke-RestMethod -Uri "http://localhost:3001/api/nonexistent" -Method Get
} catch {
  Write-Host "Expected 404: $_"
}
```

**预期结果**：
- 返回有效的 JSON 数据
- 文章列表包含 `data` 和 `pagination` 字段
- 不存在的 API 返回 404

---

## 7. 数据持久化测试

```powershell
# 进入容器查看挂载目录
docker exec -it my-blog ls -la /app/posts
docker exec -it my-blog ls -la /app/uploads
docker exec -it my-blog ls -la /app/trash

# 在宿主机创建测试文件
New-Item -Path "D:\Code\myBlog\posts\test-post.md" -ItemType File -Value "# Test Post" -Force

# 在容器中验证文件存在
docker exec -it my-blog cat /app/posts/test-post.md

# 删除测试文件
Remove-Item "D:\Code\myBlog\posts\test-post.md"
```

**预期结果**：
- 宿主机创建的文件在容器中可见
- 容器中创建的文件在宿主机可见（反之亦然）

---

## 8. 重启和停止测试

```powershell
# 重启容器
docker restart my-blog
Start-Sleep -Seconds 2
docker ps

# 测试重启后服务正常
Invoke-WebRequest -Uri "http://localhost:3001" -UseBasicParsing

# 停止容器
docker stop my-blog
docker ps -a | Select-String "my-blog"

# 再次启动
docker start my-blog
Start-Sleep -Seconds 2
docker ps
```

**预期结果**：
- 容器重启后服务正常
- 停止/启动操作成功

---

## 9. 资源限制测试（可选）

```powershell
# 带资源限制启动容器
docker run -d `
  --name my-blog-limited `
  -p 3002:3001 `
  --memory="512m" `
  --cpus="1" `
  -e NODE_ENV=production `
  my-blog-test

# 检查资源使用
docker stats my-blog-limited --no-stream

# 清理测试容器
docker rm -f my-blog-limited
```

**预期结果**：
- 容器在限制条件下正常运行
- 内存和 CPU 使用在预期范围内

---

## 10. Docker Compose 测试

```powershell
# 使用 docker-compose 启动（生产环境）
docker compose -f docker-compose.prod.yml up -d

# 查看状态
docker compose -f docker-compose.prod.yml ps

# 查看日志
docker compose -f docker-compose.prod.yml logs

# 停止服务
docker compose -f docker-compose.prod.yml down
```

**预期结果**：
- Compose 服务正常启动
- 日志显示应用正常运行

---

## 11. 完整测试脚本

创建 `test-docker.ps1` 文件：

```powershell
Write-Host "=== Docker 部署完整测试 ===" -ForegroundColor Green

# 1. 清理
Write-Host "`n1. 清理旧容器..." -ForegroundColor Cyan
docker rm -f my-blog 2>$null

# 2. 构建
Write-Host "`n2. 构建镜像..." -ForegroundColor Cyan
docker build --no-cache --target production -t my-blog-test .

# 3. 启动
Write-Host "`n3. 启动容器..." -ForegroundColor Cyan
docker run -d --name my-blog -p 3001:3001 -e NODE_ENV=production -e PORT=3001 -v D:\Code\myBlog\posts:/app/posts -v D:\Code\myBlog\uploads:/app/uploads -v D:\Code\myBlog\trash:/app/trash my-blog-test

Start-Sleep -Seconds 3

# 4. 检查状态
Write-Host "`n4. 检查容器状态..." -ForegroundColor Cyan
docker ps

# 5. 查看日志
Write-Host "`n5. 查看日志..." -ForegroundColor Cyan
docker logs my-blog

# 6. 测试访问
Write-Host "`n6. 测试前端访问..." -ForegroundColor Cyan
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001" -UseBasicParsing
    Write-Host "   前端访问: $($response.StatusCode) OK" -ForegroundColor Green
} catch {
    Write-Host "   前端访问失败: $_" -ForegroundColor Red
}

# 7. 测试 API
Write-Host "`n7. 测试 API..." -ForegroundColor Cyan
try {
    $apiResponse = Invoke-RestMethod -Uri "http://localhost:3001/api/posts?page=1&limit=5" -Method Get
    Write-Host "   API 访问成功，返回 $($apiResponse.data.Count) 条数据" -ForegroundColor Green
} catch {
    Write-Host "   API 访问失败: $_" -ForegroundColor Red
}

Write-Host "`n=== 测试完成 ===" -ForegroundColor Green
Write-Host "访问: http://localhost:3001" -ForegroundColor Yellow
```

运行测试脚本：
```powershell
.\test-docker.ps1
```

---

## 12. 清理环境

```powershell
# 停止并删除容器
docker rm -f my-blog

# （可选）删除镜像
docker rmi my-blog-test
```

---

## 测试通过标准

- 镜像构建成功，大小合理
- 容器启动稳定，无崩溃
- 前端页面可正常访问
- API 接口正常返回数据
- 数据目录挂载正确，持久化有效
- 容器重启后服务恢复正常
