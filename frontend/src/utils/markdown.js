import { marked } from "marked";
import katex from "katex";
import "katex/dist/katex.min.css";

export function markdownToHtml(mdText) {
  if (!mdText) return "";

  // 1. 匹配所有数学公式（行内、块级、环境）
  const mathPattern =
    /(\$\$[\s\S]+?\$\$|\$[^$]+\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\\begin\{[\s\S]+?\\end\{[\s\S]+?\})/g;

  // 2. 渲染公式
  let html = mdText.replace(mathPattern, (match) => {
    try {
      // 去掉包裹符号以便 KaTeX 渲染
      let content = match;
      let displayMode = false;

      if (match.startsWith("$$") && match.endsWith("$$")) {
        content = match.slice(2, -2).trim();
        displayMode = true;
      } else if (match.startsWith("\\[") && match.endsWith("\\]")) {
        content = match.slice(2, -2).trim();
        displayMode = true;
      } else if (match.startsWith("\\(") && match.endsWith("\\)")) {
        content = match.slice(2, -2).trim();
        displayMode = false;
      } else if (match.startsWith("\\begin")) {
        // 保留 \begin...\end... 原样给 KaTeX
        content = match.trim();
        displayMode = true;
      } else if (match.startsWith("$") && match.endsWith("$")) {
        content = match.slice(1, -1).trim();
        displayMode = false;
      }

      return katex.renderToString(content, {
        throwOnError: false,
        displayMode,
      });
    } catch (err) {
      console.error("KaTeX 渲染失败:", err);
      return match; // 出错时保留原文
    }
  });

  // 3. 让 marked 解析 Markdown（包括渲染好的公式 HTML）
  html = marked(html, { breaks: true });

  return html;
}
