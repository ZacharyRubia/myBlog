// src/main.jsx
import React, { useState, useEffect, useCallback, useRef } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Outlet, useLocation, Link } from "react-router-dom";

import App from "./App";
import PostView from "./components/PostView";
import NewPost from "./components/NewPost";
import EditPost from "./components/EditPost";
import Trash from "./components/Trash";
import WebsiteTools from "./components/WebsiteTools";
import CollectionView from "./components/CollectionView";
import { ToastProvider } from "./components/Toast";

import SearchBar from "./components/SearchBar";
import "./css/main.css";

function LayoutInner() {
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef(null);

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

  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (!search.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(search)}`);
        const data = await res.json();
        setSearchResults(data.data || []);
      } catch (err) {
        console.error("搜索失败:", err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [search]);

  const pathname = location.pathname || "";
  const showSearch = pathname === "/" || /^\/collection\/[^\/]+$/.test(pathname);

  return (
    <div>
      <header>
        <div className="page-container header-row" style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <h1 className="main-page-header" style={{ margin: 0 }}>
            <Link to="/" style={{ textDecoration: "none", color: "inherit" }}>
              Philosophical Toddler
            </Link>
          </h1>
          {showSearch ? (
            <div className="search-wrapper" style={{ marginLeft: "auto", display: "flex", justifyContent: "flex-end" }}>
              <SearchBar value={search} onChange={setSearch} />
            </div>
          ) : null}
        </div>
      </header>

      <main className="page-container">
        <Outlet context={{ search, searchResults, isSearching }} />
      </main>
    </div>
  );
}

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
    <ToastProvider>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<App />} />
          <Route path="collection/:collection" element={<CollectionView />} />
          <Route path="collection/:collection/:slug" element={<PostView />} />
          <Route path="post/:slug" element={<PostView />} />
          <Route path="new" element={<NewPost />} />
          <Route path="trash" element={<Trash />} />
          <Route path="tools" element={<WebsiteTools />} />
          <Route path="edit/:slug" element={<EditPost />} />
          <Route path="edit/:collection/:slug" element={<EditPost />} />
        </Route>
      </Routes>
    </ToastProvider>
  </BrowserRouter>
);