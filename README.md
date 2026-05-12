# MyBlog

一个基于 React + Vite + Express 构建的 Markdown 博客系统，支持 LaTeX 数学公式渲染和代码语法高亮。

## 技术栈

**前端**
- React 18.2.0
- Vite 7.1.0
- Tailwind CSS 4.1.11
- React Router DOM 6.30.1
- marked / react-markdown / remark-gfm
- katex / rehype-katex / remark-math
- prismjs / react-syntax-highlighter

**后端**
- Express 5.1.0
- Multer (文件上传)
- Gray-matter (Markdown 元数据解析)
- fs-extra (文件系统操作)

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
# Windows
start.bat

# 或分别启动
npm run server   # 后端 (http://localhost:3001)
npm run dev      # 前端 (http://localhost:5173)
```

## 功能特性

- ✅ Markdown 文章编写与渲染
- ✅ LaTeX 数学公式支持（行内公式 `$...$`，块级公式 `$$...$$`）
- ✅ 代码语法高亮
- ✅ 文章分类管理（基于文件夹）
- ✅ 全文搜索
- ✅ 文章编辑与删除
- ✅ 回收站机制
- ✅ 图片上传与引用

## 项目结构

```
myBlog/
├── posts/              # 文章目录（Markdown 文件）
│   ├── Git/
│   ├── Latex/
│   ├── 数值分析/
│   └── ...
├── server/
│   └── server.js       # Express API 服务器
├── src/
│   ├── components/     # React 组件
│   ├── pages/          # 页面组件
│   ├── hooks/           # 自定义 Hooks
│   ├── utils/          # 工具函数
│   └── css/            # 样式文件
├── docs/               # 项目文档
└── public/             # 静态资源
```

## 文章目录说明

`posts/` 目录下的每个子文件夹视为一个分类：
- `.md` 文件自动解析为文章
- `images/` 子文件夹用于存放分类下的图片
- 支持多级嵌套分类

## API 接口

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | `/api/posts` | 获取所有文章/分类列表 |
| GET | `/api/posts/:slug` | 获取指定文章内容 |
| POST | `/api/posts` | 创建新文章 |
| PUT | `/api/posts/:slug` | 更新文章 |
| DELETE | `/api/posts/:slug` | 删除文章（移至回收站） |
| POST | `/api/upload` | 上传图片 |

## 端口配置

- 后端 API: `3001`
- 前端开发服务器: `5173`（动态端口）
- Vite 代理: `/api` → `http://localhost:3001`
