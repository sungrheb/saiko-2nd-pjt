import type { RawRow } from "./types";

function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? m[1].trim() : "";
}

export function parseTotal(xml: string): number | null {
  const t = tag(xml, "totalCount");
  return t === "" ? null : Number(t);
}

/** 심평원 응답 헤더가 정상(00)인지. 자원 부족(99) 등은 false. */
export function isOk(xml: string): boolean {
  return tag(xml, "resultCode") === "00";
}

export function parseItems(xml: string): RawRow[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items.map((b) => ({
    ykiho: tag(b, "ykiho"),
    name: tag(b, "yadmNm"),
    clNm: tag(b, "clCdNm"),
    sidoCd: tag(b, "sidoCd"),
    sidoNm: tag(b, "sidoCdNm"),
    sgguCd: tag(b, "sgguCd"),
    sgguNm: tag(b, "sgguCdNm"),
    url: tag(b, "urlAddr"),
    npayCd: tag(b, "npayCd"),
    product: tag(b, "npayDtlDivCdNm"),
    min: Number(tag(b, "minPrc")),
    max: Number(tag(b, "maxPrc")),
    from: tag(b, "adtFrDd"),
  }));
}
