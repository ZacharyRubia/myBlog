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

const upload = multer({ dest: UPLOADS_DIR });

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

// 模糊匹配函数
function fuzzyMatch(text, query) {
  if (!text || !query) return false;
  const textLower = text.toLowerCase();
  
  if (textLower.includes(query)) return true;
  
  const textPinyin = toPinyin(textLower);
  const queryPinyin = toPinyin(query);
  
  if (textPinyin.includes(queryPinyin)) return true;
  
  if (queryPinyin.length >= 2) {
    const queryFirstChars = queryPinyin.split(' ').map(word => word[0]).join('');
    if (textPinyin.split(' ').map(word => word[0]).join('').includes(queryFirstChars)) {
      return true;
    }
  }
  
  let queryIdx = 0;
  for (let i = 0; i < textLower.length && queryIdx < query.length; i++) {
    if (textLower[i] === query[queryIdx]) {
      queryIdx++;
    }
  }
  
  return queryIdx === query.length;
}

// 汉字转拼音（简易版）
function toPinyin(text) {
  const pinyinMap = {
    '啊': 'a', '阿': 'a', '爱': 'ai', '安': 'an', '暗': 'an',
    '八': 'ba', '把': 'ba', '吧': 'ba', '巴': 'ba', '爸': 'ba', '白': 'bai', '百': 'bai', '拜': 'bai', '班': 'ban', '半': 'ban', '办': 'ban', '帮': 'bang', '包': 'bao', '保': 'bao', '报': 'bao', '北': 'bei', '被': 'bei', '本': 'ben', '比': 'bi', '笔': 'bi', '边': 'bian', '变': 'bian', '便': 'bian', '别': 'bie', '病': 'bing', '博': 'bo', '不': 'bu', '步': 'bu',
    '才': 'cai', '材': 'cai', '菜': 'cai', '参': 'can', '草': 'cao', '层': 'ceng', '茶': 'cha', '查': 'cha', '差': 'cha', '常': 'chang', '长': 'chang', '场': 'chang', '唱': 'chang', '超': 'chao', '朝': 'chao', '车': 'che', '陈': 'chen', '成': 'cheng', '城': 'cheng', '程': 'cheng', '吃': 'chi', '持': 'chi', '出': 'chu', '初': 'chu', '除': 'chu', '楚': 'chu', '传': 'chuan', '创': 'chuang', '春': 'chun', '词': 'ci', '次': 'ci', '从': 'cong', '村': 'cun', '错': 'cuo',
    '打': 'da', '大': 'da', '带': 'dai', '代': 'dai', '待': 'dai', '单': 'dan', '但': 'dan', '蛋': 'dan', '道': 'dao', '到': 'dao', '得': 'de', '的': 'de', '等': 'deng', '低': 'di', '底': 'di', '地': 'di', '弟': 'di', '第': 'di', '点': 'dian', '电': 'dian', '店': 'dian', '调': 'diao', '掉': 'diao', '顶': 'ding', '定': 'ding', '丢': 'diu', '东': 'dong', '冬': 'dong', '懂': 'dong', '动': 'dong', '读': 'du', '短': 'duan', '段': 'duan', '断': 'duan', '对': 'dui', '队': 'dui', '多': 'duo',
    '饿': 'e', '恶': 'e', '儿': 'er', '耳': 'er', '二': 'er',
    '发': 'fa', '法': 'fa', '反': 'fan', '饭': 'fan', '范': 'fan', '方': 'fang', '房': 'fang', '放': 'fang', '非': 'fei', '肥': 'fei', '费': 'fei', '分': 'fen', '纷': 'fen', '粉': 'fen', '份': 'fen', '风': 'feng', '封': 'feng', '服': 'fu', '福': 'fu', '父': 'fu', '付': 'fu', '负': 'fu', '附': 'fu', '复': 'fu', '副': 'fu', '富': 'fu',
    '该': 'gai', '改': 'gai', '感': 'gan', '刚': 'gang', '高': 'gao', '告': 'gao', '哥': 'ge', '歌': 'ge', '个': 'ge', '各': 'ge', '给': 'gei', '跟': 'gen', '根': 'gen', '工': 'gong', '公': 'gong', '共': 'gong', '功': 'gong', '古': 'gu', '故': 'gu', '瓜': 'gua', '挂': 'gua', '关': 'guan', '管': 'guan', '光': 'guang', '广': 'guang', '规': 'gui', '贵': 'gui', '国': 'guo', '果': 'guo',
    '还': 'hai', '孩': 'hai', '海': 'hai', '害': 'hai', '汉': 'han', '号': 'hao', '好': 'hao', '号': 'hao', '喝': 'he', '何': 'he', '合': 'he', '和': 'he', '河': 'he', '黑': 'hei', '很': 'hen', '红': 'hong', '后': 'hou', '候': 'hou', '呼': 'hu', '忽': 'hu', '湖': 'hu', '虎': 'hu', '护': 'hu', '互': 'hu', '户': 'hu', '花': 'hua', '华': 'hua', '化': 'hua', '画': 'hua', '话': 'hua', '坏': 'huai', '欢': 'huan', '环': 'huan', '换': 'huan', '黄': 'huang', '回': 'hui', '汇': 'hui', '会': 'hui', '婚': 'hun', '活': 'huo', '火': 'huo', '伙': 'huo',
    '基': 'ji', '机': 'ji', '鸡': 'ji', '积': 'ji', '激': 'ji', '级': 'ji', '即': 'ji', '极': 'ji', '急': 'ji', '集': 'ji', '济': 'ji', '计': 'ji', '记': 'ji', '纪': 'ji', '继': 'ji', '继': 'ji', '继': 'ji', '家': 'jia', '加': 'jia', '价': 'jia', '架': 'jia', '假': 'jia', '嫁': 'jia', '尖': 'jian', '间': 'jian', '肩': 'jian', '艰': 'jian', '简': 'jian', '见': 'jian', '件': 'jian', '建': 'jian', '剑': 'jian', '江': 'jiang', '讲': 'jiang', '奖': 'jiang', '交': 'jiao', '脚': 'jiao', '角': 'jiao', '教': 'jiao', '叫': 'jiao', '街': 'jie', '节': 'jie', '劫': 'jie', '结': 'jie', '姐': 'jie', '解': 'jie', '界': 'jie', '借': 'jie', '今': 'jin', '金': 'jin', '仅': 'jin', '尽': 'jin', '进': 'jin', '近': 'jin', '京': 'jing', '经': 'jing', '精': 'jing', '景': 'jing', '静': 'jing', '九': 'jiu', '久': 'jiu', '酒': 'jiu', '旧': 'jiu', '救': 'jiu', '就': 'jiu', '举': 'ju', '局': 'ju', '橘': 'ju', '据': 'ju', '巨': 'ju', '具': 'ju', '剧': 'ju', '聚': 'ju', '决': 'jue', '觉': 'jue', '绝': 'jue',
    '开': 'kai', '看': 'kan', '抗': 'kang', '考': 'kao', '靠': 'kao', '科': 'ke', '可': 'ke', '课': 'ke', '刻': 'ke', '客': 'ke', '肯': 'ken', '空': 'kong', '口': 'kou', '哭': 'ku', '苦': 'ku', '快': 'kuai', '块': 'kuai', '宽': 'kuan', '款': 'kuan', '况': 'kuang', '矿': 'kuang', '亏': 'kui', '困': 'kun',
    '拉': 'la', '来': 'lai', '蓝': 'lan', '篮': 'lan', '浪': 'lang', '老': 'lao', '乐': 'le', '累': 'lei', '类': 'lei', '泪': 'lei', '冷': 'leng', '离': 'li', '里': 'li', '理': 'li', '礼': 'li', '李': 'li', '历': 'li', '立': 'li', '利': 'li', '力': 'li', '连': 'lian', '脸': 'lian', '练': 'lian', '凉': 'liang', '两': 'liang', '亮': 'liang', '量': 'liang', '林': 'lin', '临': 'lin', '零': 'ling', '领': 'ling', '另': 'ling', '留': 'liu', '流': 'liu', '六': 'liu', '龙': 'long', '楼': 'lou', '陆': 'lu', '路': 'lu', '旅': 'lu', '绿': 'lv', '律': 'lv', '虑': 'lv', '率': 'lv', '滤': 'lv',
    '妈': 'ma', '马': 'ma', '吗': 'ma', '买': 'mai', '卖': 'mai', '满': 'man', '慢': 'man', '忙': 'mang', '毛': 'mao', '冒': 'mao', '帽': 'mao', '么': 'me', '没': 'mei', '每': 'mei', '美': 'mei', '妹': 'mei', '门': 'men', '们': 'men', '梦': 'meng', '迷': 'mi', '米': 'mi', '面': 'mian', '民': 'min', '明': 'ming', '名': 'ming', '命': 'ming', '母': 'mu', '目': 'mu', '木': 'mu', '墓': 'mu', '幕': 'mu', '慕': 'mu', '牧': 'mu',
    '拿': 'na', '哪': 'na', '那': 'na', '奶': 'nai', '男': 'nan', '南': 'nan', '难': 'nan', '呢': 'ne', '内': 'nei', '能': 'neng', '你': 'ni', '年': 'nian', '念': 'nian', '娘': 'niang', '鸟': 'niao', '您': 'nin', '牛': 'niu', '农': 'nong', '弄': 'nong', '女': 'nv', '暖': 'nuan', '诺': 'nuo',
    '欧': 'ou',
    '怕': 'pa', '拍': 'pai', '排': 'pai', '派': 'pai', '判': 'pan', '旁': 'pang', '跑': 'pao', '朋': 'peng', '皮': 'pi', '片': 'pian', '票': 'piao', '飘': 'piao', '品': 'pin', '平': 'ping', '凭': 'ping', '苹': 'ping', '破': 'po', '普': 'pu', '谱': 'pu',
    '七': 'qi', '期': 'qi', '其': 'qi', '奇': 'qi', '骑': 'qi', '起': 'qi', '气': 'qi', '汽': 'qi', '器': 'qi', '企': 'qi', '器': 'qi', '恰': 'qia', '千': 'qian', '前': 'qian', '钱': 'qian', '浅': 'qian', '强': 'qiang', '墙': 'qiang', '抢': 'qiang', '桥': 'qiao', '巧': 'qiao', '悄': 'qiao', '瞧': 'qiao', '青': 'qing', '轻': 'qing', '清': 'qing', '情': 'qing', '请': 'qing', '秋': 'qiu', '求': 'qiu', '球': 'qiu', '区': 'qu', '去': 'qu', '趣': 'qu', '全': 'quan', '却': 'que', '确': 'que', '群': 'qun',
    '然': 'ran', '让': 'rang', '绕': 'rao', '热': 're', '人': 'ren', '认': 'ren', '日': 'ri', '容': 'rong', '肉': 'rou', '如': 'ru', '入': 'ru', '软': 'ruan', '若': 'ruo',
    '撒': 'sa', '洒': 'sa', '萨': 'sa', '三': 'san', '散': 'san', '色': 'se', '森': 'sen', '杀': 'sha', '沙': 'sha', '啥': 'sha', '山': 'shan', '晒': 'shai', '山': 'shan', '善': 'shan', '商': 'shang', '伤': 'shang', '上': 'shang', '尚': 'shang', '少': 'shao', '社': 'she', '舍': 'she', '射': 'she', '设': 'she', '社': 'she', '深': 'shen', '神': 'shen', '什': 'shen', '生': 'sheng', '声': 'sheng', '省': 'sheng', '师': 'shi', '十': 'shi', '时': 'shi', '实': 'shi', '食': 'shi', '使': 'shi', '始': 'shi', '世': 'shi', '市': 'shi', '式': 'shi', '试': 'shi', '室': 'shi', '视': 'shi', '是': 'shi', '事': 'shi', '市': 'shi', '适': 'shi', '室': 'shi', '收': 'shou', '手': 'shou', '首': 'shou', '受': 'shou', '书': 'shu', '树': 'shu', '术': 'shu', '竖': 'shu', '数': 'shu', '双': 'shuang', '水': 'shui', '睡': 'shui', '顺': 'shun', '说': 'shuo', '思': 'si', '死': 'si', '四': 'si', '似': 'si', '送': 'song', '诉': 'su', '速': 'su', '素': 'su', '酸': 'suan', '算': 'suan', '虽': 'sui', '岁': 'sui', '碎': 'sui', '孙': 'sun', '损': 'sun', '所': 'suo',
    '他': 'ta', '她': 'ta', '它': 'ta', '台': 'tai', '太': 'tai', '态': 'tai', '抬': 'tai', '谈': 'tan', '弹': 'tan', '坦': 'tan', '叹': 'tan', '探': 'tan', '汤': 'tang', '糖': 'tang', '躺': 'tang', '逃': 'tao', '桃': 'tao', '特': 'te', '疼': 'teng', '提': 'ti', '题': 'ti', '体': 'ti', '替': 'ti', '天': 'tian', '田': 'tian', '甜': 'tian', '条': 'tiao', '跳': 'tiao', '铁': 'tie', '听': 'ting', '停': 'ting', '庭': 'ting', '通': 'tong', '同': 'tong', '统': 'tong', '痛': 'tong', '头': 'tou', '投': 'tou', '透': 'tou', '图': 'tu', '土': 'tu', '团': 'tuan', '推': 'tui', '腿': 'tui', '外': 'wai', '弯': 'wan', '完': 'wan', '玩': 'wan', '晚': 'wan', '万': 'wan', '王': 'wang', '往': 'wang', '网': 'wang', '忘': 'wang', '望': 'wang', '危': 'wei', '位': 'wei', '文': 'wen', '问': 'wen', '我': 'wo', '握': 'wo', '屋': 'wu', '无': 'wu', '五': 'wu', '午': 'wu', '物': 'wu', '务': 'wu',
    '西': 'xi', '息': 'xi', '希': 'xi', '习': 'xi', '洗': 'xi', '喜': 'xi', '系': 'xi', '细': 'xi', '隙': 'xi', '下': 'xia', '夏': 'xia', '先': 'xian', '仙': 'xian', '闲': 'xian', '显': 'xian', '现': 'xian', '线': 'xian', '限': 'xian', '相': 'xiang', '香': 'xiang', '想': 'xiang', '向': 'xiang', '象': 'xiang', '像': 'xiang', '小': 'xiao', '校': 'xiao', '笑': 'xiao', '些': 'xie', '写': 'xie', '谢': 'xie', '心': 'xin', '新': 'xin', '信': 'xin', '星': 'xing', '行': 'xing', '形': 'xing', '醒': 'xing', '姓': 'xing', '休': 'xiu', '修': 'xiu', '羞': 'xiu', '秀': 'xiu', '需': 'xu', '须': 'xu', '徐': 'xu', '许': 'xu', '学': 'xue', '雪': 'xue', '血': 'xue', '讯': 'xun', '迅': 'xun',
    '压': 'ya', '牙': 'ya', '哑': 'ya', '言': 'yan', '研': 'yan', '眼': 'yan', '演': 'yan', '阳': 'yang', '养': 'yang', '样': 'yang', '腰': 'yao', '摇': 'yao', '咬': 'yao', '药': 'yao', '要': 'yao', '爷': 'ye', '也': 'ye', '夜': 'ye', '业': 'ye', '叶': 'ye', '页': 'ye', '以': 'yi', '已': 'yi', '意': 'yi', '易': 'yi', '因': 'yin', '音': 'yin', '银': 'yin', '引': 'yin', '印': 'yin', '英': 'ying', '应': 'ying', '影': 'ying', '映': 'ying', '用': 'yong', '永': 'yong', '泳': 'yong', '勇': 'yong', '涌': 'yong', '永': 'yong', '优': 'you', '由': 'you', '油': 'you', '游': 'you', '友': 'you', '有': 'you', '又': 'you', '右': 'you', '鱼': 'yu', '雨': 'yu', '语': 'yu', '与': 'yu', '预': 'yu', '域': 'yu', '欲': 'yu', '元': 'yuan', '原': 'yuan', '园': 'yuan', '远': 'yuan', '院': 'yuan', '愿': 'yuan', '约': 'yue', '月': 'yue', '乐': 'yue', '越': 'yue', '云': 'yun', '运': 'yun', '允': 'yun',
    '在': 'zai', '再': 'zai', '早': 'zao', '怎': 'zen', '曾': 'zeng', '扎': 'zha', '眨': 'zha', '诈': 'zha', '炸': 'zha', '站': 'zhan', '张': 'zhang', '掌': 'zhang', '丈': 'zhang', '涨': 'zhang', '帐': 'zhang', '账': 'zhang', '招': 'zhao', '找': 'zhao', '照': 'zhao', '者': 'zhe', '这': 'zhe', '着': 'zhe', '真': 'zhen', '振': 'zhen', '镇': 'zhen', '正': 'zheng', '政': 'zheng', '争': 'zheng', '证': 'zheng', '之': 'zhi', '支': 'zhi', '知': 'zhi', '执': 'zhi', '直': 'zhi', '值': 'zhi', '职': 'zhi', '只': 'zhi', '纸': 'zhi', '指': 'zhi', '至': 'zhi', '治': 'zhi', '中': 'zhong', '终': 'zhong', '钟': 'zhong', '种': 'zhong', '重': 'zhong', '周': 'zhou', '洲': 'zhou', '主': 'zhu', '住': 'zhu', '注': 'zhu', '祝': 'zhu', '驻': 'zhu', '抓': 'zhua', '专': 'zhuan', '转': 'zhuan', '赚': 'zhuan', '装': 'zhuang', '准': 'zhun', '桌': 'zhuo', '着': 'zhuo', '字': 'zi', '自': 'zi', '资': 'zi', '紫': 'zi', '子': 'zi', '走': 'zou', '奏': 'zou', '租': 'zu', '足': 'zu', '组': 'zu', '祖': 'zu', '组': 'zu', '嘴': 'zui', '最': 'zui', '昨': 'zuo', '左': 'zuo', '作': 'zuo', '坐': 'zuo', '座': 'zuo',
  };
  
  let result = '';
  for (const char of text) {
    if (pinyinMap[char]) {
      result += pinyinMap[char];
    } else if (/[a-z0-9]/.test(char)) {
      result += char;
    } else {
      result += ' ';
    }
  }
  
  return result.replace(/\s+/g, ' ').trim();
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
