import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import MarkdownRenderer from "./MarkdownRenderer";
import "../css/PostView.css";

export default function PostView() {
  const { collection, slug } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let url = "";
    if (collection && slug) {
      url = `/api/posts/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}`;
    } else if (slug) {
      url = `/api/posts/${encodeURIComponent(slug)}`;
    }

    fetch(url)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => setPost(data))
      .catch(err => {
        console.error(err);
        setError("文章不存在或读取失败 (HTTP 404)");
      });
  }, [collection, slug]);

  const handleDelete = async () => {
    if (!window.confirm("确定要删除这篇文章吗？删除后将移至回收站。")) {
      return;
    }

    setDeleting(true);
    try {
      let deleteSlug = collection && slug ? `${collection}/${slug}` : slug;
      const res = await fetch(`/api/posts/${encodeURIComponent(deleteSlug)}`, {
        method: "DELETE",
      });

      if (res.ok) {
        window.showToast("文章已删除");
        navigate("/");
      } else {
        throw new Error("删除失败");
      }
    } catch (err) {
      console.error(err);
      window.showToast("删除失败");
    } finally {
      setDeleting(false);
    }
  };

  if (error) return <div className="error">{error}</div>;
  if (!post) return <div>加载中...</div>;

  return (
    <div className="post-view">
      <h1 className="post-title">{post.title}</h1>
      <div className="post-meta">
        {post.author && <span>作者: {post.author}</span>}
        {post.date && <span> | 时间: {post.date}</span>}
      </div>
      
      <MarkdownRenderer text={post.content} collection={collection} slug={slug} />

      <div className="post-actions">
        <Link to="/" className="post-button">
          ← 返回首页
        </Link>
        {collection && (
          <Link to={`/collection/${encodeURIComponent(collection)}`} className="post-button">
            ← 返回合集
          </Link>
        )}
        <Link 
          to={collection ? `/edit/${encodeURIComponent(collection)}/${encodeURIComponent(slug)}` : `/edit/${encodeURIComponent(slug)}`}
          className="post-button"
        >
          编辑
        </Link>
        <button 
          className="post-button" 
          onClick={handleDelete}
          disabled={deleting}
        >
          {deleting ? "删除中..." : "删除"}
        </button>
      </div>
    </div>
  );
}