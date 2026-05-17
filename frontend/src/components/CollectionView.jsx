// src/components/CollectionView.jsx
import React, { useEffect, useState } from "react";
import { Link, useParams, useOutletContext } from "react-router-dom";
import "../css/CollectionView.css";
import { getExcerpt } from "../utils";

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

  const visiblePosts = posts.filter(post => {
    if (!search) return true;
    const title = post.title || "";
    const excerpt = post.excerpt || "";
    const author = post.author || "";
    return `${title} ${excerpt} ${author}`.toLowerCase().includes(search);
  });

  return (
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

      {visiblePosts.length === 0 && search && (
        <div style={{ textAlign: "center", padding: 40, color: "#666" }}>
          未找到与 "{search}" 相关的文章
        </div>
      )}

      <div className="back-links" style={{ marginTop: 18 }}>
        <Link to="/" className="back-button">← 返回首页</Link>
      </div>
    </div>
  );
}
