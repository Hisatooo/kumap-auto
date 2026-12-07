// クマップ サークル図鑑：学生団体の紹介カルーセル（無料掲載）。
// 使い方: npm run circle -- circles/<団体フォルダ>   （circle.json と写真を置いたフォルダ）
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { z } from "zod";
import { SLIDE_HEIGHT, SLIDE_WIDTH } from "./config.js";

const photoFile = z.string().regex(/^[\w-]+\.(jpe?g|png)$/i, "写真はフォルダ内のファイル名（例 cover.jpg）");

export const CircleSchema = z.object({
  file_no: z.number().int().positive(),
  name: z.string().min(1).max(16).describe("団体名。改行は\\n、1行8文字まで"),
  genre: z.string().max(10).describe("例: 写真・アート"),
  catch: z.string().max(24).describe("表紙の一言"),
  tags: z.array(z.string().max(8)).min(1).max(3),
  about: z.string().min(40).max(120),
  members: z.string().max(6).describe("例: 42"),
  frequency: z.string().max(6).describe("例: 週1回"),
  ratio: z.object({ male: z.number().min(0).max(100), female: z.number().min(0).max(100) }),
  photos: z.object({ cover: photoFile, gallery: z.array(z.object({ file: photoFile, caption: z.string().max(16) })).min(2).max(3) }),
  events: z.array(z.object({ month: z.number().int().min(1).max(12), title: z.string().max(14) })).min(3).max(6),
  voice: z.object({ text: z.string().max(70), who: z.string().max(16) }),
  join: z.object({
    days: z.string().max(20),
    place: z.string().max(20),
    fee: z.string().max(20),
    target: z.string().max(20),
    shinkan: z.string().max(36).describe("新歓・見学の案内"),
  }),
  instagram: z.string().regex(/^[\w.]+$/, "@ を付けずに"),
  consent: z.literal(true, { message: "写っている全員の掲載同意が取れていないので作れません" }),
  sample: z.boolean().default(false).describe("見本のときだけ true（表紙に「見本」と出る）"),
});

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const br = (s) => esc(s).replace(/\\n|\n/g, "<br>");

const dataUrl = (file) => {
  if (!existsSync(file)) throw new Error(`写真がありません: ${file}`);
  const mime = /\.png$/i.test(file) ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${readFileSync(file).toString("base64")}`;
};
const ICON_FILE = new URL("../assets/icon.png", import.meta.url);

// 色は熊大の紫（通常投稿の赤と区別するため。ロゴの影だけクマップの赤）。
// 雑誌の誌面に寄せる：見出しは明朝、本文は Zen Kaku Gothic、罫線と柱とノンブル。丸いカード・英語の見出しは使わない。
const STYLE = `
:root { --paper:#f4f1ea; --ink:#1b1b1b; --grey:#6d685e; --line:#cfc8b8; --red:#c3282e; --accent:#6a3d9a; --deep:#2b1845; --bg:#f3eee4; --lilac:#e2cdf5; }
* { box-sizing:border-box; margin:0; padding:0; }
body { width:${SLIDE_WIDTH}px; height:${SLIDE_HEIGHT}px; position:relative; overflow:hidden; font-family:"Zen Kaku Gothic New",sans-serif; background:var(--paper); color:var(--ink); font-feature-settings:"palt"; }
.abs { position:absolute; }
.fit { overflow:hidden; }
.min { font-family:"Shippori Mincho B1",serif; }
.logo { font-weight:900; text-shadow:2px 2px 0 var(--red); letter-spacing:.02em; }
.icon { border-radius:50%; background:center/cover; }
.run { left:72px; right:72px; top:64px; height:56px; display:flex; align-items:center; justify-content:space-between; border-bottom:3px solid var(--accent); font-size:22px; font-weight:500; letter-spacing:.08em; }
.run b { font-weight:700; }
.folio { left:72px; right:72px; bottom:46px; display:flex; justify-content:space-between; align-items:flex-end; font-size:20px; font-weight:500; letter-spacing:.06em; color:var(--grey); }
.folio .n { font-family:"Shippori Mincho B1",serif; font-weight:700; font-size:36px; line-height:1; color:var(--ink); }
.lbl { font-size:22px; font-weight:700; letter-spacing:.2em; color:var(--accent); }
.h { font-family:"Shippori Mincho B1",serif; font-weight:700; font-size:76px; line-height:1.2; letter-spacing:.02em; }
.tbl { border-top:2px solid var(--ink); border-bottom:2px solid var(--ink); }
.tr { display:flex; align-items:baseline; border-top:1px solid var(--line); padding:24px 0; }
.tr:first-child { border-top:none; }
.tr .k { width:190px; flex:none; font-size:24px; font-weight:500; color:var(--grey); letter-spacing:.1em; }
.tr .v { flex:1; font-size:36px; font-weight:700; white-space:nowrap; }
.ph { background:center/cover; }
.cap { font-size:22px; font-weight:500; letter-spacing:.04em; }
.cap i { font-style:normal; font-family:"Shippori Mincho B1",serif; font-weight:800; color:var(--accent); margin-right:12px; }
`;

const FIT = `for (const el of document.querySelectorAll(".fit")) {
  let size = parseFloat(getComputedStyle(el).fontSize);
  while ((el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && size > 16) { size -= 2; el.style.fontSize = size + "px"; }
}`;

const FONTS = "https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@500;600;700;800&family=Zen+Kaku+Gothic+New:wght@400;500;700;900&display=block";
const doc = (body, bg = "var(--paper)") => `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<link href="${FONTS}" rel="stylesheet"><style>${STYLE}</style></head><body style="background:${bg}">${body}</body></html>`;

const oneLine = (s) => esc(String(s).replace(/\\n|\n/g, " "));

// 柱（ページ上の見出し帯）とノンブル。
const runHead = (c, { light = false } = {}) =>
  `<div class="abs run" style="${light ? "color:var(--bg);border-color:rgba(243,238,228,.5)" : ""}"><span><b>熊大サークル図鑑</b>　第${c.file_no}回</span><span>${oneLine(c.name)}</span></div>`;
const folio = (page, total, { light = false } = {}) =>
  `<div class="abs folio" style="${light ? "color:rgba(243,238,228,.7)" : ""}"><span>クマップ　@kumap_info</span><span class="n" style="${light ? "color:var(--bg)" : ""}">${page}<span style="font-size:20px;opacity:.6"> / ${total}</span></span></div>`;
const heading = (label, title) => `
<div class="abs lbl" style="left:72px;top:186px">${label}</div>
<div class="abs h" style="left:72px;top:226px">${title}</div>`;

function coverPage(c, img, icon) {
  return doc(`
<div class="abs ph" style="inset:0;background-image:url(${img.cover})"></div>
<div class="abs" style="inset:0;background:linear-gradient(rgba(0,0,0,.5) 0%,rgba(0,0,0,0) 22%,rgba(0,0,0,0) 52%,rgba(43,24,69,.88) 100%)"></div>
<div class="abs" style="left:0;right:0;bottom:0;height:16px;background:var(--accent)"></div>
<div class="abs icon" style="left:72px;top:64px;width:56px;height:56px;background-image:url(${icon})"></div>
<div class="abs logo" style="left:142px;top:70px;font-size:30px;color:#fff">クマップ</div>
<div class="abs" style="right:72px;top:60px;text-align:right;color:#fff">
  <div class="min" style="display:inline-block;background:var(--accent);padding:8px 18px;font-weight:800;font-size:46px;letter-spacing:.06em;line-height:1.1">熊大サークル図鑑</div>
  <div style="font-weight:500;font-size:22px;letter-spacing:.14em;margin-top:10px">第${c.file_no}回　${esc(c.genre)}</div>
</div>
${c.sample ? `<div class="abs" style="left:72px;top:150px;background:#fff;color:var(--accent);font-weight:700;font-size:22px;padding:4px 14px">見本</div>` : ""}
<div class="abs fit min" style="right:56px;top:230px;width:300px;height:760px;writing-mode:vertical-rl;white-space:nowrap;font-weight:800;font-size:150px;line-height:1.15;letter-spacing:.08em;color:#fff;text-shadow:0 2px 30px rgba(0,0,0,.35)">${br(c.name)}</div>
<div class="abs" style="left:72px;top:1030px;width:820px;border-top:1px solid rgba(255,255,255,.7);padding-top:26px;color:#fff">
  <div class="fit min" style="height:140px;font-weight:700;font-size:54px;line-height:1.25;text-wrap:balance">${esc(c.catch)}</div>
  <div style="font-weight:500;font-size:24px;letter-spacing:.08em;margin-top:18px;opacity:.92">${c.tags.map(esc).join("・")}　｜　部員${esc(c.members)}人</div>
</div>`);
}

function aboutPage(c, page, total) {
  const male = Math.round((c.ratio.male / (c.ratio.male + c.ratio.female || 1)) * 100);
  const cell = (label, value, first = false) =>
    `<div style="padding:30px 0 34px ${first ? 0 : 34}px;${first ? "" : "border-left:1px solid var(--line)"}">
  <div style="font-size:22px;font-weight:500;color:var(--grey);letter-spacing:.12em">${label}</div>
  <div class="fit min" style="height:120px;margin-top:14px;font-weight:700;font-size:104px;line-height:1.1;white-space:nowrap">${value}</div></div>`;
  const unit = (s) => `<span style="font-size:36px;margin-left:6px">${s}</span>`;
  return doc(`${runHead(c)}${heading("団体について", "どんな団体？")}
<div class="abs fit" style="left:72px;top:380px;width:936px;height:440px;font-weight:500;font-size:34px;line-height:2;text-align:justify">${esc(c.about)}</div>
<div class="abs tbl" style="left:72px;top:880px;width:936px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))">
  ${cell("部員", `${esc(c.members)}${unit("人")}`, true)}
  ${cell("活動", esc(c.frequency))}
  ${cell("男女比（男：女）", `${male}<span style="font-size:60px;margin:0 6px">:</span>${100 - male}`)}
</div>
${folio(page, total)}`);
}

function photosPage(c, img, page, total) {
  const [a, b, d] = img.gallery;
  const shot = (g, n, x, y, w, h) =>
    `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px"><div class="ph" style="height:${h}px;background-image:url(${g.src})"></div><div class="cap" style="margin-top:14px"><i>${n}</i>${esc(g.caption)}</div></div>`;
  return doc(`${runHead(c)}
${shot(a, 1, 72, 160, 936, 610)}
${d ? shot(b, 2, 72, 860, 452, 300) + shot(d, 3, 556, 860, 452, 300) : shot(b, 2, 72, 860, 936, 300)}
${folio(page, total)}`);
}

function yearPage(c, page, total) {
  const pad = c.events.length > 5 ? 12 : 20;
  const rows = c.events
    .map(
      (e) => `<div style="display:flex;align-items:baseline;border-top:1px solid var(--line);padding:${pad}px 0">
  <div class="min" style="width:170px;flex:none;font-weight:700;font-size:54px;line-height:1.15">${e.month}<span style="font-size:26px;margin-left:4px">月</span></div>
  <div style="font-weight:700;font-size:34px">${esc(e.title)}</div></div>`,
    )
    .join("");
  const voiceTop = 370 + c.events.length * (62 + pad * 2) + 60;
  return doc(`${runHead(c)}${heading("年間スケジュール", "1年の流れ")}
<div class="abs" style="left:72px;top:370px;width:936px;border-top:2px solid var(--ink);border-bottom:2px solid var(--ink)">${rows}</div>
<div class="abs" style="left:72px;top:${voiceTop}px;width:936px">
  <div class="fit min" style="height:136px;font-weight:600;font-size:40px;line-height:1.65;text-wrap:balance">「${esc(c.voice.text)}」</div>
  <div style="margin-top:12px;font-weight:500;font-size:22px;color:var(--grey);letter-spacing:.08em">部員の声　${esc(c.voice.who)}</div>
</div>
${folio(page, total)}`);
}

function joinPage(c, page, total) {
  const rows = [["活動日", c.join.days], ["場所", c.join.place], ["費用", c.join.fee], ["対象", c.join.target]]
    .map(([k, v]) => `<div class="tr"><div class="k">${k}</div><div class="v fit">${esc(v)}</div></div>`)
    .join("");
  return doc(`${runHead(c)}${heading("入部案内", "入りたい人へ")}
<div class="abs tbl" style="left:72px;top:370px;width:936px">${rows}</div>
<div class="abs" style="left:72px;top:850px;width:936px;border-left:6px solid var(--accent);padding-left:30px">
  <div class="lbl">新歓・見学</div>
  <div class="fit min" style="height:130px;margin-top:10px;font-weight:700;font-size:42px;line-height:1.5;text-wrap:balance">${esc(c.join.shinkan)}</div>
</div>
<div class="abs" style="left:72px;top:1060px;width:936px;border-top:1px solid var(--ink);padding-top:24px">
  <div style="font-weight:500;font-size:24px;color:var(--grey);letter-spacing:.08em">見学・質問は Instagram の DM へ</div>
  <div class="fit" style="height:76px;font-weight:900;font-size:54px;margin-top:6px;white-space:nowrap">@${esc(c.instagram)}</div>
</div>
${folio(page, total)}`);
}

function invitePage(c, page, total, icon) {
  const rows = [["掲載料", "無料"], ["制作", "写真と回答をもとにクマップが作成"], ["申込み", "@kumap_info へDM"]]
    .map(([k, v]) => `<div class="tr" style="border-color:rgba(243,238,228,.25)"><div class="k" style="color:var(--lilac)">${k}</div><div class="v fit" style="color:var(--bg);font-size:34px">${v}</div></div>`)
    .join("");
  return doc(`${runHead(c, { light: true })}
<div class="abs icon" style="left:72px;top:190px;width:110px;height:110px;border:4px solid var(--bg);background-image:url(${icon})"></div>
<div class="abs logo" style="left:204px;top:222px;font-size:40px;color:var(--bg)">クマップ</div>
<div class="abs lbl" style="left:72px;top:400px;color:var(--lilac)">掲載する団体を募集しています</div>
<div class="abs min" style="left:72px;top:446px;font-weight:800;font-size:96px;line-height:1.3;color:var(--bg)">あなたの団体も、<br>紹介します。</div>
<div class="abs tbl" style="left:72px;top:800px;width:936px;border-color:var(--bg)">${rows}</div>
${folio(page, total, { light: true })}`, "var(--deep)");
}

/**
 * @param {object} c CircleSchema output
 * @param {string} dir folder holding the photos
 * @returns {string[]} one HTML document per slide
 */
export function buildCircleHtml(c, dir) {
  const icon = dataUrl(ICON_FILE.pathname);
  const img = {
    cover: dataUrl(join(dir, c.photos.cover)),
    gallery: c.photos.gallery.map((g) => ({ src: dataUrl(join(dir, g.file)), caption: g.caption })),
  };
  const total = 6;
  return [
    coverPage(c, img, icon),
    aboutPage(c, 2, total),
    photosPage(c, img, 3, total),
    yearPage(c, 4, total),
    joinPage(c, 5, total),
    invitePage(c, 6, total, icon),
  ];
}

async function main(dirArg) {
  if (!dirArg) throw new Error("団体のフォルダを指定してください: npm run circle -- circles/<団体>");
  const dir = resolve(dirArg);
  const parsed = CircleSchema.safeParse(JSON.parse(readFileSync(join(dir, "circle.json"), "utf8")));
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`circle.json を直してください\n${msg}`);
  }
  const out = join(dir, "out");
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ viewport: { width: SLIDE_WIDTH, height: SLIDE_HEIGHT } });
    for (const [i, html] of buildCircleHtml(parsed.data, dir).entries()) {
      await tab.setContent(html, { waitUntil: "networkidle" });
      await tab.evaluate(() => document.fonts.ready);
      await tab.evaluate(FIT);
      await tab.screenshot({ path: join(out, `${i + 1}.jpg`), type: "jpeg", quality: 92 });
    }
  } finally {
    await browser.close();
  }
  console.log(`6枚 → ${out}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2]).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
