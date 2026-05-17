// src/components/SearchBar.jsx
import React from "react";

/**
 * SearchBar（轻量）
 * - value, onChange 由父组件管理
 * - 样式通过 src/css/main.css 中的 .search-input 提供（下划线）
 */
export default function SearchBar({ value, onChange }) {
  return (
    <div className="search-wrapper" aria-label="搜索文章">
      <input
        className="search-input"
        type="text"
        placeholder="搜索文章..."
        value={value}
        onChange={(e) => onChange && onChange(e.target.value)}
        aria-label="搜索文章"
      />
    </div>
  );
}
