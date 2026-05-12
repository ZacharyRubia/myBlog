// src/components/CollectionView.jsx
import React, { useEffect, useState } from "react";
import { Link, useParams, useOutletContext } from "react-router-dom";
import "../css/CollectionView.css";

function getExcerpt(text, maxLength = 30) {
  if (!text) return "";
  let clean = text.replace(/[\r\n]+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  let truncated = clean.slice(0, maxLength);
  const lastPunctuation = Math.max(
    truncated.lastIndexOf("。"),
    truncated.lastIndexOf("."),
    truncated.lastIndexOf(" "),
    truncated.lastIndexOf("，"),
    truncated.lastIndexOf(",")
  );
  if (lastPunctuation > 0) {
    truncated = truncated.slice(0, lastPunctuation + 1);
  }
  return truncated + (truncated.endsWith("。") || truncated.endsWith(".") ? "" : "...");
}

export default function CollectionView() {
  const { collection } = useParams();
  const outlet = useOutletContext() || {};
  const search = (outlet.search || "").toLowerCase();

  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!collection) {
      setError("未指定合集名");
      return;
    }
    setError("");
    setPosts([]);

    fetch(`/api/collection/${encodeURIComponent(collection)}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => setPosts(Array.isArray(data) ? data : []))
      .catch(err => {
        console.error("加载合集失败：", err);
        setError(err.message || "加载合集失败");
      });
  }, [collection]);

  // 在渲染时根据 search 过滤合集内文章
  const visiblePosts = posts.filter(post => {
    if (!search) return true;
    const title = post.title || "";
    const excerpt = post.excerpt || "";
    const author = post.author || "";
    return `${title} ${excerpt} ${author}`.toLowerCase().includes(search);
  });

  return (
    /* 这里不再使用 page-container（Layout 的 main 已经提供），
       但保留一个语义容器 collection-view 以便单独样式扩展 */
    <div className="collection-view">
      <h1>合集: {collection || "（未指定）"}</h1>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <div className="card-list">
        {visiblePosts.map((post) => (
          <Link
            key={post.slug}
            to={`/collection/${encodeURIComponent(collection)}/${encodeURIComponent(post.slug)}`}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <div className="card">
              <div className="card-title">{post.title}</div>
              <div className="card-meta">
                作者: {post.author || "佚名"} | 时间: {post.date || "未知"}
              </div>
              <div className="card-excerpt">{getExcerpt(post.excerpt)}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* ========== 在合集页面底部添加返回首页链接（与 PostView 保持相同样式） ========== */}
      <div className="back-links" style={{ marginTop: 18 }}>
        <Link to="/" className="back-button">← 返回首页</Link>
      </div>
    </div>
  );
}
