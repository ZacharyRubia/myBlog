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

  // 从 Outlet context 取到 search（如果没有 context 则为空字符串）
  const outlet = useOutletContext() || {};
  const search = (outlet.search || "").toLowerCase();

  useEffect(() => {
    fetch(`/api/posts?page=${currentPage}&limit=10`)
      .then(res => res.json())
      .then(data => {
        setPosts(data.data || data);
        setPagination(data.pagination || { page: 1, limit: 10, total: data.length, totalPages: 1 });
      })
      .catch(err => setError(err.message));
  }, [currentPage]);

  // 根据 search 动态过滤（匹配标题/摘要/作者）
  const visiblePosts = posts.filter((post) => {
    if (!search) return true;
    const title = post.type === "collection" ? (post.name || "") : (post.title || "");
    const excerpt = post.excerpt || post.firstExcerpt || "";
    const author = post.author || "";
    const combined = `${title} ${excerpt} ${author}`.toLowerCase();
    return combined.includes(search);
  });

  const handlePageChange = (page) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <div className="card-list">
        {visiblePosts.map((post, idx) => (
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

      {/* 分页组件 */}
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
