import React from "react";
import { Link } from "react-router-dom";
import { getExcerpt } from "../utils";

export function getItemKey(post) {
  if (post.type === "tool") return `tool-${post.title}`;
  if (post.type === "collection") return `collection-${post.name}`;
  return `post-${post.slug}`;
}

export function getItemLink(post) {
  if (post.type === "tool") return "/tools";
  if (post.type === "collection") return `/collection/${encodeURIComponent(post.name)}`;
  if (post.collection) return `/collection/${encodeURIComponent(post.collection)}/${encodeURIComponent(post.slug)}`;
  return `/post/${encodeURIComponent(post.slug)}`;
}

export function getItemTitle(post) {
  if (post.type === "tool") return post.title;
  if (post.type === "collection") return post.name;
  return post.title;
}

export function getItemMeta(post) {
  if (post.type === "tool") return null;
  if (post.type === "collection") {
    return `作者: ${post.author || "佚名"} | 首篇时间: ${post.firstDate || "未知"}`;
  }
  return `作者: ${post.author || "佚名"} | 时间: ${post.date || "未知"}`;
}

export function getItemExcerpt(post) {
  if (post.type === "tool") return post.excerpt;
  if (post.type === "collection") return getExcerpt(post.excerpt);
  return getExcerpt(post.excerpt);
}

export default function PostCard({ post, showCollectionBadge = false }) {
  const link = getItemLink(post);
  const title = getItemTitle(post);
  const meta = getItemMeta(post);
  const excerpt = getItemExcerpt(post);
  const key = getItemKey(post);

  return (
    <Link
      to={link}
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <div className="card" style={{ fontFamily: "Sarasa-Mono-SC-Nerd", fontSize: 20 }}>
        <div className="card-title">
          {title}
          {showCollectionBadge && post.type === "post" && post.collection && (
            <span style={{ fontSize: 12, color: "#888", marginLeft: 8 }}>
              来自合集: {post.collection}
            </span>
          )}
        </div>
        {meta && <div className="card-meta">{meta}</div>}
        <div className="card-excerpt">{excerpt}</div>
      </div>
    </Link>
  );
}
