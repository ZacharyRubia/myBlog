// src/App.jsx
import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import "./css/App.css";
import { getExcerpt } from "./utils";

export default function App() {
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const outlet = useOutletContext() || {};
  const search = outlet.search || "";
  const searchResults = outlet.searchResults || [];
  const isSearching = outlet.isSearching || false;

  useEffect(() => {
    fetch(`/api/posts?page=${currentPage}&limit=10`)
      .then(res => res.json())
      .then(data => {
        setPosts(data.data || data);
        setPagination(data.pagination || { page: 1, limit: 10, total: data.length, totalPages: 1 });
      })
      .catch(err => setError(err.message));
  }, [currentPage]);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setCurrentPage(page);
    }
  };

  if (search && searchResults.length > 0) {
    return (
      <div>
        <div style={{ marginBottom: 20, color: "#666", fontSize: 14 }}>
          搜索 "{search}" 找到 {searchResults.length} 个结果
        </div>
        <div className="card-list">
          {searchResults.map((item, idx) => (
            <Link
              key={idx}
              to={
                item.type === "collection"
                  ? `/collection/${encodeURIComponent(item.name)}`
                  : item.collection
                    ? `/collection/${encodeURIComponent(item.collection)}/${encodeURIComponent(item.slug)}`
                    : `/post/${encodeURIComponent(item.slug)}`
              }
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div className="card" style={{fontFamily:"Sarasa-Mono-SC-Nerd", fontSize: 20}}>
                <div className="card-title">
                  {item.type === "collection" ? `📁 ${item.title}` : item.title}
                  {item.type === "post" && item.collection && (
                    <span style={{ fontSize: 12, color: "#888", marginLeft: 8 }}>
                      来自合集: {item.collection}
                    </span>
                  )}
                </div>
                <div className="card-meta">
                  {item.author ? `作者: ${item.author}` : ""}
                  {item.date ? ` | 时间: ${item.date}` : ""}
                  {item.type === "collection" && item.count ? ` | 包含 ${item.count} 篇文章` : ""}
                </div>
                <div className="card-excerpt">
                  {getExcerpt(item.excerpt)}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (search && isSearching) {
    return (
      <div style={{ textAlign: "center", padding: 40, color: "#666" }}>
        搜索中...
      </div>
    );
  }

  if (search && searchResults.length === 0 && !isSearching) {
    return (
      <div style={{ textAlign: "center", padding: 40, color: "#666" }}>
        未找到与 "{search}" 相关的文章
      </div>
    );
  }

  return (
    <div>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <div className="card-list">
        {posts.map((post, idx) => (
          <Link
            key={idx}
            to={
              post.type === "collection"
                ? `/collection/${encodeURIComponent(post.name)}`
                : `/post/${encodeURIComponent(post.slug)}`
            }
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <div className="card" style={{fontFamily:"Sarasa-Mono-SC-Nerd", fontSize: 20}}>
              <div className="card-title">
                {post.type === "collection" ? post.name : post.title}
              </div>
              <div className="card-meta">
                作者: {post.author || "佚名"}{" "}
                {post.type === "collection"
                  ? ` | 首篇时间: ${post.firstDate || "未知"}`
                  : ` | 时间: ${post.date || "未知"}`}
              </div>
              <div className="card-excerpt">
                {getExcerpt(
                  post.type === "collection" ? post.firstExcerpt : post.excerpt
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {pagination.totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-button"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            ← 上一页
          </button>
          <span className="pagination-info">
            第 {currentPage} / {pagination.totalPages} 页
          </span>
          <button
            className="pagination-button"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === pagination.totalPages}
          >
            下一页 →
          </button>
        </div>
      )}
    </div>
  );
}
