import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function Trash() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadTrash();
  }, []);

  const loadTrash = () => {
    setLoading(true);
    fetch("/api/trash")
      .then(res => res.json())
      .then(data => {
        setPosts(data);
      })
      .catch(err => {
        console.error("加载回收站失败:", err);
      })
      .finally(() => setLoading(false));
  };

  const handleRestore = (slug) => {
    if (!window.confirm("确定要恢复这篇文章吗？")) {
      return;
    }

    fetch(`/api/trash/${slug}/restore`, {
      method: "POST",
    })
      .then(res => res.json())
      .then(data => {
        if (data.ok) {
          setMessage("恢复成功！");
          loadTrash();
          setTimeout(() => setMessage(""), 3000);
        }
      })
      .catch(err => {
        console.error("恢复失败:", err);
        setMessage("恢复失败");
      });
  };

  const handleDeletePermanent = (slug) => {
    if (!window.confirm("确定要永久删除这篇文章吗？此操作不可撤销！")) {
      return;
    }

    fetch(`/api/trash/${slug}`, {
      method: "DELETE",
    })
      .then(res => res.json())
      .then(data => {
        if (data.ok) {
          setMessage("已永久删除");
          loadTrash();
          setTimeout(() => setMessage(""), 3000);
        }
      })
      .catch(err => {
        console.error("删除失败:", err);
        setMessage("删除失败");
      });
  };

  const handleEmptyTrash = () => {
    if (!window.confirm("确定要清空回收站吗？此操作不可撤销！")) {
      return;
    }

    fetch("/api/trash", {
      method: "DELETE",
    })
      .then(res => res.json())
      .then(data => {
        if (data.ok) {
          setMessage(`已清空回收站，删除了 ${data.count} 篇文章`);
          loadTrash();
          setTimeout(() => setMessage(""), 3000);
        }
      })
      .catch(err => {
        console.error("清空失败:", err);
        setMessage("清空失败");
      });
  };

  if (loading) return <div style={{ padding: "20px" }}>加载中...</div>;

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h1>回收站</h1>
        {posts.length > 0 && (
          <button
            onClick={handleEmptyTrash}
            style={{
              padding: "4px 0",
              border: "none",
              borderBottom: "1px solid #000",
              background: "none",
              color: "#000",
              fontSize: "14px",
              cursor: "pointer",
              fontFamily: "inherit",
            }}
          >
            清空回收站
          </button>
        )}
      </div>

      {message && (
        <div style={{
          padding: "12px 20px",
          marginBottom: "20px",
          background: "#f0f0f0",
          color: "#333",
          borderRadius: "4px",
        }}>
          {message}
        </div>
      )}

      {posts.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "#666" }}>
          <p>回收站是空的</p>
          <Link to="/" style={{ color: "#000", textDecoration: "none", borderBottom: "1px solid #000", padding: "4px 0" }}>
            返回首页
          </Link>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {posts.map(post => (
            <div
              key={post.slug}
              style={{
                padding: "16px",
                border: "1px solid #e5e7eb",
                borderRadius: "8px",
                background: "#fff",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: "0 0 8px 0", fontSize: "18px" }}>{post.title}</h3>
                  <p style={{ margin: 0, color: "#666", fontSize: "14px" }}>
                    {post.author && `作者: ${post.author}`}
                    {post.deletedAt && (
                      <span style={{ marginLeft: "12px" }}>
                        删除时间: {new Date(post.deletedAt).toLocaleString()}
                      </span>
                    )}
                  </p>
                </div>
                <div style={{ display: "flex", gap: "16px" }}>
                  <button
                    onClick={() => handleRestore(post.slug)}
                    style={{
                      padding: "4px 0",
                      border: "none",
                      borderBottom: "1px solid #000",
                      background: "none",
                      color: "#000",
                      fontSize: "14px",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    恢复
                  </button>
                  <button
                    onClick={() => handleDeletePermanent(post.slug)}
                    style={{
                      padding: "4px 0",
                      border: "none",
                      borderBottom: "1px solid #000",
                      background: "none",
                      color: "#000",
                      fontSize: "14px",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    永久删除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: "30px" }}>
        <Link to="/" style={{ color: "#000", textDecoration: "none", borderBottom: "1px solid #000", padding: "4px 0", fontSize: "14px" }}>
          ← 返回首页
        </Link>
      </div>
    </div>
  );
}