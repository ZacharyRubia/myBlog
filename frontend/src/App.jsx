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
  const [loading, setLoading] = useState(true);

  const outlet = useOutletContext() || {};
  const search = outlet.search || "";
  const searchResults = outlet.searchResults || [];
  const isSearching = outlet.isSearching || false;

  useEffect(() => {
    setLoading(true);
    fetch(`/api/posts?page=${currentPage}&limit=10`)
      .then(res => res.json())
      .then(data => {
        setPosts(data.data || data);
        setPagination(data.pagination || { page: 1, limit: 10, total: data.length, totalPages: 1 });
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [currentPage]);

  const getItemKey = (post) => {
    if (post.type === "tool") return `tool-${post.title}`;
    if (post.type === "collection") return `collection-${post.name}`;
    return `post-${post.slug}`;
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= pagination.totalPages) {
      setCurrentPage(page);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: 40, color: "#666" }}>
        加载中...
      </div>
    );
  }

  if (search && searchResults.length > 0) {
    const sortedResults = [...searchResults].sort((a, b) =>
      (a.title || "").localeCompare(b.title || "")
    );
    return (
      <div>
        <div style={{ marginBottom: 20, color: "#666", fontSize: 14 }}>
          搜索 "{search}" 找到 {searchResults.length} 个结果
        </div>
        <div className="card-list">
          {sortedResults.map((item, idx) => (
            <Link
              key={getItemKey(item)}
              to={
                item.type === "collection"
                  ? `/collection/${encodeURIComponent(item.name)}`
                  : item.collection
                    ? `/collection/${encodeURIComponent(item.collection)}/${encodeURIComponent(item.slug)}`
                    : `/post/${encodeURIComponent(item.slug)}`
              }
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div className="card" style={{ fontFamily: "Sarasa-Mono-SC-Nerd", fontSize: 20 }}>
                <div className="card-title">
                  {item.title}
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

  const websiteToolsPost = {
    title: "Website Tools",
    slug: "website-tools",
    type: "tool",
    excerpt: "网站工具和功能入口"
  };

  const getSortKey = (post) => {
    if (post.type === "tool") return post.title;
    if (post.type === "collection") return post.name;
    return post.title;
  };

  const allItems = [websiteToolsPost, ...posts].sort((a, b) =>
    getSortKey(a).localeCompare(getSortKey(b))
  );

  const getDisplayTitle = (post) => {
    if (post.type === "tool") return post.title;
    if (post.type === "collection") return post.name;
    return post.title;
  };

  const getDisplayMeta = (post) => {
    if (post.type === "tool") return "";
    if (post.type === "collection") {
      return `作者: ${post.author || "佚名"} | 首篇时间: ${post.firstDate || "未知"}`;
    }
    return `作者: ${post.author || "佚名"} | 时间: ${post.date || "未知"}`;
  };

  const getDisplayExcerpt = (post) => {
    if (post.type === "tool") return post.excerpt;
    if (post.type === "collection") return getExcerpt(post.excerpt);
    return getExcerpt(post.excerpt);
  };

  const getLink = (post) => {
    if (post.type === "tool") return "/tools";
    if (post.type === "collection") return `/collection/${encodeURIComponent(post.name)}`;
    return `/post/${encodeURIComponent(post.slug)}`;
  };

  if (allItems.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: 40, color: "#666" }}>
        暂无文章
      </div>
    );
  }

  return (
    <div>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <div className="card-list">
        {allItems.map((post) => (
          <Link
            key={getItemKey(post)}
            to={getLink(post)}
            style={{ textDecoration: "none", color: "inherit" }}
          >
            <div className="card" style={{ fontFamily: "Sarasa-Mono-SC-Nerd", fontSize: 20 }}>
              <div className="card-title">{getDisplayTitle(post)}</div>
              {post.type !== "tool" && (
                <div className="card-meta">{getDisplayMeta(post)}</div>
              )}
              <div className="card-excerpt">{getDisplayExcerpt(post)}</div>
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