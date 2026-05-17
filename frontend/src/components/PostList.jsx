import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

export default function PostList() {
  const { collection } = useParams();
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    const url = collection
      ? `/api/collection/${encodeURIComponent(collection)}`
      : `/api/posts`;
    fetch(url)
      .then((r) => r.json())
      .then(data => setPosts(data.data || data))
      .catch((e) => console.error(e));
  }, [collection]);

  return (
    <div>
      {posts.map((p) => (
        <div key={p.slug || p.name} style={{ marginBottom: 26 }}>
          <h2 style={{ margin: 0 }}>
            {p.isCollection ? (
              <Link
                to={`/collection/${encodeURIComponent(p.name)}`} // 保持合集列表链接（编码）
                style={{ textDecoration: "none" }}
              >
                📁 {p.title || p.name}
              </Link>
            ) : collection ? (
              /* ✅ 修正这里：当处于合集页面时，链接到 /collection/:collection/:slug */
              <Link
                to={`/collection/${encodeURIComponent(collection)}/${encodeURIComponent(p.slug)}`}
                style={{ textDecoration: "none" }}
              >
                {p.title}
              </Link>
            ) : (
              <Link
                to={`/post/${encodeURIComponent(p.slug)}`}
                style={{ textDecoration: "none" }}
              >
                {p.title}
              </Link>
            )}
          </h2>
        </div>
      ))}
    </div>
  );
}
