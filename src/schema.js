import { z } from "zod";

// Category key → Japanese label (e.g. "NEWS お知らせ").
export const CATEGORIES = {
  NEWS: "お知らせ",
  MONEY: "お金",
  CAREER: "就活",
  EVENT: "イベント",
  CAMPUS: "キャンパス",
  STUDY: "学び",
  TRIVIA: "豆知識",
  FOOD: "グルメ",
};

const PointSlide = z.object({
  type: z.literal("point"),
  subtitle: z.string().describe("見出しの上の小さな英語ラベル。例: ABOUT / SCHEDULE / TARGET"),
  heading: z.string().describe("10文字以内"),
  body: z.string().describe("本文。100〜120文字"),
  check: z.string().describe("CHECK欄のひとことポイント。30文字以内"),
});

const StepsSlide = z.object({
  type: z.literal("steps"),
  heading: z.string().describe("手順の見出し。14文字以内"),
  steps: z
    .array(z.object({ title: z.string().describe("16文字以内"), desc: z.string().describe("やること・時期・注意点。36文字以内") }))
    .min(2)
    .max(4),
  tips: z.string().describe("TIPS欄。つまずきやすい点。30文字以内"),
});

const InfoSlide = z.object({
  type: z.literal("info"),
  heading: z.string().describe("イベント名・情報のタイトル。20文字以内"),
  rows: z
    .array(z.object({ label: z.string().describe("日時/場所/対象/費用/申込 など2〜3文字"), value: z.string().describe("26文字以内") }))
    .min(2)
    .max(5),
  deadline: z.string().nullable().describe("締切。記事に締切がなければ null"),
});

const RankingSlide = z.object({
  type: z.literal("ranking"),
  heading: z.string().describe("ランキング・一覧の見出し。14文字以内"),
  items: z
    .array(z.object({ name: z.string().describe("20文字以内"), comment: z.string().describe("24文字以内。4位以下は表示されない") }))
    .min(3)
    .max(5),
  note: z.string().describe("順位の根拠・出典"),
});

// 紹介系（飲食店まとめ・カフェ・勉強場所など）: 1ページに1軒。
const SpotSlide = z.object({
  type: z.literal("spot"),
  name: z.string().describe("店名・場所の名前。18文字以内"),
  genre: z.string().describe("ジャンル。例: 定食 / カフェ / ラーメン。12文字以内"),
  area: z.string().describe("エリア。例: 黒髪 / 上通り。12文字以内"),
  pick: z.string().describe("おすすめの点。公式情報で確かめたことだけ。60文字以内"),
  details: z
    .array(z.object({ label: z.string().describe("価格/営業/定休/住所 など2〜3文字"), value: z.string().describe("24文字以内") }))
    .min(1)
    .max(4)
    .describe("確かめられた項目だけ。わからない項目は入れない"),
  photo: z
    .string()
    .regex(/^[a-z0-9-]+$/, "英小文字・数字・ハイフンだけ")
    .nullable()
    .describe("assets/photos/<photo>.jpg。権利がはっきりした写真だけ。なければ null"),
  photo_credit: z.string().nullable().describe("photo があるとき必須。例: Wikimedia Commons（CC BY-SA 4.0）"),
});

// スペシャル編（年末のまとめなど）: 写真を全面に敷き、1ページに1つの時期と出来事1〜2件。
const MomentSlide = z.object({
  type: z.literal("moment"),
  label: z.string().describe("写真の上の英字ラベル。例: SUMMER / AUTUMN。12文字以内"),
  period: z.string().describe("時期。例: 7月〜8月。8文字以内"),
  items: z
    .array(
      z.object({
        date: z.string().describe("例: 7/28。8文字以内"),
        title: z.string().describe("16文字以内"),
        text: z.string().describe("44文字以内"),
        photo: z.string().regex(/^[a-z0-9-]+$/, "英小文字・数字・ハイフンだけ").describe("この出来事に関連する写真 assets/photos/<photo>.jpg。権利がはっきりしたものだけ"),
        photo_credit: z.string().describe("何の写真か / 撮影者 / 出典（ライセンス）。イメージ写真ならそう書く"),
      }),
    )
    .min(1)
    .max(2)
    .describe("出来事1〜2件。2件なら写真は左右に並ぶ"),
  note: z.string().nullable().describe("写真の上の赤い帯のひとこと。30文字以内。なければ null"),
});

// 年間・月間の予定表: 上に季節の写真、下に大きな日付の行。無地の余白を残さない。
const ScheduleSlide = z.object({
  type: z.literal("schedule"),
  period: z.string().describe("時期。例: 1月〜3月。8文字以内"),
  status: z.string().describe("日付の確かさ。例: 発表済みの日程 / 日付は2026年の実績。16文字以内"),
  theme: z.enum(["paper", "green", "red"]).describe("下地の色。ページごとに変える"),
  photo: z.string().regex(/^[a-z0-9-]+$/, "英小文字・数字・ハイフンだけ").describe("季節の写真 assets/photos/<photo>.jpg。権利がはっきりしたものだけ"),
  photo_position: z.string().regex(/^\d{1,3}% \d{1,3}%$/).default("50% 50%").describe("写真の見せる位置。例: 50% 30%"),
  photo_credit: z.string().describe("何の写真か / 撮影者 / 出典（ライセンス）"),
  rows: z
    .array(z.object({ date: z.string().describe("例: 1/8 / 4月。5文字以内"), title: z.string().describe("16文字以内"), note: z.string().describe("補足。26文字以内") }))
    .min(3)
    .max(5),
});

const MONTH_DAY = z.string().regex(/^\d{1,2}\/\d{1,2}$/, "M/D の形");
// 1年分のカレンダー。曜日は year から計算する。
const CalendarSlide = z.object({
  type: z.literal("calendar"),
  year: z.number().int().min(2026).max(2100),
  heading: z.string().describe("16文字以内"),
  holidays: z.array(MONTH_DAY).describe("祝日（赤）。内閣府の一覧どおり"),
  events: z.array(MONTH_DAY).describe("熊大の予定（緑）。発表済みの日だけ"),
  note: z.string().describe("下の帯の説明。60文字以内"),
});

export const PostSchema = z.object({
  skip: z.boolean().describe("どの記事も熊大生に役立たない場合だけ true"),
  skip_reason: z.string(),
  source_url: z.string().describe("選んだ記事のURL（候補の中からそのまま）"),
  source_title: z.string().describe("選んだ記事のタイトル（候補の中からそのまま）"),
  source_name: z.string().default("熊本大学公式HP").describe("出典の名前（例: 熊本市公式HP、店舗公式サイト）"),
  category: z.enum(Object.keys(CATEGORIES)),
  cover: z.object({
    title: z.string().describe("表紙の大見出し。1行8文字以内×最大2行。改行は\\n"),
    lead: z.string().describe("この投稿で何がわかるか。40文字以内"),
    photo: z
      .string()
      .regex(/^[a-z0-9-]+$/, "英小文字・数字・ハイフンだけ")
      .describe("表紙に透かす写真 assets/photos/<photo>.jpg。毎回新しく用意し、過去の投稿と同じ写真は使えない"),
  }),
  slides: z.array(z.discriminatedUnion("type", [PointSlide, StepsSlide, InfoSlide, RankingSlide, SpotSlide, MomentSlide, ScheduleSlide, CalendarSlide])).min(1).max(4),
  caption: z.string().describe("Instagramキャプション本文。ハッシュタグは含めない"),
  hashtags: z.array(z.string()).max(10),
});
