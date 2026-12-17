import type { Dataset, Hospital, RawRow, Region } from "./types";

/** 비정상 가격(0 이하, 숫자 아님)은 저장하지 않는다. */
export function isValidRow(r: RawRow): boolean {
  return (
    !!r.ykiho &&
    !!r.npayCd &&
    Number.isFinite(r.min) &&
    Number.isFinite(r.max) &&
    r.min > 0 &&
    r.max >= r.min
  );
}

export function emptyDataset(): Dataset {
  return { collectedAt: "", regions: [], hospitals: [] };
}

function addRegion(regions: Region[], r: RawRow) {
  let sido = regions.find((x) => x.sidoCd === r.sidoCd);
  if (!sido) {
    sido = { sidoCd: r.sidoCd, sidoNm: r.sidoNm, sggus: [] };
    regions.push(sido);
  }
  if (!sido.sggus.some((g) => g.sgguCd === r.sgguCd)) {
    sido.sggus.push({ sgguCd: r.sgguCd, sgguNm: r.sgguNm });
  }
}

/**
 * 한 (시도, 제품) 조합의 수집 결과로 기존 데이터를 교체한다.
 * 조합 단위로 성공한 경우에만 호출하며, 실패한 조합은 호출하지 않아 이전 값이 유지된다.
 */
export function applyCombo(
  prev: Dataset,
  sidoCd: string,
  npayCd: string,
  rows: RawRow[],
  today: string,
): Dataset {
  const regions = prev.regions.map((r) => ({ ...r, sggus: [...r.sggus] }));
  rows.forEach((r) => addRegion(regions, r));

  const hospitals = new Map<string, Hospital>();
  for (const h of prev.hospitals) {
    const prices =
      h.sidoCd === sidoCd ? h.prices.filter((p) => p.npayCd !== npayCd) : h.prices;
    if (prices.length > 0) hospitals.set(h.ykiho, { ...h, prices });
  }
  for (const r of rows.filter(isValidRow)) {
    const h = hospitals.get(r.ykiho) ?? {
      ykiho: r.ykiho,
      name: r.name,
      clNm: r.clNm,
      sidoCd: r.sidoCd,
      sgguCd: r.sgguCd,
      url: r.url,
      prices: [],
    };
    h.prices = [
      ...h.prices.filter((p) => p.npayCd !== r.npayCd),
      {
        npayCd: r.npayCd,
        product: r.product,
        min: r.min,
        max: r.max,
        from: r.from,
        collectedAt: today,
      },
    ];
    hospitals.set(r.ykiho, h);
  }
  return {
    collectedAt: today,
    regions: regions.sort((a, b) => a.sidoCd.localeCompare(b.sidoCd)),
    hospitals: [...hospitals.values()],
  };
}
