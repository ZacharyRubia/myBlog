// src/utils/index.js

/**
 * 获取文章摘要
 * @param {string} text - 原始文本
 * @param {number} maxLength - 最大长度（默认30）
 * @returns {string} 截取后的摘要
 */
export function getExcerpt(text, maxLength = 30) {
  if (!text) return "";
  let clean = text.replace(/[\r\n]+/g, " ").trim();
  if (clean.length <= maxLength) return clean;

  let truncated = clean.slice(0, maxLength);
  const lastPunctuation = Math.max(
    truncated.lastIndexOf("。"),
    truncated.lastIndexOf("."),
    truncated.lastIndexOf(" "),
    truncated.lastIndexOf("，"),
    truncated.lastIndexOf(",")
  );
  if (lastPunctuation > 0) {
    truncated = truncated.slice(0, lastPunctuation + 1);
  }
  return truncated + (truncated.endsWith("。") || truncated.endsWith(".") ? "" : "...");
}
