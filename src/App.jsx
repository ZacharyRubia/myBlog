// src/App.jsx
import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import "./css/App.css";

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

export default function App() {
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState("");

  // 从 Outlet context 取到 search（如果没有 context 则为空字符串）
  const outlet = useOutletContext() || {};
  const search = (outlet.search || "").toLowerCase();

  useEffect(() => {
    fetch("/api/posts")
      .then(res => res.json())
      .then(setPosts)
      .catch(err => setError(err.message));
  }, []);

  // 根据 search 动态过滤（匹配标题/摘要/作者）
  const visiblePosts = posts.filter((post) => {
    if (!search) return true;
    const title = post.type === "collection" ? (post.name || "") : (post.title || "");
    const excerpt = post.excerpt || post.firstExcerpt || "";
    const author = post.author || "";
    const combined = `${title} ${excerpt} ${author}`.toLowerCase();
    return combined.includes(search);
  });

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
    </div>
  );
}
