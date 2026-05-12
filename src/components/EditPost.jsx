// src/components/EditPost.jsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeMathjax from "rehype-mathjax";

export default function EditPost() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/posts/${slug}`)
      .then((r) => {
        if (!r.ok) throw new Error("not found");
        return r.json();
      })
      .then((data) => {
        setTitle(data.meta?.title || "");
        setAuthor(data.meta?.author || "");
        setContent(data.content || "");
      })
      .catch((e) => {
        console.error(e);
        alert("加载文章失败");
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/posts/${slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content, author }),
      });
      if (!res.ok) throw new Error("保存失败");
      alert("保存成功");
      navigate(`/post/${slug}`);
    } catch (err) {
      console.error(err);
      alert("保存失败");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    navigate(`/post/${slug}`);
  };

  if (loading) return <p style={{ textAlign: "center", marginTop: 30 }}>加载中…</p>;

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
      <h1>编辑文章</h1>

      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="文章标题"
          style={{ flex: 3, padding: 10, borderRadius: 4, border: "1px solid #ccc" }}
        />
        <input
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="作者"
          style={{ flex: 1, padding: 10, borderRadius: 4, border: "1px solid #ccc" }}
        />
      </div>

      <form onSubmit={handleSave} style={{ display: "flex", gap: 20 }}>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          style={{
            flex: 1,
            height: "70vh",
            fontFamily: "monospace",
            padding: 12,
            borderRadius: 4,
            border: "1px solid #ccc",
            whiteSpace: "pre-wrap",
            overflowWrap: "break-word",
          }}
        />

        <div
          style={{
            flex: 1,
            height: "70vh",
            overflowY: "auto",
            background: "#fafafa",
            padding: 12,
            border: "1px solid #eee",
            borderRadius: 4,
          }}
        >
          <ReactMarkdown children={content} remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeMathjax]} />
        </div>
      </form>

      <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
        <button
          type="button"
          onClick={handleCancel}
          style={{
            padding: "8px 14px",
            background: "#000",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          取消
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            padding: "8px 14px",
            background: "#000",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          {saving ? "保存中..." : "保存"}
        </button>
      </div>
    </div>
  );
}
