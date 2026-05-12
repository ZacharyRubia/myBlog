import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Home() {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    fetch("http://localhost:3001/api/posts") // 获取文章列表
      .then((res) => res.json())
      .then((data) => setPosts(data))
      .catch((err) => console.error("获取文章列表失败：", err));
  }, []);

  return (
    <div className="main-content">
      {posts.map((post) => (
        <div key={post.slug} className="post-card">
          <h2 className="post-title">
            <Link to={`/post/${post.slug}`}>
              {post.meta?.title || post.slug}
            </Link>
          </h2>
          <div className="post-meta">
            {post.meta?.author || "佚名"} ・{" "}
            {post.meta?.date
              ? new Date(post.meta.date).toLocaleDateString()
              : ""}
          </div>
          <p>{post.meta?.description || "（这篇文章没有简介）"}</p>
        </div>
      ))}
    </div>
  );
}
