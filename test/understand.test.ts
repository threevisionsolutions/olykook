import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { understandQuery } from "../src/search/understand.js";
import { app } from "../src/server.js";
import { clearEnv, mockFetch, setEnv } from "./helpers.js";

describe("understanding Pakistani queries", () => {
  const cases: [string, { q: string; min?: number; max?: number; sort?: string }][] = [
    ["bachon ke joote 3000 se kam", { q: "kids shoes", max: 3000 }],
    ["lal lawn ka jora eid ke liye", { q: "red lawn suit eid" }],
    ["ladies kurta under 3k", { q: "ladies kurta", max: 3000 }],
    ["بچوں کے جوتے", { q: "kids shoes" }],
    ["۳۰۰۰ سے کم کرتا", { q: "kurta", max: 3000 }],
    ["mujhe sasti ghari chahiye", { q: "watch", sort: "price_asc" }],
    ["gents peshawari chappal 2000 se 5000", { q: "gents peshawari chappal", min: 2000, max: 5000 }],
    ["shadi ke liye mardana shalwar kameez 10 hazar tak", { q: "wedding men shalwar kameez", max: 10000 }],
    ["samsung mobile 1.5 lakh tak", { q: "samsung mobile", max: 150000 }],
    ["wireless earbuds between 3000 and 8000", { q: "wireless earbuds", min: 3000, max: 8000 }],
    ["128gb phone under Rs. 60,000", { q: "128gb phone", max: 60000 }],
    ["perfume 5000 se zyada", { q: "perfume", min: 5000 }],
    ["best perfume for men", { q: "perfume men", sort: "rating" }],
    ["garam kambal sardiyon ke liye", { q: "warm blanket winter" }],
    ["Nike shoes", { q: "nike shoes" }],
  ];
  for (const [input, want] of cases) {
    it(input, () => {
      const u = understandQuery(input);
      expect({ q: u.query, min: u.minPrice, max: u.maxPrice, sort: u.sort }).toEqual({ q: want.q, min: want.min, max: want.max, sort: want.sort });
    });
  }

  it("doesn't mistake sizes or product numbers for prices", () => {
    expect(understandQuery("kids shoes size 5 tak")).toMatchObject({ query: "kids shoes size 5", maxPrice: undefined });
    expect(understandQuery("3 piece unstitched lawn")).toMatchObject({ query: "3 piece unstitched lawn", maxPrice: undefined });
  });

  it("produces chips for the UI", () => {
    expect(understandQuery("sasta kurta 2000 se kam").chips.map((c) => c.label)).toEqual(["kurta", "Under Rs 2,000", "Lowest price first"]);
  });
});

describe("GET /api/find", () => {
  beforeEach(() => {
    clearEnv();
    setEnv({ SHOPIFY_CATALOG_DISABLED: undefined, DEFAULT_COUNTRY: "PK", DEFAULT_CURRENCY: "PKR", SHOPIFY_SHIPS_FROM: undefined });
  });
  afterEach(() => vi.unstubAllGlobals());

  const catalog = (products: unknown[]) => ({ json: { jsonrpc: "2.0", id: 1, result: { structuredContent: { products } } } });
  const kidsShoe = {
    id: "gid://shopify/p/elo1", title: "Kid's Slip-On Knit Sneakers", rating: { value: 5, scale_max: 5, count: 12 },
    variants: [{ url: "https://elo.pk/products/kids", price: { amount: 184900, currency: "PKR" }, seller: { name: "elo", url: "https://elo.pk" } }],
  };

  it("understands the sentence and searches Pakistani stores in PKR", async () => {
    const log = mockFetch([[/catalog\.shopify\.com/, () => catalog([kidsShoe])]]);
    const res = await app.request("/api/find?q=" + encodeURIComponent("bachon ke joote 3000 se kam"));
    const body = await res.json();
    expect(body.understood).toMatchObject({ query: "kids shoes", maxPrice: 3000, sort: "relevance" });
    expect(body.products[0]).toMatchObject({ store: "elo", price: { amount: 1849, currency: "PKR" } });

    const catalogReq = JSON.parse(log[0].body!).params.arguments.catalog;
    expect(catalogReq.query).toBe("kids shoes");
    expect(catalogReq.filters).toEqual({ ships_to: { country: "PK" }, ships_from: [{ country: "PK" }], price: { max: 300000 } });
    expect(catalogReq.context).toMatchObject({ address_country: "PK", currency: "PKR" });
  });

  it("lets explicit filters override what was understood, and raw=1 skips interpretation", async () => {
    const log = mockFetch([[/catalog\.shopify\.com/, () => catalog([])]]);
    await app.request("/api/find?raw=1&q=kids%20shoes&min_price=1000&sort=price_asc");
    const catalogReq = JSON.parse(log[0].body!).params.arguments.catalog;
    expect(catalogReq.query).toBe("kids shoes");
    expect(catalogReq.filters.price).toEqual({ min: 100000 });
  });

  it("can include foreign stores when SHOPIFY_SHIPS_FROM=any", async () => {
    setEnv({ SHOPIFY_SHIPS_FROM: "any" });
    const log = mockFetch([[/catalog\.shopify\.com/, () => catalog([])]]);
    await app.request("/api/find?q=kurta");
    expect(JSON.parse(log[0].body!).params.arguments.catalog.filters.ships_from).toBeUndefined();
  });

  it("validates input", async () => {
    expect((await app.request("/api/find")).status).toBe(400);
    expect((await app.request("/api/find?q=x&limit=500")).status).toBe(400);
  });
});
