/**
 * Turns how Pakistani shoppers actually type into a clean search, for free (no AI call):
 *   "bachon ke joote 3000 se kam"      → query "kids shoes", max 3000
 *   "lal lawn ka jora eid ke liye"     → query "red lawn suit eid"
 *   "ladies kurta under 3k"            → query "ladies kurta", max 3000
 *   "بچوں کے جوتے"                      → query "kids shoes"
 *
 * Handles Roman Urdu, Urdu script and English, mixed in one sentence. Pakistani product
 * words that stores use as-is (lawn, kurta, shalwar kameez, chappal, khussa…) are kept.
 */
import type { SortOrder } from "../types.js";

export interface Understood {
  /** Cleaned English-ish search words sent to the stores. */
  query: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortOrder;
  /** What we understood, for the UI's chips. */
  chips: Chip[];
  /** The text as typed. */
  original: string;
}

export interface Chip {
  kind: "words" | "price" | "sort";
  label: string;
}

/** Roman Urdu (and Urdu script) shopping words → English. Several spellings each. */
const WORDS: Record<string, string> = {};
function add(english: string, ...variants: string[]) {
  for (const v of variants) WORDS[v] = english;
}

// People
add("kids", "bachon", "bachay", "bache", "bacchon", "bachchon", "bacho", "bachoon", "bachy", "بچوں", "بچے", "بچہ");
add("baby", "baba", "nanhe", "nanhay");
add("boys", "larkon", "larkay", "larke", "larka", "larkoon", "لڑکوں", "لڑکا");
add("girls", "larkiyon", "larkiyan", "larki", "larkion", "bachi", "bachiyon", "لڑکیوں", "لڑکی");
add("women", "aurat", "auraton", "aurton", "khawateen", "khwateen", "zanana", "zananay", "عورتوں", "خواتین", "زنانہ");
add("men", "mard", "mardon", "mardana", "mardanay", "مردوں", "مردانہ");

// Clothing & shoes
add("shoes", "joote", "jootay", "joota", "juta", "jutay", "jootey", "jooty", "jooton", "juttay", "joottay", "جوتے", "جوتا");
add("clothes", "kapre", "kapray", "kapde", "kapry", "kapra", "کپڑے");
add("suit", "jora", "joda", "jore", "joray", "jorey", "جوڑا", "سوٹ");
add("socks", "mozay", "moze", "jurab", "jurabain", "jurrab", "موزے");
add("cap", "topi", "ٹوپی");
add("shawl", "chaddar", "چادر");
add("sweater", "sweatar", "sueter");
// Kept as Pakistani product terms (stores list them this way)
add("lawn", "لان");
add("kurta", "kurti", "kurtay", "کرتا", "کرتی");
add("shalwar", "salwar", "شلوار");
add("kameez", "qameez", "qamees", "قمیض");
add("dupatta", "dopatta", "duppata", "دوپٹہ");
add("chappal", "chappals", "chapal", "چپل");
add("khussa", "khussay", "khusa", "کھسہ");

// Things
add("watch", "ghari", "gharee", "ghadi", "گھڑی");
add("sunglasses", "chashma", "chashmay", "chasma", "عینک");
add("wallet", "batua", "batwa", "بٹوہ");
add("bag", "thaila", "bag", "بیگ");
add("bedsheet", "chadar", "bedsheet", "bedsheets");
add("pillow", "takiya", "takia", "تکیہ");
add("blanket", "kambal", "razai", "کمبل", "رضائی");
add("perfume", "khushboo", "khushbu", "itar", "attar", "خوشبو", "عطر");
add("mobile", "mobile", "موبائل");
add("toys", "khilone", "khilonay", "khilona", "کھلونے");
add("utensils", "bartan", "bartun", "برتن");

// Occasions & seasons
add("wedding", "shadi", "shaadi", "shaddi", "شادی");
add("winter", "sardi", "sardiyon", "sardion", "sardiyan", "سردی", "سردیوں");
add("summer", "garmi", "garmiyon", "garmion", "گرمی", "گرمیوں");
add("warm", "garam", "گرم");
add("eid", "عید");

// Colours
add("red", "lal", "laal", "لال");
add("black", "kala", "kaala", "kali", "kaali", "kaly", "کالا", "کالی");
add("white", "safed", "safaid", "sufaid", "sufed", "سفید");
add("blue", "neela", "neeli", "nila", "nili", "نیلا", "نیلی");
add("green", "hara", "hari", "ہرا", "ہری");
add("yellow", "peela", "peeli", "pila", "pili", "پیلا", "پیلی");
add("pink", "gulabi", "گلابی");
add("purple", "jamni", "جامنی");
add("orange", "narangi", "نارنجی");
add("brown", "bhoora", "bhura", "bhoori", "بھورا");
add("grey", "surmai", "سرمئی");
add("golden", "sunehri", "sunehra", "سنہری");
add("sky blue", "asmani", "aasmani", "آسمانی");
add("maroon", "maroon", "mehroon");

/** Words that carry no product meaning (Roman Urdu, Urdu, English shopping filler). */
const FILLER = new Set([
  "ke", "ka", "ki", "kay", "kai", "kee", "ko", "liye", "liay", "lie", "liya", "wala", "wali", "walay", "waly", "wale",
  "chahiye", "chahye", "chaiye", "chahiay", "chahie", "mujhe", "mujhay", "muje", "mjhe", "dikhao", "dikhaen", "dikhayen",
  "batao", "koi", "ek", "aik", "hai", "hain", "ho", "mein", "main", "aur", "ya", "bhi", "acha", "achi", "achay", "ache",
  "behtareen", "zabardast", "please", "plz", "pls", "show", "find", "me", "i", "want", "need", "looking", "some", "a",
  "an", "the", "for", "of", "with", "buy", "kharidna", "lena", "chahta", "chahti", "hun", "hoon", "tak",
  "کے", "کا", "کی", "کو", "لیے", "لئے", "چاہیے", "مجھے", "دکھاؤ", "کوئی", "ایک", "ہے", "ہیں", "میں", "اور",
]);

const CHEAP = new Set(["sasta", "sasti", "saste", "sastay", "cheap", "cheapest", "budget", "affordable", "سستا", "سستی", "سستے"]);
const BEST_RATED = new Set(["best", "top", "best-rated", "highest-rated", "behtreen"]);

/** Urdu (۰-۹) and Arabic (٠-٩) digits → 0-9 */
const urduDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

/** "3000", "3,000", "3k", "3 hazar", "1.5 lakh", "Rs. 3000" → number */
const AMOUNT = String.raw`(?:rs\.?|pkr|روپے)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|hazar|hazaar|hzar|hajar|ہزار|lakh|lac|laakh|لاکھ)?\s*(?:rs|rupay|rupees|rupee|روپے)?`;
function toAmount(num: string, unit?: string): number {
  const n = Number.parseFloat(num.replace(/,/g, ""));
  const u = (unit ?? "").toLowerCase();
  if (u === "k" || /hazar|hazaar|hzar|hajar|ہزار/.test(u)) return n * 1000;
  if (/lakh|lac|laakh|لاکھ/.test(u)) return n * 100_000;
  return n;
}

const PRICE_PATTERNS: { re: RegExp; apply: (m: RegExpMatchArray) => { min?: number; max?: number } }[] = [
  // between 2000 and 5000 / 2000 se 5000 / 2000-5000 / 2000 to 5000
  {
    re: new RegExp(String.raw`(?:between|from)?\s*${AMOUNT}\s*(?:-|–|to|and|se|say|سے)\s*${AMOUNT}(?:\s*(?:tak|takk|تک|ke\s*darmiyan|kay\s*darmiyan))?`, "i"),
    apply: (m) => ({ min: toAmount(m[1], m[2]), max: toAmount(m[3], m[4]) }),
  },
  // under/below/less than/max/upto/within/budget 3000
  {
    re: new RegExp(String.raw`(?:under|below|less\s*than|max(?:imum)?|up\s*to|upto|within|budget(?:\s*of)?)\s*${AMOUNT}`, "i"),
    apply: (m) => ({ max: toAmount(m[1], m[2]) }),
  },
  // 3000 se kam / 3000 tak / 3000 ke andar / 3000 se neeche
  {
    re: new RegExp(String.raw`${AMOUNT}\s*(?:se|say|sy|سے)?\s*(?:kam|km|tak|takk|ke\s*andar|kay\s*andar|neeche|nichay|neechay|کم|تک)(?![a-z])`, "i"),
    apply: (m) => ({ max: toAmount(m[1], m[2]) }),
  },
  // above/over/more than 2000, 2000 se zyada/upar
  {
    re: new RegExp(String.raw`(?:above|over|more\s*than|min(?:imum)?|at\s*least|starting)\s*${AMOUNT}`, "i"),
    apply: (m) => ({ min: toAmount(m[1], m[2]) }),
  },
  {
    re: new RegExp(String.raw`${AMOUNT}\s*(?:se|say|sy|سے)\s*(?:zyada|ziada|zyda|upar|oopar|ooper|زیادہ|اوپر)`, "i"),
    apply: (m) => ({ min: toAmount(m[1], m[2]) }),
  },
];

export function formatRs(n: number): string {
  return `Rs ${Math.round(n).toLocaleString("en-US")}`;
}

export function understandQuery(input: string): Understood {
  const original = input.trim();
  let text = urduDigits(original.toLowerCase()).replace(/[،؟!?]/g, " ");

  let minPrice: number | undefined;
  let maxPrice: number | undefined;
  for (const { re, apply } of PRICE_PATTERNS) {
    const m = text.match(re);
    if (!m) continue;
    const r = apply(m);
    // Ignore implausible "prices" (e.g. "128gb" won't match, but "5" in "size 5 tak" might)
    if (r.max !== undefined && r.max < 50) continue;
    if (r.min !== undefined && r.min < 50 && r.max === undefined) continue;
    minPrice ??= r.min;
    maxPrice ??= r.max;
    text = text.replace(m[0], " ");
  }

  let sort: SortOrder | undefined;
  const words: string[] = [];
  for (const raw of text.split(/[\s,/+]+/)) {
    const w = raw.replace(/^[.'"(]+|[.'")]+$/g, "");
    if (!w) continue;
    if (CHEAP.has(w)) {
      sort = "price_asc";
      continue;
    }
    if (BEST_RATED.has(w)) {
      sort ??= "rating";
      continue;
    }
    if (FILLER.has(w)) continue;
    const mapped = WORDS[w] ?? w;
    if (!words.includes(mapped)) words.push(mapped);
  }
  // "shalwar kameez" reads better than "kameez shalwar" for search, but both work; keep order as typed.
  const query = words.join(" ").trim() || original;

  const chips: Chip[] = [{ kind: "words", label: query }];
  if (minPrice !== undefined && maxPrice !== undefined) chips.push({ kind: "price", label: `${formatRs(minPrice)} – ${formatRs(maxPrice)}` });
  else if (maxPrice !== undefined) chips.push({ kind: "price", label: `Under ${formatRs(maxPrice)}` });
  else if (minPrice !== undefined) chips.push({ kind: "price", label: `Over ${formatRs(minPrice)}` });
  if (sort === "price_asc") chips.push({ kind: "sort", label: "Lowest price first" });
  if (sort === "rating") chips.push({ kind: "sort", label: "Best rated first" });

  return { query, minPrice, maxPrice, sort, chips, original };
}
