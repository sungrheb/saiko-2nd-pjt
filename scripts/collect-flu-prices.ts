// 심평원 OpenAPI에서 독감 가격(병원급 이상)을 수집해 data/flu-prices.json에 저장한다.
// 서비스키: DATA_GO_KR_SERVICE_KEY (받은 그대로 또는 디코딩된 값 모두 허용)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { applyCombo, emptyDataset } from "../lib/flu/merge";
import { isOk, parseItems, parseTotal } from "../lib/flu/parse";
import type { Dataset, RawRow } from "../lib/flu/types";

const OUT = process.env.OUT ?? "data/flu-prices.json";
const BASE =
  "https://apis.data.go.kr/B551182/nonPaymentDamtInfoService/getNonPaymentItemHospList2";
const SIDOS = [
  "110000", "210000", "220000", "230000", "250000", "260000", "310000", "320000",
  "330000", "340000", "350000", "360000", "370000", "380000", "390000", "410000",
];
const CODES = [
  "3Z5201109", "3Z5201114", "3Z5201115", "3Z5201116", "3Z5201117", "3Z5201118",
  "3Z5201119", "3Z5201120", "3Z5201121", "3Z5201122", "3Z5201123", "3Z5201124",
  "3Z5201125", "3Z5201126",
];
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 3);
const RETRIES = 4;
const key = (() => {
  const k = process.env.DATA_GO_KR_SERVICE_KEY ?? "";
  try {
    return decodeURIComponent(k);
  } catch {
    return k;
  }
})();
if (!key) {
  console.error("DATA_GO_KR_SERVICE_KEY가 없습니다.");
  process.exit(1);
}
const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

async function fetchPage(code: string, sido: string, page: number) {
  const u = new URL(BASE);
  u.searchParams.set("serviceKey", key);
  u.searchParams.set("itemCd", code);
  u.searchParams.set("sidoCd", sido);
  u.searchParams.set("numOfRows", "100");
  u.searchParams.set("pageNo", String(page));
  const res = await fetch(u, { signal: AbortSignal.timeout(80_000) });
  const xml = await res.text();
  if (!res.ok || !isOk(xml)) throw new Error(`HTTP ${res.status} ${xml.slice(0, 80)}`);
  return xml;
}

async function fetchCombo(code: string, sido: string): Promise<RawRow[]> {
  const rows: RawRow[] = [];
  for (let page = 1; ; page++) {
    let xml = "";
    for (let a = 1; ; a++) {
      try {
        xml = await fetchPage(code, sido, page);
        break;
      } catch (e) {
        if (a >= RETRIES) throw e;
        await new Promise((r) => setTimeout(r, 5000 * a));
      }
    }
    rows.push(...parseItems(xml));
    const total = parseTotal(xml) ?? 0;
    if (page * 100 >= total) return rows;
  }
}

let data: Dataset = existsSync(OUT)
  ? (JSON.parse(readFileSync(OUT, "utf8")) as Dataset)
  : emptyDataset();
const all = SIDOS.flatMap((s) => CODES.map((c) => [s, c] as const));
const combos = process.env.REVERSE === "1" ? all.reverse() : all;
let ok = 0;
const failed: string[] = [];
let next = 0;

async function worker() {
  while (next < combos.length) {
    const [sido, code] = combos[next++];
    try {
      const rows = await fetchCombo(code, sido);
      data = applyCombo(data, sido, code, rows, today);
      ok++;
      writeFileSync(OUT, JSON.stringify(data));
    } catch (e) {
      failed.push(`${sido}:${code} ${(e as Error).message}`);
    }
    console.log(`진행 ${ok + failed.length}/${combos.length} 성공 ${ok} 실패 ${failed.length}`);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
writeFileSync(OUT, JSON.stringify(data));
console.log(`완료: 성공 ${ok}, 실패 ${failed.length}`);
failed.forEach((f) => console.log("실패", f));
if (ok === 0) process.exit(1);
