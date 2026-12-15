// Step 2: work/post.json (written by Claude) → slides + caption in posts/<id>/ → Artifact page site/index.html.
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { POSTS_DIR, SEEN_FILE } from "./config.js";
import { photoReuseError, renderSlides } from "./render.js";
import { PostSchema } from "./schema.js";
import { buildCaption, writeSite } from "./site.js";

const POST_FILE = "work/post.json";
const COVER_FILE = "work/cover.html";
const CANDIDATES_FILE = "work/candidates.json";

function jstStamp(now = new Date()) {
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString();
  return `${jst.slice(0, 10).replace(/-/g, "")}-${jst.slice(11, 16).replace(":", "")}`;
}

async function loadPost() {
  const parsed = PostSchema.safeParse(JSON.parse(await readFile(POST_FILE, "utf8")));
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`${POST_FILE} の形式が正しくありません:\n${issues}`);
  }
  const candidates = JSON.parse(await readFile(CANDIDATES_FILE, "utf8"));
  if (parsed.data.source_name === "熊本大学公式HP" && !candidates.some((c) => c.url === parsed.data.source_url)) {
    throw new Error(`source_url が候補にありません（${CANDIDATES_FILE} からそのまま写す）: ${parsed.data.source_url}`);
  }
  return parsed.data;
}

const POST_ID = /^\d{8}-\d{4}$/;

// The cover is designed fresh for every post (EDITING.md「表紙デザイン」); a leftover or copied cover.html is refused.
async function loadNewCover(postIds) {
  if (!existsSync(COVER_FILE)) throw new Error(`${COVER_FILE} がありません。今回の投稿用の表紙を作ってください`);
  const html = await readFile(COVER_FILE, "utf8");
  for (const id of postIds) {
    const file = `${POSTS_DIR}/${id}/cover.html`;
    if (existsSync(file) && (await readFile(file, "utf8")) === html) {
      throw new Error(`${COVER_FILE} は投稿 ${id} の表紙と同じです。今回用に新しく作ってください`);
    }
  }
  return html;
}

async function assertNewPhoto(photo, postIds) {
  if (!existsSync(`assets/photos/${photo}.jpg`)) {
    throw new Error(`assets/photos/${photo}.jpg がありません。今回の投稿用の写真を置いてください`);
  }
  const earlier = await Promise.all(
    postIds.map(async (id) => JSON.parse(await readFile(`${POSTS_DIR}/${id}/post.json`, "utf8")).cover.photo),
  );
  const error = photoReuseError(photo, earlier.filter(Boolean));
  if (error) throw new Error(error);
}

async function main() {
  const post = await loadPost();
  // ponytail: count post folders only — posts/.DS_Store used to inflate the VOL number.
  const postIds = (await readdir(POSTS_DIR).catch(() => [])).filter((d) => POST_ID.test(d));
  await assertNewPhoto(post.cover.photo, postIds);
  const postCount = postIds.length;
  const coverHtml = await loadNewCover(postIds);
  const postId = jstStamp();
  const dir = `${POSTS_DIR}/${postId}`;
  // ponytail: ids are per minute; a second build in the same minute used to overwrite the first post.
  if (existsSync(dir)) throw new Error(`${dir} はもうあります（同じ分に2回 build した）。1分待ってからもう一度 build してください`);
  await mkdir(dir, { recursive: true });

  const date = `${postId.slice(0, 4)}.${postId.slice(4, 6)}.${postId.slice(6, 8)}`;
  const images = await renderSlides(post, dir, { coverHtml, date, vol: postCount + 1 });
  await writeFile(`${dir}/cover.html`, coverHtml);
  await writeFile(`${dir}/post.json`, JSON.stringify(post, null, 2) + "\n");
  await writeFile(`${dir}/caption.txt`, buildCaption(post) + "\n");

  const { seen } = JSON.parse(await readFile(SEEN_FILE, "utf8"));
  await writeFile(SEEN_FILE, JSON.stringify({ seen: [...seen, post.source_url] }, null, 2) + "\n");

  await writeSite();
  // The new images must be published alongside site/index.html under the same paths.
  console.info(JSON.stringify({ postId, newImages: images }, null, 2));
}

// `npm run build -- --redo <id>`: re-render an existing post after editing posts/<id>/post.json, keeping its VOL and date.
async function redo(id) {
  const dir = `${POSTS_DIR}/${id}`;
  if (!POST_ID.test(id ?? "") || !existsSync(`${dir}/post.json`)) throw new Error(`投稿 ${id} が見つかりません（例: --redo 20261215-2204）`);
  const post = PostSchema.parse(JSON.parse(await readFile(`${dir}/post.json`, "utf8")));
  const coverHtml = await readFile(`${dir}/cover.html`, "utf8");
  const ids = (await readdir(POSTS_DIR)).filter((d) => POST_ID.test(d)).sort();
  const date = `${id.slice(0, 4)}.${id.slice(4, 6)}.${id.slice(6, 8)}`;
  const images = await renderSlides(post, dir, { coverHtml, date, vol: ids.indexOf(id) + 1 });
  await writeFile(`${dir}/caption.txt`, buildCaption(post) + "\n");
  await writeSite();
  console.info(JSON.stringify({ postId: id, newImages: images }, null, 2));
}

(process.argv[2] === "--redo" ? redo(process.argv[3]) : main()).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
