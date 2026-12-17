import type { Dataset, Price } from "./types";

/** 결과에 보여 주는 의료기관 종류. 요양·한방·정신병원은 제외한다. */
export const SHOWN_CLASSES = ["상급종합", "종합병원", "병원"];

export type Card = {
  ykiho: string;
  name: string;
  clNm: string;
  url: string;
  prices: Price[];
  lowest: number;
  /** 전체 마지막 수집일보다 하루 이상 오래된 가격이 있을 때, 그중 가장 오래된 수집일 */
  staleDate: string | null;
};

const DAY = 86_400_000;

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / DAY);
}

export function buildCards(ds: Dataset, sgguCd: string): Card[] {
  const cards = ds.hospitals
    .filter((h) => h.sgguCd === sgguCd && SHOWN_CLASSES.includes(h.clNm))
    .map((h): Card => {
      const prices = [...h.prices].sort((a, b) => a.min - b.min);
      const oldest = prices.reduce(
        (o, p) => (p.collectedAt < o ? p.collectedAt : o),
        prices[0]?.collectedAt ?? ds.collectedAt,
      );
      return {
        ykiho: h.ykiho,
        name: h.name,
        clNm: h.clNm,
        url: h.url,
        prices,
        lowest: prices[0]?.min ?? Infinity,
        staleDate: daysBetween(oldest, ds.collectedAt) >= 1 ? oldest : null,
      };
    })
    .filter((c) => c.prices.length > 0);
  return cards.sort((a, b) => a.lowest - b.lowest || a.name.localeCompare(b.name, "ko"));
}

export function formatPrice(min: number, max: number): string {
  const f = (n: number) => `${n.toLocaleString("ko-KR")}원`;
  return min === max ? f(min) : `${f(min)}～${f(max)}`;
}

/** YYYY-MM-DD → "12월 17일" */
export function formatDay(iso: string): string {
  const [, m, d] = iso.split("-");
  return `${Number(m)}월 ${Number(d)}일`;
}

export function safeUrl(url: string): string | null {
  if (!url) return null;
  const withScheme = /^https?:\/\//i.test(url) ? url : `http://${url}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}
