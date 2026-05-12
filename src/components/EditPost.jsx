// src/components/EditPost.jsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "../css/EditPost.css";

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
        setTitle(data.title || "");
        setAuthor(data.author || "");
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

  if (loading) return <p className="edit-post-loading">加载中…</p>;

  return (
    <div className="edit-post-container">
      <h1>编辑文章</h1>

      <div className="edit-post-header">
        <input
          className="edit-post-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="文章标题"
        />
        <input
          className="edit-post-author"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="作者"
        />
      </div>

      <form className="edit-post-form" onSubmit={handleSave}>
        <textarea
          className="edit-post-textarea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />

        <div className="edit-post-preview">
          <ReactMarkdown children={content} remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]} />
        </div>
      </form>

      <div className="edit-post-actions">
        <button className="edit-post-button" type="button" onClick={handleCancel}>
          取消
        </button>
        <button className="edit-post-button" type="button" onClick={handleSave} disabled={saving}>
          {saving ? "保存中..." : "保存"}
        </button>
      </div>
    </div>
  );
}
