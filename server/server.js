import express from "express";
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import cors from "cors";
import multer from "multer";
import fse from "fs-extra";
import { fileURLToPath } from "url";

// 在 ESM 模块中获取 __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


const app = express();
app.use(cors());
app.use(express.json());

const ROOT = path.resolve(__dirname, "..");
process.cwd();
const POSTS_DIR = path.join(ROOT, "posts");
const TRASH_DIR = path.join(ROOT, "trash");
const UPLOADS_DIR = path.join(ROOT, "uploads");

[POSTS_DIR, TRASH_DIR, UPLOADS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

app.use("/uploads", express.static(UPLOADS_DIR));
app.use("/posts", express.static(POSTS_DIR));

const upload = multer({
  dest: UPLOADS_DIR,
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    if (ext) cb(null, true);
    else cb(new Error("仅允许上传图片"));
  }
});

function textFromMarkdown(md) {
  if (!md) return "";
  let s = md;
  s = s.replace(/```[\s\S]*?```/g, " ");
  s = s.replace(/`[^`]*`/g, " ");
  s = s.replace(/!\[([^\]]*)\]\([^\)]*\)/g, "$1");
  s = s.replace(/\[([^\]]+)\]\([^\)]*\)/g, "$1");
  s = s.replace(/^#{1,6}\s*/gm, "");
  s = s.replace(/<[^>]+>/g, " ");
  s = s.replace(/^\s*>+/gm, "");
  s = s.replace(/^\s*([-*+]|\d+\.)\s+/gm, "");
  s = s.replace(/[*_~]/g, "");
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

function readPostMeta(filePath) {
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = matter(raw);
  const data = parsed.data || {};
  const body = parsed.content || "";
  const excerptFull = textFromMarkdown(body) || "";
  const excerpt = excerptFull.slice(0, 30);
  return {
    slug: path.basename(filePath, ".md"), // ✅ 文件名
    title: data.title || path.basename(filePath, ".md"),
    date: data.date || null,
    author: data.author || "",
    excerpt,
  };
}


// 获取文章/合集列表（支持分页）
app.get("/api/posts", (req, res) => {
  try {
    const dirents = fs.readdirSync(POSTS_DIR, { withFileTypes: true });

    const items = dirents.map(entry => {
      try {
        if (entry.isFile()) {
          if (!entry.name.endsWith(".md")) return null;
          const meta = readPostMeta(path.join(POSTS_DIR, entry.name));
          return { type: "post", ...meta, slug: path.basename(entry.name, ".md") };
        }

        if (entry.isDirectory()) {
          const folderPath = path.join(POSTS_DIR, entry.name);
          const indexFile = path.join(folderPath, "index.md");

          if (fs.existsSync(indexFile)) {
            // 单篇文章（index.md）
            const meta = readPostMeta(indexFile);
            return { type: "post", ...meta, slug: entry.name };
          } else {
            // 合集
            const mdFiles = fs.readdirSync(folderPath).filter(f => f.endsWith(".md"));
            if (mdFiles.length === 0) {
              return { type: "collection", name: entry.name, count: 0 };
            }
            const sorted = mdFiles.sort();
            const first = sorted[0];
            const firstMeta = readPostMeta(path.join(folderPath, first));
            return {
              type: "collection",
              name: entry.name,
              count: mdFiles.length,
              author: firstMeta.author || "",
              firstDate: firstMeta.date || null,
              excerpt: firstMeta.excerpt || "",
            };
          }
        }
        return null;
      } catch (err) {
        console.error("处理目录项出错，跳过：", entry.name, err);
        return null;
      }
    }).filter(Boolean);

    // 分页处理
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const total = items.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const end = start + limit;
    const paginatedItems = items.slice(start, end);

    res.json({
      data: paginatedItems,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error("获取文章列表失败:", err);
    res.status(500).json({ error: "无法读取文章列表" });
  }
});

// 搜索文章（支持模糊匹配合集名称、文章标题）
app.get("/api/search", (req, res) => {
  try {
    const query = (req.query.q || "").trim().toLowerCase();
    
    if (!query) {
      return res.json({ data: [], total: 0 });
    }

    const results = [];
    const dirents = fs.readdirSync(POSTS_DIR, { withFileTypes: true });

    for (const entry of dirents) {
      try {
        if (entry.isFile() && entry.name.endsWith(".md")) {
          const filePath = path.join(POSTS_DIR, entry.name);
          const meta = readPostMeta(filePath);
          const slug = path.basename(entry.name, ".md");
          const title = meta.title || slug;
          
          if (fuzzyMatch(title, query)) {
            results.push({
              type: "post",
              slug,
              title,
              author: meta.author || "",
              date: meta.date || null,
              excerpt: meta.excerpt || "",
              matchField: "title",
            });
          }
        }

        if (entry.isDirectory()) {
          const folderPath = path.join(POSTS_DIR, entry.name);
          const indexFile = path.join(folderPath, "index.md");

          if (fs.existsSync(indexFile)) {
            const meta = readPostMeta(indexFile);
            const title = meta.title || entry.name;
            
            if (fuzzyMatch(title, query)) {
              results.push({
                type: "post",
                slug: entry.name,
                title,
                author: meta.author || "",
                date: meta.date || null,
                excerpt: meta.excerpt || "",
                matchField: "title",
              });
            }
          } else {
            if (fuzzyMatch(entry.name, query)) {
              const mdFiles = fs.readdirSync(folderPath).filter(f => f.endsWith(".md"));
              results.push({
                type: "collection",
                name: entry.name,
                title: entry.name,
                count: mdFiles.length,
                matchField: "collectionName",
              });
            }

            const mdFiles = fs.readdirSync(folderPath).filter(f => f.endsWith(".md"));
            for (const file of mdFiles) {
              try {
                const filePath = path.join(folderPath, file);
                const meta = readPostMeta(filePath);
                const slug = path.basename(file, ".md");
                const title = meta.title || slug;
                
                if (fuzzyMatch(title, query)) {
                  results.push({
                    type: "post",
                    slug,
                    title,
                    author: meta.author || "",
                    date: meta.date || null,
                    excerpt: meta.excerpt || "",
                    collection: entry.name,
                    matchField: "title",
                  });
                }
              } catch (e) {
                console.error("搜索时读取文件失败，跳过：", file, e);
              }
            }
          }
        }
      } catch (err) {
        console.error("搜索时处理目录项出错，跳过：", entry.name, err);
      }
    }

    res.json({
      data: results.slice(0, 50),
      total: results.length,
      query,
    });
  } catch (err) {
    console.error("搜索失败:", err);
    res.status(500).json({ error: "搜索失败" });
  }
});

// 模糊匹配函数 - 只匹配合集名和文章标题
function fuzzyMatch(text, query) {
  if (!text || !query) return false;
  const textLower = text.toLowerCase();
  
  // 直接包含匹配
  return textLower.includes(query);
}



// 获取合集内容
app.get("/api/collection/:name", (req, res) => {
  try {
    const folderPath = path.join(POSTS_DIR, req.params.name);
    if (!fs.existsSync(folderPath) || !fs.statSync(folderPath).isDirectory()) {
      return res.status(404).send("Collection not found");
    }
    const mdFiles = fs.readdirSync(folderPath).filter(f => f.endsWith(".md")).sort();
    const posts = mdFiles
      .map(f => {
        try {
          const meta = readPostMeta(path.join(folderPath, f));
          return { slug: path.basename(f, ".md"), ...meta }; // ✅ 用文件名作为 slug
        } catch (e) {
          console.error("读取合集中文件失败，跳过：", f, e);
          return null;
        }
      })
      .filter(Boolean);
    res.json(posts);
  } catch (err) {
    console.error("获取合集失败:", err);
    res.status(500).json({ error: "获取合集失败" });
  }
});


// 合集内文章
app.get("/api/posts/:collection/:slug", (req, res) => {
  try {
    const { collection, slug } = req.params;
    const filePath = path.join(POSTS_DIR, collection, `${slug}.md`);
    if (!fs.existsSync(filePath)) {
      return res.status(404).send("not found");
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = matter(raw);
    const data = parsed.data || {};
    const body = parsed.content || "";
    res.json({
      slug,
      title: data.title || slug,
      date: data.date || null,
      author: data.author || "",
      content: body,
      excerpt: textFromMarkdown(body).slice(0, 30),
    });
  } catch (err) {
    console.error("读取合集文章失败:", err);
    res.status(500).json({ error: "读取合集文章失败" });
  }
});

// 普通文章（单段路径）
app.get("/api/posts/:slug", (req, res) => {
  try {
    const slug = req.params.slug;
    let filePath = path.join(POSTS_DIR, `${slug}.md`);

    if (!fs.existsSync(filePath)) {
      const folderFileOld = path.join(POSTS_DIR, slug, `${slug}.md`);
      const folderFileIndex = path.join(POSTS_DIR, slug, "index.md");
      if (fs.existsSync(folderFileIndex)) {
        filePath = folderFileIndex;
      } else if (fs.existsSync(folderFileOld)) {
        filePath = folderFileOld;
      }
    }

    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).send("not found");
    }

    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = matter(raw);
    const data = parsed.data || {};
    const body = parsed.content || "";
    res.json({
      slug,
      title: data.title || slug,
      date: data.date || null,
      author: data.author || "",
      content: body,
      excerpt: textFromMarkdown(body).slice(0, 30),
    });
  } catch (err) {
    console.error("读取文章失败:", err);
    res.status(500).json({ error: "读取文章失败" });
  }
});

// 更新文章
app.put("/api/posts/:slug", (req, res) => {
  try {
    const { slug } = req.params;
    const { title, content, author } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: "内容不能为空" });
    }

    let filePath = path.join(POSTS_DIR, `${slug}.md`);
    let folderPath;

    if (!fs.existsSync(filePath)) {
      folderPath = path.join(POSTS_DIR, slug);
      filePath = path.join(folderPath, "index.md");
      
      if (!fs.existsSync(filePath)) {
        filePath = path.join(folderPath, `${slug}.md`);
      }
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "文章不存在" });
    }

    const date = new Date().toISOString().split('T')[0];
    const frontmatter = { title, author, date };
    const markdown = matter.stringify(content, frontmatter);
    
    fs.writeFileSync(filePath, markdown, "utf-8");
    
    res.json({ ok: true, message: "更新成功" });
  } catch (err) {
    console.error("更新文章失败:", err);
    res.status(500).json({ error: "更新失败" });
  }
});

// 更新合集中的文章
app.put("/api/posts/:collection/:slug", (req, res) => {
  try {
    const { collection, slug } = req.params;
    const { title, content, author } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: "内容不能为空" });
    }

    const filePath = path.join(POSTS_DIR, collection, `${slug}.md`);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "文章不存在" });
    }

    const date = new Date().toISOString().split('T')[0];
    const frontmatter = { title, author, date };
    const markdown = matter.stringify(content, frontmatter);
    
    fs.writeFileSync(filePath, markdown, "utf-8");
    
    res.json({ ok: true, message: "更新成功" });
  } catch (err) {
    console.error("更新文章失败:", err);
    res.status(500).json({ error: "更新失败" });
  }
});

app.delete("/api/posts/:slug", (req, res) => {
  try {
    const slugParts = req.params.slug.split("/");
    let srcPath;
    if (slugParts.length === 1) {
      srcPath = path.join(POSTS_DIR, slugParts[0], "index.md");
      if (!fs.existsSync(srcPath)) {
        srcPath = path.join(POSTS_DIR, `${slugParts[0]}.md`);
      }
    } else if (slugParts.length === 2) {
      srcPath = path.join(POSTS_DIR, slugParts[0], `${slugParts[1]}.md`);
    }
    if (!srcPath || !fs.existsSync(srcPath)) {
      return res.status(404).send("not found");
    }
    const destPath = path.join(TRASH_DIR, path.basename(srcPath));
    fse.moveSync(srcPath, destPath, { overwrite: true });
    res.json({ ok: true });
  } catch (err) {
    console.error("删除文章失败:", err);
    res.status(500).json({ error: "删除文章失败" });
  }
});

// 创建新文章
app.post("/api/posts", (req, res) => {
  try {
    const { title, content, author } = req.body;
    
    if (!content) {
      return res.status(400).json({ error: "内容不能为空" });
    }

    // 生成 slug（使用标题或默认值）
    let slug = title ? title.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-").replace(/^-|-$/g, "") : "untitled";
    if (!slug) slug = "untitled";

    const folderPath = path.join(POSTS_DIR, slug);
    const filePath = path.join(folderPath, "index.md");
    
    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }

    const date = new Date().toISOString().split('T')[0];
    const frontmatter = { title, author, date };
    const markdown = matter.stringify(content, frontmatter);
    
    fs.writeFileSync(filePath, markdown, "utf-8");
    
    res.json({ ok: true, slug, message: "创建成功" });
  } catch (err) {
    console.error("创建文章失败:", err);
    res.status(500).json({ error: "创建失败" });
  }
});

app.post("/api/upload", upload.single("file"), (req, res) => {
  try {
    res.json({ url: `/uploads/${req.file.filename}` });
  } catch (err) {
    console.error("上传失败:", err);
    res.status(500).json({ error: "上传失败" });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`✅ backend http://localhost:${PORT}`);});
