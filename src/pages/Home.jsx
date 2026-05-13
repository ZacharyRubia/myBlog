import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Home() {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    fetch("/api/posts") // 获取文章列表
      .then((res) => res.json())
      .then((data) => setPosts(data.data || []))
      .catch((err) => console.error("获取文章列表失败：", err));
  }, []);

  return (
    <div className="main-content">
      {posts.map((post) => (
        <div key={post.slug} className="post-card">
          <h2 className="post-title">
            <Link to={post.type === "collection" ? `/collection/${encodeURIComponent(post.name)}` : `/post/${encodeURIComponent(post.slug)}`}>
              {post.title || post.name || post.slug}
            </Link>
          </h2>
          <div className="post-meta">
            {post.author || "佚名"} ・{" "}
            {post.date || post.firstDate
              ? new Date(post.date || post.firstDate).toLocaleDateString()
              : ""}
          </div>
          <p>{post.excerpt || "（这篇文章没有简介）"}</p>
        </div>
      ))}
    </div>
  );
}
