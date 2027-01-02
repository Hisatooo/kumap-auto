import assert from "node:assert/strict";
import { test } from "node:test";
import { PostSchema } from "./schema.js";
import { buildCaption, buildSiteHtml } from "./site.js";
import { LEGACY_PHOTOS, buildSlidesHtml, fillCover, monthCells, photoReuseError } from "./render.js";
import { makeZip } from "./zip.js";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { htmlToText, parseFeed } from "./sources.js";

const samplePost = PostSchema.parse({
  skip: false,
  skip_reason: "",
  source_url: "https://www.kumamoto-u.ac.jp/example",
  source_title: "授業料免除について",
  category: "MONEY",
  cover: { title: "授業料免除\\n申請はお早めに", lead: "後期の締切に注意", photo: "test-photo" },
  slides: [
    { type: "point", subtitle: "TARGET", heading: "対象", body: "学部生 <全員>", check: "確認しよう" },
    { type: "info", heading: "基本情報", rows: [{ label: "対象", value: "学部生" }, { label: "申込", value: "HPから" }], deadline: null },
  ],
  caption: "授業料免除の申請が始まりました。\n保存して見返してね",
  hashtags: ["熊本大学", "#熊大生"],
});

test("parseFeed reads title, link and JST date from the Plone RSS", () => {
  const xml = `<item rdf:about="x"><title>【重要】授業料 &amp; 免除</title><link>https://www.kumamoto-u.ac.jp/a</link><dc:date>2026/10/27 12:49:00 GMT+9</dc:date></item>`;
  const [item] = parseFeed(xml);
  assert.equal(item.title, "【重要】授業料 & 免除");
  assert.equal(item.url, "https://www.kumamoto-u.ac.jp/a");
  assert.equal(item.published.toISOString(), "2026-10-27T03:49:00.000Z");
});

test("htmlToText keeps only the main content", () => {
  const html = `<nav>menu</nav><main><h1>題</h1><p>本文&nbsp;です</p><script>x()</script></main><footer>f</footer>`;
  assert.equal(htmlToText(html), "題\n本文 です");
});

test("site page lists posts with image paths, escaped caption and a copy button", () => {
  const html = buildSiteHtml([{ id: "20261101-0700", post: samplePost, images: ["posts/20261101-0700/1.jpg", "posts/20261101-0700/2.jpg"] }]);
  assert.match(html, /<title>クマップ 投稿ストック<\/title>/);
  assert.match(html, /src="posts\/20261101-0700\/2\.jpg"/);
  assert.match(html, /2026\.11\.01/);
  assert.match(html, /授業料免除 申請はお早めに/);
  assert.ok(html.includes(buildCaption(samplePost).replace(/</g, "&lt;")));
  assert.match(html, /class="copy"/);
});

test("site page shows an empty state with no posts", () => {
  assert.match(buildSiteHtml([]), /まだ投稿案はありません/);
});

test("hashtags always get a single #", () => {
  assert.match(buildCaption(samplePost), /#熊本大学 #熊大生$/);
});

test("pages: cover + one per slide + closing page, with escaped text and page numbers", () => {
  const coverHtml = "<h1>授業料免除</h1><b>{{VOL}}</b>";
  const pages = buildSlidesHtml(samplePost, { coverHtml, date: "2026.11.01", vol: 7 });
  assert.equal(pages.length, 4);
  assert.match(pages[0], /<h1>授業料免除<\/h1><b>VOL\.07<\/b>/);
  assert.match(pages[1], /学部生 &lt;全員&gt;/);
  assert.match(pages[2], /INFORMATION/);
  assert.doesNotMatch(pages[2], /DEADLINE/); // deadline: null hides the bar
  assert.match(pages[3], /熊本大学公式HP「授業料免除について」/);
  pages.slice(1).forEach((p, i) => assert.match(p, new RegExp(`${i + 2} / 4`))); 
});

test("sample post fixture still matches the schema", async () => {
  const { readFile } = await import("node:fs/promises");
  PostSchema.parse(JSON.parse(await readFile(new URL("../test/sample-post.json", import.meta.url), "utf8")));
});

test("the cover is the post's own HTML with VOL/DATE/PAGE/asset tokens filled", () => {
  const html = '<h1>年末年始</h1><p>{{VOL}} {{DATE}} {{PAGE}}</p><img src="{{asset:icon.png}}">';
  const page = fillCover(html, { vol: 8, date: "2026.12.01", page: 1, total: 6 });
  assert.match(page, /VOL\.08 2026\.12\.01 1 \/ 6/);
  assert.match(page, /src="data:image\/png;base64,/);
  assert.throws(() => fillCover("{{asset:nope.png}}", { vol: 1, date: "", page: 1, total: 2 }), /assets\/nope\.png がありません/);
});

test("{{PHOTO}} puts the post's photo in the cover itself, so the faint watermark is left off", () => {
  const post = { ...samplePost, cover: { ...samplePost.cover, photo: "castle" } };
  const opts = { date: "", vol: 1 };
  const hero = buildSlidesHtml(post, { ...opts, coverHtml: '<div style="background:url({{PHOTO}})"></div>' })[0];
  assert.match(hero, /url\(data:image\/jpeg;base64,/);
  assert.doesNotMatch(hero, /mix-blend-mode/);
  const plain = buildSlidesHtml(post, { ...opts, coverHtml: "<h1>x</h1>" })[0];
  assert.match(plain, /mix-blend-mode/);
});

test("photoReuseError refuses a photo an earlier post or the legacy rotation used", () => {
  assert.equal(photoReuseError("lib-study", ["tram-night"]), null);
  assert.match(photoReuseError("tram-night", ["tram-night"]), /前の投稿で使いました/);
  assert.match(photoReuseError(LEGACY_PHOTOS[0], []), /前の投稿で使いました/);
});

test("makeZip writes a zip that unzip accepts, with every file intact", async () => {
  const files = [
    { name: "kumap-1.jpg", data: new Uint8Array([1, 2, 3, 255]) },
    { name: "kumap-2.jpg", data: new TextEncoder().encode("second slide") },
  ];
  const path = join(mkdtempSync(join(tmpdir(), "kumap-zip-")), "t.zip");
  writeFileSync(path, Buffer.from(await makeZip(files).arrayBuffer()));
  assert.match(execFileSync("unzip", ["-t", path], { encoding: "utf8" }), /No errors detected/);
  assert.equal(execFileSync("unzip", ["-p", path, "kumap-2.jpg"], { encoding: "utf8" }), "second slide");
});


test("schema accepts the TRIVIA and FOOD categories for non-news posts", () => {
  for (const category of ["TRIVIA", "FOOD"]) {
    assert.equal(PostSchema.parse({ ...samplePost, category }).category, category);
  }
});

test("CircleSchema refuses a circle without photo consent", async () => {
  const { CircleSchema } = await import("./circle.js");
  const sample = JSON.parse(readFileSync(new URL("../circles/_sample/circle.json", import.meta.url), "utf8"));
  assert.equal(CircleSchema.safeParse(sample).success, true);
  assert.equal(CircleSchema.safeParse({ ...sample, consent: false }).success, false);
});

test("spot pages introduce one place each, with only the checked details and the photo credit", () => {
  const spot = { type: "spot", name: "定食 <くまだい>", genre: "定食", area: "黒髪", pick: "ご飯おかわり無料", details: [{ label: "価格", value: "700円〜" }], photo: null, photo_credit: null };
  const post = PostSchema.parse({ ...samplePost, category: "FOOD", slides: [spot, { ...spot, name: "カフェ" }] });
  const pages = buildSlidesHtml(post, { coverHtml: "<h1>x</h1>", date: "", vol: 1 });
  assert.match(pages[1], /PICK UP/);
  assert.match(pages[1], /定食 &lt;くまだい&gt;/);
  assert.match(pages[1], />01</);
  assert.match(pages[2], />02</);
  assert.match(pages[1], /700円〜/);
  assert.doesNotMatch(pages[1], /<img class="abs spot-photo"/);
  const withPhoto = { ...post, slides: [{ ...spot, photo: "castle", photo_credit: "Wikimedia Commons（CC BY-SA 4.0）" }] };
  assert.match(buildSlidesHtml(withPhoto, { coverHtml: "", date: "", vol: 1 })[1], /写真：Wikimedia Commons/);
  const noCredit = { ...post, slides: [{ ...spot, photo: "castle" }] };
  assert.throws(() => buildSlidesHtml(noCredit, { coverHtml: "", date: "", vol: 1 }), /photo_credit/);
});

test("moment pages (special edition) give each event its own photo and credit, with an optional note", () => {
  const item = (title, photo) => ({ date: "7/28", title, text: "一部の施設に被害", photo, photo_credit: `${photo} / Wikimedia Commons（CC BY 4.0）` });
  const moment = { type: "moment", label: "SUMMER", period: "7月〜8月", items: [item("地震 <速報>", "castle")], note: null };
  const post = PostSchema.parse({ ...samplePost, slides: [moment, { ...moment, items: [item("A", "castle"), item("B", "tram")], note: "よいお年を" }] });
  const pages = buildSlidesHtml(post, { coverHtml: "", date: "", vol: 1 });
  assert.match(pages[1], /SUMMER/);
  assert.match(pages[1], /地震 &lt;速報&gt;/);
  assert.match(pages[1], /写真：castle/);
  assert.doesNotMatch(pages[1], /よいお年を/);
  assert.match(pages[2], /写真：castle/);
  assert.match(pages[2], /写真：tram/);
  assert.equal(pages[2].match(/data:image\/jpeg/g).length, 2);
  assert.match(pages[2], /よいお年を/);
  assert.throws(() => PostSchema.parse({ ...samplePost, slides: [{ ...moment, items: [{ ...item("A", "castle"), photo_credit: null }] }] }));
});

test("monthCells pads to the right weekday (Sunday first)", () => {
  assert.equal(monthCells(2027, 1).indexOf(1), 5); // 2027-01-01 is a Friday
  assert.equal(monthCells(2027, 8).indexOf(1), 0); // 2027-08-01 is a Sunday
  assert.equal(monthCells(2027, 2).at(-1), 28);
  assert.equal(monthCells(2028, 2).at(-1), 29);
});
