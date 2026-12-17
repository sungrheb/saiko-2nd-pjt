import { describe, expect, it } from "vitest";
import { applyCombo, emptyDataset, isValidRow } from "./merge";
import { isOk, parseItems, parseTotal } from "./parse";
import { buildCards, formatPrice, safeUrl } from "./query";
import type { Dataset, RawRow } from "./types";

const row = (o: Partial<RawRow> = {}): RawRow => ({
  ykiho: "A", name: "가병원", clNm: "병원", sidoCd: "110000", sidoNm: "서울",
  sgguCd: "110001", sgguNm: "강남구", url: "http://a.kr", npayCd: "3Z5201115",
  product: "지씨플루", min: 30000, max: 36000, from: "20261001", ...o,
});

describe("parse", () => {
  const xml =
    "<response><header><resultCode>00</resultCode></header><body><items><item><yadmNm>가병원</yadmNm><ykiho>A</ykiho><minPrc>30000</minPrc><maxPrc>36000</maxPrc><clCdNm>병원</clCdNm></item></items><totalCount>1</totalCount></body></response>";
  it("항목과 총건수를 읽는다", () => {
    expect(parseItems(xml)[0]).toMatchObject({ name: "가병원", min: 30000, max: 36000 });
    expect(parseTotal(xml)).toBe(1);
    expect(isOk(xml)).toBe(true);
  });
  it("자원 부족(99) 응답은 정상으로 보지 않는다", () => {
    expect(isOk("<header><resultCode>99</resultCode></header>")).toBe(false);
  });
});

describe("merge", () => {
  it("0원 이하 가격은 저장하지 않는다", () => {
    expect(isValidRow(row({ min: 0 }))).toBe(false);
    const ds = applyCombo(emptyDataset(), "110000", "3Z5201115", [row({ min: 0, max: 0 })], "2026-12-17");
    expect(ds.hospitals).toHaveLength(0);
  });
  it("성공한 조합은 교체하고 다른 조합은 유지한다", () => {
    let ds = applyCombo(emptyDataset(), "110000", "3Z5201115", [row()], "2026-12-16");
    ds = applyCombo(ds, "110000", "3Z5201118", [row({ npayCd: "3Z5201118", product: "스카이셀", min: 20000, max: 20000 })], "2026-12-17");
    expect(ds.hospitals[0].prices).toHaveLength(2);
    ds = applyCombo(ds, "110000", "3Z5201115", [], "2026-12-17");
    expect(ds.hospitals[0].prices.map((p) => p.npayCd)).toEqual(["3Z5201118"]);
  });
  it("시군구 목록을 모은다", () => {
    const ds = applyCombo(emptyDataset(), "110000", "3Z5201115", [row()], "2026-12-17");
    expect(ds.regions[0].sggus).toEqual([{ sgguCd: "110001", sgguNm: "강남구" }]);
  });
});

describe("buildCards", () => {
  const mk = (): Dataset => {
    let ds = emptyDataset();
    ds = applyCombo(ds, "110000", "3Z5201115", [
      row(),
      row({ ykiho: "B", name: "나병원", min: 14270, max: 14270 }),
      row({ ykiho: "C", name: "다요양병원", clNm: "요양병원", min: 10000, max: 10000 }),
      row({ ykiho: "D", name: "라병원", sgguCd: "110002", min: 5000, max: 5000 }),
    ], "2026-12-17");
    return ds;
  };
  it("선택한 시군구의 상급종합·종합병원·병원만 가격 낮은 순으로 보여 준다", () => {
    expect(buildCards(mk(), "110001").map((c) => c.name)).toEqual(["나병원", "가병원"]);
  });
  it("보여 줄 병원이 없으면 빈 목록", () => {
    expect(buildCards(mk(), "110099")).toEqual([]);
  });
  it("병원이 여러 제품을 신고하면 한 카드에 제품별 가격이 있다", () => {
    let ds = mk();
    ds = applyCombo(ds, "110000", "3Z5201118", [row({ npayCd: "3Z5201118", product: "스카이셀", min: 20000, max: 20000 })], "2026-12-17");
    const a = buildCards(ds, "110001").find((c) => c.ykiho === "A")!;
    expect(a.prices.map((p) => p.product)).toEqual(["스카이셀", "지씨플루"]);
    expect(a.lowest).toBe(20000);
  });
  it("전체 수집일보다 하루 이상 오래된 가격이 있는 카드만 날짜를 붙인다", () => {
    let ds = applyCombo(emptyDataset(), "110000", "3Z5201115", [row(), row({ ykiho: "B", name: "나병원" })], "2026-12-15");
    ds = applyCombo(ds, "110000", "3Z5201118", [row({ npayCd: "3Z5201118", ykiho: "B", name: "나병원", min: 20000, max: 20000 })], "2026-12-17");
    const cards = buildCards(ds, "110001");
    expect(cards.find((c) => c.ykiho === "A")!.staleDate).toBe("2026-12-15");
    expect(cards.find((c) => c.ykiho === "B")!.staleDate).toBe("2026-12-15");
    const fresh = applyCombo(ds, "110000", "3Z5201115", [row(), row({ ykiho: "B", name: "나병원" })], "2026-12-17");
    expect(buildCards(fresh, "110001").every((c) => c.staleDate === null)).toBe(true);
  });
});

describe("format", () => {
  it("가격은 같으면 하나, 다르면 범위", () => {
    expect(formatPrice(30000, 30000)).toBe("30,000원");
    expect(formatPrice(30000, 36000)).toBe("30,000원～36,000원");
  });
  it("홈페이지 주소는 http(s)만 허용한다", () => {
    expect(safeUrl("")).toBeNull();
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("www.a.kr")).toBe("http://www.a.kr/");
  });
});
