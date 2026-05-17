import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import "katex/dist/katex.min.css"; // KaTeX 样式
import "../css/MarkdownRenderer.css";

/**
 * preprocessMath(text)
 * - 把 \[ ... \] 替换成 $$ ... $$（remark-math 更容易识别）
 * - 在 $$ ... $$（和 \[...\]）块内把 \begin{eqnarray} -> \begin{aligned}（兼容性增强）
 */
function preprocessMath(text) {
  if (!text) return "";

  text = text.replace(/\\\[/g, "$$");
  text = text.replace(/\\\]/g, "$$");
  text = text.replace(/\\\(/g, "$");
  text = text.replace(/\\\)/g, "$");

  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (m, inner) => {
    let replaced = inner
      .replace(/\\begin\{eqnarray\*\?\}/g, "\\begin{aligned}")
      .replace(/\\end\{eqnarray\*\?\}/g, "\\end{aligned}")
      .replace(/\\begin\{eqnarray\}/g, "\\begin{aligned}")
      .replace(/\\end\{eqnarray\}/g, "\\end{aligned}");
    return `$$${replaced}$$`;
  });

  text = text.replace(/\\begin\{eqnarray\}([\s\S]*?)\\end\{eqnarray\}/g, (m, inner) => {
    const replaced = inner.replace(/\\newline/g, "\\\\");
    return `$$\\begin{aligned}${replaced}\\end{aligned}$$`;
  });

  return text;
}

function resolveImageSrc(src, collection, slug) {
  if (!src) return src;
  if (/^(https?:)?\/\//i.test(src) || src.startsWith("/")) {
    return src;
  }
  let base = "/posts";
  if (collection) base = `/posts/${encodeURIComponent(collection)}`;
  else if (slug) base = `/posts/${encodeURIComponent(slug)}`;
  const finalSrc = `${base}/${src}`.replace(/\/{2,}/g, "/");
  return finalSrc;
}

export default function MarkdownRenderer({ text, collection, slug }) {
  const src = preprocessMath(text || "");

  return (
    <div
      className="markdown-body"
      /* 注意：不要在这里把内容水平居中（margin: 0 auto），
         让父容器（例如 .post-view 或 .page-container）来控制宽度和对齐 */
      style={{
        width: "100%",
        padding: 0,
        lineHeight: "1.8",
      }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeRaw]}
        components={{
          img: ({ node, ...props }) => {
            const fixed = { ...props };
            fixed.src = resolveImageSrc(String(props.src || ""), collection, slug);
            return (
              <img
                {...fixed}
                style={{
                  maxWidth: "100%",
                  height: "auto",
                  display: "block",
                }}
                alt={props.alt || ""}
              />
            );
          },
        }}
      >
        {src}
      </ReactMarkdown>
    </div>
  );
}
