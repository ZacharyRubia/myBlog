// src/main.jsx
import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Outlet, useLocation } from "react-router-dom";

import App from "./App";
import PostView from "./components/PostView";
import NewPost from "./components/NewPost";
import EditPost from "./components/EditPost";
import CollectionView from "./components/CollectionView";

import SearchBar from "./components/SearchBar";
import "./css/main.css";

/**
 * Layout：全局布局。注意 Layout 是作为 Route element 被 Router 渲染，
 * 所以可以在 Layout 内部使用 useLocation().
 */
function LayoutInner() {
  const location = useLocation();
  const [search, setSearch] = useState(""); // 搜索状态

  // 禁用 Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        console.log("已阻止保存页面的快捷键 Ctrl+S / Cmd+S");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // 仅在以下场景显示搜索框：
  //  - 首页：pathname === '/'
  //  - 合集列表页：精确匹配 /collection/:collection （不包括 /collection/:collection/:slug）
  const pathname = location.pathname || "";
  const showSearch = pathname === "/" || /^\/collection\/[^\/]+$/.test(pathname);

  return (
    <div>
      <header>
        <div className="page-container header-row" style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <h1 className="main-page-header">Philosophical Toddler</h1>
          {/* 仅在 showSearch 时渲染搜索 */}
          {showSearch ? (
            <div className="search-wrapper" style={{ marginLeft: "auto", display: "flex", justifyContent: "flex-end" }}>
              <SearchBar value={search} onChange={setSearch} />
            </div>
          ) : null}
        </div>
      </header>

      {/* 把 search 通过 Outlet context 传给子路由（子组件可以 useOutletContext() 读取） */}
      <main className="page-container">
        <Outlet context={{ search }} />
      </main>
    </div>
  );
}

/**
 * 由于 useLocation 必需在 Router 内部使用，我们在 Routes 中把 LayoutInner 作为 element。
 * 这里外层仍然是 BrowserRouter（不需要变动）。
 */
function Layout() {
  return <LayoutInner />;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter
    future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}
  >
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<App />} />
        <Route path="collection/:collection" element={<CollectionView />} />
        <Route path="collection/:collection/:slug" element={<PostView />} />
        <Route path="post/:slug" element={<PostView />} />
        <Route path="new" element={<NewPost />} />
        <Route path="edit/:slug" element={<EditPost />} />
      </Route>
    </Routes>
  </BrowserRouter>
);
