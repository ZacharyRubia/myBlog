import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import MarkdownRenderer from "./MarkdownRenderer";
import "../css/PostView.css";

export default function PostView() {
  const { collection, slug } = useParams();
  const [post, setPost] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let url = "";
    if (collection && slug) {
      // ✅ 改为 /api/posts/:collection/:slug （后端接口匹配）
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

  if (error) return <div className="error">{error}</div>;
  if (!post) return <div>加载中...</div>;

  return (
    <div className="post-view">
      <h1 className="post-title">{post.title}</h1>
      <div className="post-meta">
        {post.author && <span>作者: {post.author}</span>}
        {post.date && <span> | 时间: {post.date}</span>}
      </div>
      
      {/* ✅ 这里新增 slug 参数 */}
      <MarkdownRenderer text={post.content} collection={collection} slug={slug} />

      <div className="back-links">
        <Link to="/" className="back-button">← 返回首页</Link>
        {collection && (
          <Link to={`/collection/${encodeURIComponent(collection)}`} className="back-button">
            ← 返回合集
          </Link>
        )}
      </div>
    </div>
  );
}
