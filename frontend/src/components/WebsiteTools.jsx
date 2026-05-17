import React from "react";
import { Link } from "react-router-dom";

export default function WebsiteTools() {
  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "20px" }}>
      <h1 style={{ marginBottom: "20px", fontSize: "28px" }}>Website Tools</h1>

      <div className="card-list">
        {/* 写文章卡片 */}
        <Link
          to="/new"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div className="card" style={{ fontFamily: "Sarasa-Mono-SC-Nerd", fontSize: 20 }}>
            <div className="card-title">写文章</div>
            <div className="card-meta">创建新文章</div>
            <div className="card-excerpt">点击创建并发布新的文章</div>
          </div>
        </Link>

        {/* 回收站卡片 */}
        <Link
          to="/trash"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <div className="card" style={{ fontFamily: "Sarasa-Mono-SC-Nerd", fontSize: 20 }}>
            <div className="card-title">回收站</div>
            <div className="card-meta">管理已删除的文章</div>
            <div className="card-excerpt">查看、恢复或永久删除已删除的文章</div>
          </div>
        </Link>
      </div>

      <div style={{ marginTop: "30px" }}>
        <Link to="/" style={{ color: "#000", textDecoration: "none", borderBottom: "1px solid #000", padding: "4px 0", fontSize: "14px" }}>
          ← 返回首页
        </Link>
      </div>
    </div>
  );
}