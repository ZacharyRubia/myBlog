// src/components/EditPost.jsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default function EditPost() {
  const { collection, slug } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    
    let url = "";
    if (collection && slug) {
      url = `/api/posts/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}`;
    } else if (slug) {
      url = `/api/posts/${encodeURIComponent(slug)}`;
    }

    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error("not found");
        return r.json();
      })
      .then((data) => {
        setTitle(data.title || "");
        setAuthor(data.author || "");
        setContent(data.content || "");
      })
      .catch((e) => {
        console.error(e);
        window.showToast("加载文章失败");
      })
      .finally(() => setLoading(false));
  }, [collection, slug]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadSlug = collection ? `${collection}/${slug}` : slug;
    setUploading(true);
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

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let url = "";
      if (collection && slug) {
        url = `/api/posts/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}`;
      } else if (slug) {
        url = `/api/posts/${encodeURIComponent(slug)}`;
      }

      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, author }),
      });
      if (!res.ok) throw new Error("保存失败");
      window.showToast("保存成功");
      
      if (collection && slug) {
        navigate(`/collection/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}`);
      } else {
        navigate(`/post/${encodeURIComponent(slug)}`);
      }
    } catch (err) {
      console.error(err);
      window.showToast("保存失败");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (collection && slug) {
      navigate(`/collection/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}`);
    } else {
      navigate(`/post/${encodeURIComponent(slug)}`);
    }
  };

  if (loading) return <p style={{ textAlign: "center", padding: "40px" }}>加载中...</p>;

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
      <h1>编辑文章</h1>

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
        <button
          type="button"
          onClick={handleSave}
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
          {saving ? "保存中..." : "保存"}
        </button>
      </div>
    </div>
  );
}