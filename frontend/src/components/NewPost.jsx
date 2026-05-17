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
  const [slug, setSlug] = useState("");
  const [created, setCreated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const handleCreate = async () => {
    if (!title.trim()) {
      window.showToast("请输入标题");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, author }),
      });
      if (res.ok) {
        const data = await res.json();
        setSlug(data.slug);
        setCreated(true);
        window.showToast("文章已创建，现在可以上传图片");
      } else {
        throw new Error("创建失败");
      }
    } catch (err) {
      console.error(err);
      window.showToast("创建文章失败");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    let uploadSlug = slug;
    if (!uploadSlug) {
      if (!title.trim()) {
        window.showToast("请先输入标题");
        return;
      }
      setUploading(true);
      try {
        const res = await fetch("/api/posts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title, content, author }),
        });
        if (res.ok) {
          const data = await res.json();
          setSlug(data.slug);
          uploadSlug = data.slug;
          setCreated(true);
        } else {
          throw new Error("创建文章失败");
        }
      } catch (err) {
        console.error(err);
        window.showToast("创建文章失败，无法上传图片");
        setUploading(false);
        return;
      }
    }

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/upload?slug=${encodeURIComponent(uploadSlug)}`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        const imageMarkdown = `![${file.name}](${data.url})`;
        setContent((prev) => prev + "\n" + imageMarkdown);
        window.showToast("图片上传成功，已插入到文章末尾");
      } else {
        throw new Error("上传失败");
      }
    } catch (err) {
      console.error(err);
      window.showToast("图片上传失败，仅支持 jpeg/jpg/png/gif/webp 格式");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (created && slug) {
      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, author }),
      });
      if (res.ok) {
        window.showToast("文章已保存");
        navigate("/");
      } else {
        window.showToast("保存失败");
      }
    } else {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, author }),
      });
      if (res.ok) {
        window.showToast("文章已保存");
        navigate("/");
      } else {
        window.showToast("保存失败");
      }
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
            height: "70vh",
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
            height: "70vh",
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
          gap: "16px",
          marginTop: "16px",
        }}
      >
        <label
          style={{
            color: "#000",
            fontSize: "14px",
            cursor: uploading ? "not-allowed" : "pointer",
            fontFamily: "Sarasa-Mono-SC-Nerd",
          }}
        >
          上传图片
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
            onChange={handleImageUpload}
            disabled={uploading}
            style={{ display: "none" }}
          />
        </label>
        {created ? (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            style={{
              color: "#000",
              fontSize: "14px",
              background: "none",
              border: "none",
              cursor: saving ? "not-allowed" : "pointer",
              fontFamily: "Sarasa-Mono-SC-Nerd",
            }}
          >
            保存
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCreate}
            disabled={saving}
            style={{
              color: "#000",
              fontSize: "14px",
              background: "none",
              border: "none",
              cursor: saving ? "not-allowed" : "pointer",
              fontFamily: "Sarasa-Mono-SC-Nerd",
            }}
          >
            {saving ? "创建中..." : "创建"}
          </button>
        )}
        <button
          type="button"
          onClick={handleCancel}
          style={{
            color: "#000",
            fontSize: "14px",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontFamily: "Sarasa-Mono-SC-Nerd",
          }}
        >
          取消
        </button>
      </div>
    </div>
  );
}