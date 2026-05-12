// src/components/NewPost.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default function NewPost() {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, author }),
    });
    if (res.ok) {
      alert("文章已保存");
      navigate("/");
    } else {
      alert("保存失败");
    }
  };

  const handleCancel = () => {
    navigate("/");
  };

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
      <h1>写文章</h1>

      {/* 标题 + 作者 */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
        <input
          type="text"
          placeholder="文章标题"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{
            flex: 3,
            padding: "10px",
            fontSize: "16px",
            border: "1px solid #ccc",
            borderRadius: "4px",
          }}
        />
        <input
          type="text"
          placeholder="作者"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          style={{
            flex: 1,
            padding: "10px",
            fontSize: "16px",
            border: "1px solid #ccc",
            borderRadius: "4px",
          }}
        />
      </div>

      {/* 编辑区 */}
      <div style={{ display: "flex", gap: "20px", alignItems: "stretch" }}>
        {/* 编辑框 */}
        <textarea
          placeholder="在这里输入 Markdown 内容..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Tab") {
              e.preventDefault();
              const start = e.target.selectionStart;
              const end = e.target.selectionEnd;
              setContent(content.substring(0, start) + "    " + content.substring(end));
              setTimeout(() => {
                e.target.selectionStart = e.target.selectionEnd = start + 4;
              }, 0);
            }
          }}
          style={{
            flex: 1,
            height: "80vh",
            fontSize: "14px",
            fontFamily: "monospace",
            background: "#fff",
            padding: "12px",
            border: "1px solid #ccc",
            borderRadius: "4px",
            lineHeight: "1.5",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
          }}
        />

        {/* 预览框 */}
        <div
          style={{
            flex: 1,
            height: "80vh",
            overflowY: "auto",
            background: "#fafafa",
            padding: "12px",
            border: "1px solid #ccc",
            borderRadius: "4px",
          }}
        >
          <ReactMarkdown
            children={content}
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          />
        </div>
      </div>

      {/* 按钮行 - 左下角 */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-start",
          gap: "10px",
          marginTop: "10px",
        }}
      >
        <button
          type="button"
          onClick={handleCancel}
          style={{
            padding: "8px 16px",
            background: "#000",
            color: "#fff",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          取消
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          style={{
            padding: "8px 16px",
            background: "#000",
            color: "#fff",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          发布
        </button>
      </div>
    </div>
  );
}
