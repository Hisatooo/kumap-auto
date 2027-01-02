import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { SLIDE_HEIGHT, SLIDE_WIDTH } from "./config.js";

// Illustrations are cut straight from the design templates (assets/*.png).
const ASSET_DIR = new URL("../assets/", import.meta.url);
const asset = (name) => {
  const file = new URL(name, ASSET_DIR);
  const mime = name.endsWith(".jpg") ? "image/jpeg" : "image/png";
  return existsSync(file) ? `data:${mime};base64,${readFileSync(file).toString("base64")}` : null;
};
const ASSETS = {
  skyline: asset("skyline.png"),
  leaf: asset("leaf.png"),
  leavesDarkTl: asset("leaves-dark-tl.png"),
  leavesDarkR: asset("leaves-dark-r.png"),
  icon: asset("icon.png"), // optional: the account icon; a plain circle is drawn without it
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const lines = (s) => String(s ?? "").split(/\\n|\n/).map(esc);

const STYLE = `
:root { --bg:#f3eee4; --green:#1d3a2c; --red:#c3282e; --peach:#ebb9a2; --sand:#e4ddcf; --ink:#1b1b1b; --gold:#f0d78c; }
* { box-sizing:border-box; margin:0; padding:0; }
body { width:${SLIDE_WIDTH}px; height:${SLIDE_HEIGHT}px; font-family:"Noto Sans JP",sans-serif; background:var(--bg); color:var(--ink); position:relative; overflow:hidden; }
.abs { position:absolute; }
.icon { border-radius:50%; border:2px solid var(--ink); background:var(--sand) center/cover no-repeat; }
.logo { font-weight:900; color:var(--ink); text-shadow:3px 3px 0 var(--red); letter-spacing:.02em; }
.label { font-family:Arial,sans-serif; font-weight:700; font-size:22px; letter-spacing:.02em; }
.footer { left:0; right:0; bottom:0; height:80px; background:var(--green); color:var(--bg); display:flex; align-items:center; justify-content:space-between; padding:0 72px; font-family:Arial,sans-serif; font-weight:700; font-size:26px; }
.footer .page { font-size:22px; }
.title { color:var(--green); font-weight:900; line-height:1.2; }
.fit { overflow:hidden; }
/* cover */
.chip { display:inline-block; height:52px; line-height:48px; padding:0 22px; border:2px solid var(--ink); font-weight:900; font-size:24px; margin-right:12px; }
.chip.red { background:var(--red); border-color:var(--red); color:#fff; }
.hl { background:linear-gradient(transparent 62%, var(--peach) 62%, var(--peach) 92%, transparent 92%); padding-right:.4em; }
/* point */
.num { color:var(--red); font-family:Arial,sans-serif; font-weight:900; font-size:190px; line-height:1; letter-spacing:-.04em; }
.box { border:3px solid var(--ink); background:var(--sand); }
.check { border-top:2px solid var(--ink); border-bottom:2px solid var(--ink); display:flex; align-items:center; gap:22px; padding:16px 0; }
.check b { background:var(--red); color:#fff; font-family:Arial,sans-serif; font-size:24px; padding:8px 22px; flex:none; }
/* steps */
.step { display:flex; gap:32px; align-items:flex-start; }
.dot { width:96px; height:96px; flex:none; border-radius:50%; background:var(--red); color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; font-family:Arial,sans-serif; font-weight:700; }
.dot small { font-size:15px; } .dot span { font-size:38px; line-height:1; }
.step:last-child .dot { background:var(--green); }
.rail { left:119px; width:3px; background:var(--ink); }
.darkbar { background:var(--ink); color:#fff; display:flex; align-items:center; padding:0 32px; gap:24px; font-weight:900; font-size:28px; }
.darkbar i { font-style:normal; font-family:Arial,sans-serif; font-size:26px; padding-right:24px; border-right:2px solid #fff; }
/* info */
.row { display:flex; border-bottom:2px solid var(--ink); align-items:center; min-height:112px; padding:16px 0; }
.row .k { width:220px; padding-left:30px; color:var(--red); font-weight:900; font-size:28px; flex:none; }
.row .v { font-weight:900; font-size:34px; line-height:1.4; }
/* ranking */
.rank { display:flex; align-items:center; gap:0; border:3px solid var(--ink); padding:20px 30px; margin-bottom:20px; }
.rank .n { width:126px; flex:none; font-family:Arial,sans-serif; font-weight:700; font-size:80px; color:var(--red); line-height:1; }
.rank.top { background:var(--green); border-color:var(--green); color:var(--bg); padding:30px; } .rank.top .n { color:var(--gold); font-size:96px; }
.rank.minor { border:none; border-bottom:2px solid var(--ink); margin:0; padding:22px 30px; } .rank.minor .n { color:var(--ink); font-size:52px; }
.rank .name { font-weight:900; font-size:36px; } .rank .c { font-size:24px; margin-top:6px; }
/* spot */
.spot-row { display:flex; border-bottom:2px solid var(--ink); align-items:center; height:64px; }
.spot-row .k { width:150px; padding-left:24px; color:var(--red); font-weight:900; font-size:24px; flex:none; }
.spot-row .v { font-weight:700; font-size:28px; white-space:nowrap; overflow:hidden; }
/* moment (special edition) */
.mo-item { display:flex; gap:36px; align-items:flex-start; }
.mo-item { flex-direction:column; gap:8px; }
.mo-item .d { color:var(--red); font-family:Arial,sans-serif; font-weight:900; line-height:1; letter-spacing:-.02em; white-space:nowrap; }
.mo-item .t { font-weight:900; line-height:1.2; color:var(--green); white-space:nowrap; }
.mo-item .x { font-weight:700; line-height:1.5; }
/* last page */
body.dark { background:var(--green); color:var(--bg); }
.cta { width:296px; height:150px; border:2px solid var(--bg); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; font-weight:900; font-size:28px; }
.cta.red { background:var(--red); border-color:var(--red); }
`;

// Shrinks every .fit element's font until its content fits its box.
const FIT_SCRIPT = `for (const el of document.querySelectorAll(".fit")) {
  let size = parseFloat(getComputedStyle(el).fontSize);
  while ((el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) && size > 16) { size -= 2; el.style.fontSize = size + "px"; }
}`;

function doc(body, { dark = false } = {}) {
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=block" rel="stylesheet">
<style>${STYLE}</style></head><body class="${dark ? "dark" : ""}">${body}</body></html>`;
}

// The logo has its own purple ring, so the template's thin black ring is hidden unless asked to keep it.
const iconStyle = ({ keepBorder = false } = {}) =>
  ASSETS.icon ? `background-image:url(${ASSETS.icon});${keepBorder ? "" : "border-color:transparent;"}` : "";
const footer = (page, total) => `<div class="abs footer"><span>@kumap_info</span><span class="page">${page} / ${total}</span></div>`;
const header = (label) => `
<div class="abs icon" style="left:72px;top:44px;width:64px;height:64px;${iconStyle()}"></div>
<div class="abs logo" style="left:154px;top:50px;font-size:34px">クマップ</div>
<div class="abs label" style="right:72px;top:60px">${label}</div>`;

// Inner pages lay text in fixed boxes; .fit shrinks it to fit.
const text = (x, y, w, h, style, html) => `<div class="abs fit" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}">${html}</div>`;

// Every post gets its own photo (post.cover.photo → assets/photos/<photo>.jpg); build.js refuses repeats.
// These four were used on covers before posts recorded cover.photo, so they count as used.
export const LEGACY_PHOTOS = ["goko", "library", "castle", "tram"];

/**
 * @param {string} photo cover.photo of the new post
 * @param {string[]} usedPhotos cover.photo of every earlier post
 * @returns {string | null} error message, or null when the photo is new
 */
export function photoReuseError(photo, usedPhotos) {
  return [...LEGACY_PHOTOS, ...usedPhotos].includes(photo)
    ? `cover.photo "${photo}" は前の投稿で使いました。今回用の新しい写真を assets/photos/ に置いて指定してください`
    : null;
}

// Monochrome photo laid over the whole cover: multiply tints the light paper, screen lifts the dark green.
function photoWatermark(key) {
  const src = key ? asset(`photos/${key}.jpg`) : null;
  if (!src) return "";
  const img = (blend, opacity) =>
    `<img class="abs" style="left:0;top:0;width:1080px;height:1350px;object-fit:cover;filter:grayscale(1) contrast(1.25) brightness(1.05);mix-blend-mode:${blend};opacity:${opacity}" src="${src}">`;
  return img("multiply", 0.2) + img("screen", 0.14);
}

const ASSET_TOKEN = /\{\{asset:([\w-]+(?:\/[\w-]+)*\.(?:png|jpg))\}\}/g;

/**
 * Fills the post's own cover (work/cover.html: a <body> fragment drawn at 1080×1350, written fresh for every post).
 * Tokens: {{VOL}} → "VOL.08", {{DATE}} → "2026.11.29", {{PAGE}} → "1 / 6", {{asset:<file>}} → data URL of assets/<file>.
 * @param {string} html
 * @param {{vol: number, date: string, page: number, total: number}} opts
 * @returns {string}
 */
export function fillCover(html, { vol, date, page, total }) {
  return html
    .replaceAll("{{VOL}}", `VOL.${String(vol).padStart(2, "0")}`)
    .replaceAll("{{DATE}}", date)
    .replaceAll("{{PAGE}}", `${page} / ${total}`)
    .replace(ASSET_TOKEN, (_, name) => {
      const url = asset(name);
      if (!url) throw new Error(`表紙の {{asset:${name}}}：assets/${name} がありません`);
      return url;
    });
}

// {{PHOTO}} lets the cover use its photo as the hero image; then the faint watermark is skipped.
function coverPage(post, coverHtml, opts) {
  const key = post.cover.photo;
  if (!coverHtml.includes("{{PHOTO}}")) return doc(fillCover(coverHtml, opts) + photoWatermark(key));
  const src = asset(`photos/${key}.jpg`);
  if (!src) throw new Error(`表紙の {{PHOTO}}：assets/photos/${key}.jpg がありません`);
  return doc(fillCover(coverHtml.replaceAll("{{PHOTO}}", src), opts));
}

function pointPage(s, { page, total, index }) {
  return doc(`${header(`<span style="color:var(--red)">●</span> POINT`)}
<div class="abs num" style="left:64px;top:150px">${String(index).padStart(2, "0")}</div>
<div class="abs label" style="left:330px;top:196px">${esc(s.subtitle)}</div>
<div class="abs title fit" style="left:330px;width:678px;top:230px;height:100px;font-size:80px">${esc(s.heading)}</div>
${ASSETS.leaf ? `<img class="abs" style="left:878px;top:308px;width:120px" src="${ASSETS.leaf}">` : ""}
<div class="abs box fit" style="left:72px;width:936px;top:370px;height:560px;padding:56px 60px;font-size:44px;font-weight:700;line-height:1.75;color:var(--green)">${esc(s.body)}</div>
<div class="abs check" style="left:72px;width:936px;top:980px"><b>CHECK</b><span class="fit" style="font-weight:900;font-size:30px;white-space:nowrap">${esc(s.check)}</span></div>
${ASSETS.skyline ? `<img class="abs" style="left:0;bottom:80px;width:1080px" src="${ASSETS.skyline}">` : ""}
${footer(page, total)}`);
}

function stepsPage(s, { page, total }) {
  const gap = s.steps.length === 4 ? 190 : 230;
  const steps = s.steps
    .map(
      (st, i) => `<div class="abs step" style="left:72px;right:72px;top:${270 + i * gap}px">
<div class="dot"><small>STEP</small><span>${i + 1}</span></div>
<div style="padding-top:8px;min-width:0"><div class="fit" style="font-weight:900;font-size:40px;white-space:nowrap">${esc(st.title)}</div><div style="font-size:26px;margin-top:6px;line-height:1.45">${esc(st.desc)}</div></div></div>`,
    )
    .join("");
  return doc(`${header("HOW TO")}
<div class="abs title fit" style="left:72px;width:936px;top:136px;height:100px;font-size:76px;white-space:nowrap">${esc(s.heading)}</div>
<div class="abs rail" style="top:318px;height:${(s.steps.length - 1) * gap}px"></div>
${steps}
<div class="abs darkbar" style="left:72px;width:936px;top:1050px;height:96px"><i>TIPS</i><span class="fit" style="white-space:nowrap">${esc(s.tips)}</span></div>
${footer(page, total)}`);
}

function infoPage(s, { page, total }) {
  const rows = s.rows.map((r) => `<div class="row"><div class="k">${esc(r.label)}</div><div class="v">${esc(r.value)}</div></div>`).join("");
  return doc(`${header("INFORMATION")}
<div class="abs title fit" style="left:72px;width:936px;top:136px;height:200px;font-size:76px">${esc(s.heading)}</div>
<div class="abs" style="left:72px;width:936px;top:350px;border-top:3px solid var(--ink)">${rows}</div>
${s.deadline ? `<div class="abs darkbar" style="left:72px;width:936px;top:${350 + s.rows.length * 112 + 50}px;height:100px;justify-content:space-between"><span style="font-family:Arial,sans-serif;font-size:30px">DEADLINE</span><span class="fit" style="font-size:38px;white-space:nowrap">${esc(s.deadline)}</span></div>` : ""}
${footer(page, total)}`);
}

function rankingPage(s, { page, total }) {
  const items = s.items
    .map((it, i) => {
      const cls = i === 0 ? "top" : i < 3 ? "" : "minor";
      const comment = i < 3 ? `<div class="c">${esc(it.comment)}</div>` : "";
      return `<div class="rank ${cls}"><div class="n">${i + 1}</div><div><div class="name">${esc(it.name)}</div>${comment}</div></div>`;
    })
    .join("");
  return doc(`${header("RANKING")}
<div class="abs title fit" style="left:72px;width:936px;top:136px;height:200px;font-size:76px">${esc(s.heading)}</div>
<div class="abs" style="left:72px;width:936px;top:350px">${items}</div>
<div class="abs" style="left:72px;width:936px;top:1050px;font-size:22px;color:var(--green)">${esc(s.note)}</div>
${footer(page, total)}`);
}

// One place per page. Without a photo the "pick" box takes the photo's space.
function spotPage(s, { page, total, index }) {
  if (s.photo && !s.photo_credit) throw new Error(`spot「${s.name}」: photo を使うときは photo_credit（出典・ライセンス）が必要です`);
  const src = s.photo ? asset(`photos/${s.photo}.jpg`) : null;
  if (s.photo && !src) throw new Error(`spot「${s.name}」: assets/photos/${s.photo}.jpg がありません`);
  const pickTop = src ? 740 : 330;
  const pickH = src ? 170 : 420;
  const rowsTop = pickTop + pickH + 30;
  const rows = s.details.map((d) => `<div class="spot-row"><div class="k">${esc(d.label)}</div><div class="v">${esc(d.value)}</div></div>`).join("");
  const photo = src
    ? `<img class="abs spot-photo" style="left:72px;top:320px;width:936px;height:390px;object-fit:cover;border:3px solid var(--ink)" src="${src}">
<div class="abs" style="right:80px;top:676px;background:rgba(27,27,27,.7);color:#fff;font-size:16px;padding:4px 10px">写真：${esc(s.photo_credit)}</div>`
    : "";
  return doc(`${header(`<span style="color:var(--red)">●</span> PICK UP`)}
<div class="abs num" style="left:64px;top:140px;font-size:150px">${String(index).padStart(2, "0")}</div>
<div class="abs" style="left:270px;top:160px;display:flex;gap:12px"><span class="chip red" style="height:44px;line-height:40px;font-size:22px">${esc(s.area)}</span><span class="chip" style="height:44px;line-height:40px;font-size:22px">${esc(s.genre)}</span></div>
<div class="abs title fit" style="left:270px;width:738px;top:216px;height:96px;font-size:72px;white-space:nowrap">${esc(s.name)}</div>
${photo}
<div class="abs box fit" style="left:72px;width:936px;top:${pickTop}px;height:${pickH}px;padding:${src ? "28px 40px" : "56px 60px"};font-size:${src ? 36 : 48}px;font-weight:900;line-height:1.6;color:var(--green)">${esc(s.pick)}</div>
<div class="abs" style="left:72px;width:936px;top:${rowsTop}px;border-top:3px solid var(--ink)">${rows}</div>
${!src && ASSETS.skyline ? `<img class="abs" style="left:0;bottom:80px;width:1080px" src="${ASSETS.skyline}">` : ""}
${footer(page, total)}`);
}

// Special edition: each event's own photo fills the top (two events split it left/right),
// the period sits on it in a flat box, the events run below.
function momentPage(s, { page, total }) {
  const w = 1080 / s.items.length;
  const photos = s.items
    .map((it, i) => {
      const src = asset(`photos/${it.photo}.jpg`);
      if (!src) throw new Error(`moment「${it.title}」: assets/photos/${it.photo}.jpg がありません`);
      const tag = s.items.length > 1 ? `<div class="abs" style="left:${i * w + 24}px;top:140px;background:var(--red);color:#fff;font:900 34px Arial,sans-serif;padding:8px 18px">${esc(it.date)}</div>` : "";
      return `<img class="abs" style="left:${i * w}px;top:0;width:${w}px;height:820px;object-fit:cover" src="${src}">${tag}
<div class="abs" style="right:${(s.items.length - 1 - i) * w + 16}px;top:776px;max-width:${w - 32}px;background:rgba(27,27,27,.7);color:#fff;font-size:15px;line-height:1.35;padding:4px 10px;text-align:right">写真：${esc(it.photo_credit)}</div>`;
    })
    .join("");
  const divider = s.items.length > 1 ? `<div class="abs" style="left:${w - 4}px;top:0;width:8px;height:820px;background:var(--bg)"></div>` : "";
  const gap = (1250 - 850) / s.items.length;
  // ponytail: two sizes only — one event gets the whole lower half, two share it.
  const [d, t, x] = s.items.length === 1 ? [64, 84, 40] : [40, 52, 30];
  const items = s.items
    .map(
      (it, i) => `<div class="abs mo-item fit" style="left:72px;right:72px;top:${860 + i * gap}px;height:${gap - 16}px">
<div class="d" style="font-size:${d}px">${esc(it.date)}</div>
<div class="t" style="font-size:${t}px">${esc(it.title)}</div><div class="x" style="font-size:${x}px">${esc(it.text)}</div></div>`,
    )
    .join("");
  return doc(`${photos}${divider}
<div class="abs" style="left:48px;top:44px;background:var(--bg);padding:12px 20px 12px 12px;display:flex;align-items:center;gap:12px">
<div class="icon" style="width:56px;height:56px;${iconStyle()}"></div><div class="logo" style="font-size:32px">クマップ</div></div>
<div class="abs label" style="right:48px;top:58px;background:var(--gold);color:var(--ink);padding:10px 18px">SPECIAL 2026</div>
${s.note ? `<div class="abs" style="left:72px;top:500px;background:var(--red);color:#fff;font-weight:900;font-size:34px;padding:12px 26px;white-space:nowrap">${esc(s.note)}</div>` : ""}
<div class="abs" style="left:0;top:590px;background:var(--green);padding:20px 44px 24px 72px">
<div class="label" style="color:var(--gold);font-size:28px">${esc(s.label)}</div>
<div style="color:var(--bg);font-weight:900;font-size:96px;line-height:1.05;white-space:nowrap">${esc(s.period)}</div></div>
${items}
${footer(page, total)}`);
}

function lastPage(post, { page, total }) {
  const svg = (d) => `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">${d}</svg>`;
  return doc(
    `${ASSETS.leavesDarkTl ? `<img class="abs" style="left:10px;top:20px" src="${ASSETS.leavesDarkTl}">` : ""}
${ASSETS.leavesDarkR ? `<img class="abs" style="left:945px;top:405px" src="${ASSETS.leavesDarkR}">` : ""}
<div class="abs icon" style="left:370px;top:80px;width:340px;height:340px;border:10px solid var(--bg);${iconStyle({ keepBorder: true })}"></div>
<div class="abs logo" style="left:0;right:0;top:456px;text-align:center;font-size:42px;color:var(--bg)">熊大生の毎日に、使える情報を。</div>
<div class="abs" style="left:0;right:0;top:524px;text-align:center;font-size:76px;font-weight:900">保存して、あとで見返そう。</div>
<div class="abs" style="left:72px;top:680px;display:flex;gap:24px">
<div class="cta">${svg('<path d="M6 3h12v18l-6-5-6 5z"/>')}保存</div>
<div class="cta">${svg('<path d="M21 3 3 10l7 3 3 7z"/><path d="m10 13 4-4"/>')}友だちにシェア</div>
<div class="cta red">${svg('<circle cx="12" cy="7" r="4" fill="currentColor"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6z" fill="currentColor"/>')}フォロー</div></div>
<div class="abs" style="left:72px;width:936px;top:880px;height:84px;background:var(--bg);color:var(--ink);display:flex;align-items:center;padding:0 28px;gap:24px">
<span style="color:var(--red);font:700 26px Arial,sans-serif;padding-right:24px;border-right:2px solid var(--ink)">SOURCE</span>
<span class="fit" style="font-weight:700;font-size:26px;white-space:nowrap">${esc(post.source_name)}「${esc(post.source_title)}」</span></div>
<div class="abs" style="left:0;right:0;top:1254px;border-top:2px solid #2f5a43"></div>
<div class="abs" style="left:72px;bottom:32px;font:700 32px Arial,sans-serif">@kumap_info</div>
<div class="abs" style="right:90px;bottom:38px;font:700 22px Arial,sans-serif">${page} / ${total}</div>`,
    { dark: true },
  );
}

const SCHEDULE_THEMES = {
  paper: { bg: "var(--bg)", fg: "var(--ink)", date: "var(--red)", line: "var(--ink)", band: "var(--red)" },
  green: { bg: "var(--green)", fg: "var(--bg)", date: "var(--gold)", line: "#4a6a59", band: "var(--green)" },
  red: { bg: "var(--red)", fg: "var(--bg)", date: "var(--gold)", line: "#dd7a7e", band: "var(--red)" },
};
const SCHEDULE_TOP = 520;
const SCHEDULE_BOTTOM = 1254;

function schedulePage(s, { page, total }) {
  const src = asset(`photos/${s.photo}.jpg`);
  if (!src) throw new Error(`schedule「${s.period}」: assets/photos/${s.photo}.jpg がありません`);
  const t = SCHEDULE_THEMES[s.theme];
  const h = Math.floor((SCHEDULE_BOTTOM - SCHEDULE_TOP) / s.rows.length); // rows always fill the page
  const rows = s.rows
    .map(
      (r, i) => `<div class="abs" style="left:56px;right:56px;top:${SCHEDULE_TOP + i * h}px;height:${h}px;display:flex;align-items:center;${i ? `border-top:2px solid ${t.line}` : ""}">
<div style="width:262px;flex:none;color:${t.date};font-weight:900;font-size:80px;line-height:1;letter-spacing:-.04em;white-space:nowrap">${esc(r.date)}</div>
<div><div style="font-weight:900;font-size:44px;line-height:1.25;white-space:nowrap">${esc(r.title)}</div><div style="font-weight:700;font-size:28px;line-height:1.4;margin-top:4px;opacity:.85">${esc(r.note)}</div></div></div>`,
    )
    .join("");
  return doc(`<div class="abs" style="inset:0;background:${t.bg}"></div>
<div class="abs" style="left:0;top:0;width:1080px;height:500px;background:url(${src}) ${s.photo_position}/cover"></div>
<div class="abs" style="left:48px;top:44px;background:var(--bg);padding:12px 20px 12px 12px;display:flex;align-items:center;gap:12px">
<div class="icon" style="width:56px;height:56px;${iconStyle()}"></div><div class="logo" style="font-size:32px">クマップ</div></div>
<div class="abs" style="right:0;top:0;background:rgba(27,27,27,.7);color:#fff;font-size:15px;padding:4px 10px">写真：${esc(s.photo_credit)}</div>
<div class="abs" style="left:0;top:356px;height:146px;background:${t.band};color:#fff;padding:0 44px 0 56px;display:flex;align-items:center;font-weight:900;font-size:104px;letter-spacing:-.03em;white-space:nowrap">${esc(s.period)}</div>
<div class="abs" style="right:0;top:430px;height:72px;background:var(--gold);color:var(--ink);padding:0 32px;display:flex;align-items:center;font-weight:900;font-size:30px;white-space:nowrap">${esc(s.status)}</div>
<div style="color:${t.fg}">${rows}</div>
<div class="abs" style="left:0;right:0;bottom:80px;border-top:2px solid ${t.line}"></div>
${footer(page, total)}`);
}

/** Weeks of one month, Sunday first; 0 = empty cell. */
export function monthCells(year, month) {
  const lead = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return [...Array(lead).fill(0), ...Array.from({ length: days }, (_, i) => i + 1)];
}

function calendarPage(s, { page, total }) {
  const cell = (month, day, i) => {
    if (!day) return "<i></i>";
    const key = `${month}/${day}`;
    const style = s.events.includes(key)
      ? "background:var(--green);color:#fff"
      : s.holidays.includes(key)
        ? "background:var(--red);color:#fff"
        : i % 7 === 0
          ? "color:var(--red)"
          : "";
    return `<i style="${style}">${day}</i>`;
  };
  const months = Array.from({ length: 12 }, (_, m) => m + 1)
    .map(
      (m) => `<div><div style="font-weight:900;font-size:32px;line-height:38px;color:var(--green)">${m}<span style="font-size:20px">月</span></div>
<div class="days">${monthCells(s.year, m).map((d, i) => cell(m, d, i)).join("")}</div></div>`,
    )
    .join("");
  const key = (color, label) => `<span style="display:flex;align-items:center;gap:10px"><b style="width:28px;height:28px;background:${color}"></b>${label}</span>`;
  return doc(`<style>
.days { display:grid; grid-template-columns:repeat(7,1fr); }
.days i { font:700 22px/31px Arial,sans-serif; text-align:center; height:31px; }
</style>
<div class="abs" style="left:0;top:0;width:1080px;height:170px;background:var(--red)"></div>
<div class="abs" style="left:48px;top:16px;color:var(--gold);font:900 132px/138px Arial,sans-serif;letter-spacing:-.05em">${s.year}</div>
<div class="abs" style="left:390px;top:34px;color:#fff;font-weight:900;font-size:46px;line-height:1.2;white-space:nowrap">${esc(s.heading)}</div>
<div class="abs" style="left:390px;top:104px;color:#fff;font-weight:700;font-size:24px;display:flex;gap:32px">
<span style="display:flex;align-items:center;gap:10px"><b style="width:28px;height:28px;background:var(--red);border:3px solid #fff"></b>祝日</span>${key("var(--green)", "熊大の予定（発表済み）")}</div>
<div class="abs" style="left:48px;top:186px;width:984px;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:232px;column-gap:40px">${months}</div>
<div class="abs" style="left:0;right:0;top:1128px;height:142px;background:var(--gold);color:var(--ink);padding:0 48px;display:flex;align-items:center;font-weight:900;font-size:30px;line-height:1.5">${esc(s.note)}</div>
${footer(page, total)}`);
}

const SLIDE_RENDERERS = { point: pointPage, steps: stepsPage, info: infoPage, ranking: rankingPage, spot: spotPage, moment: momentPage, schedule: schedulePage, calendar: calendarPage };

/**
 * @param {object} post validated PostSchema output
 * @param {{coverHtml: string, date: string, vol?: number}} opts this post's own cover, date ("2026.11.01") and issue number
 * @returns {string[]} one HTML document per page
 */
export function buildSlidesHtml(post, { coverHtml, date, vol = 1 }) {
  const total = post.slides.length + 2;
  const counts = {}; // point and spot pages are numbered 01, 02… within their own type
  const middle = post.slides.map((s, i) => {
    counts[s.type] = (counts[s.type] ?? 0) + 1;
    return SLIDE_RENDERERS[s.type](s, { page: i + 2, total, index: counts[s.type] });
  });
  return [coverPage(post, coverHtml, { page: 1, total, date, vol }), ...middle, lastPage(post, { page: total, total })];
}

/**
 * Renders each page to a JPEG (Instagram accepts JPEG only).
 * @returns {Promise<string[]>} written file paths
 */
export async function renderSlides(post, outDir, { coverHtml, date, vol = 1 }) {
  const browser = await chromium.launch();
  try {
    const tab = await browser.newPage({ viewport: { width: SLIDE_WIDTH, height: SLIDE_HEIGHT } });
    const files = [];
    for (const [i, html] of buildSlidesHtml(post, { coverHtml, date, vol }).entries()) {
      await tab.setContent(html, { waitUntil: "networkidle" });
      await tab.evaluate(() => document.fonts.ready);
      await tab.evaluate(FIT_SCRIPT);
      const file = `${outDir}/${i + 1}.jpg`;
      await tab.screenshot({ path: file, type: "jpeg", quality: 92 });
      files.push(file);
    }
    return files;
  } finally {
    await browser.close();
  }
}
