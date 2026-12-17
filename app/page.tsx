import { Suspense } from "react";

import { AreaPicker } from "@/components/flu/area-picker";
import { ResultSection } from "@/components/flu/results";
import data from "@/data/flu-prices.json";
import { buildCards, formatDay } from "@/lib/flu/query";
import type { Dataset } from "@/lib/flu/types";

const ds = data as Dataset;

type SP = Promise<{ [key: string]: string | string[] | undefined }>;

function areaName(sgguCd: string): string | null {
  if (!sgguCd) return null;
  for (const r of ds.regions) {
    const g = r.sggus.find((x) => x.sgguCd === sgguCd);
    if (g) return `${r.sidoNm} ${g.sgguNm}`;
  }
  return null;
}

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const homeSggu = first(sp.homeSggu);
  const otherSggu = first(sp.otherSggu);
  const homeCards = homeSggu ? buildCards(ds, homeSggu) : null;
  const otherCards = otherSggu ? buildCards(ds, otherSggu) : null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          독감 접종 가격 비교
        </h1>
        <p className="text-muted-foreground">
          집 지역과 타 지역의 병원급 의료기관 독감 접종 가격을 한 화면에서 비교하세요.
        </p>
      </header>

      <Suspense>
        <div className="grid gap-6 sm:grid-cols-2">
          <AreaPicker label="집 지역" prefix="home" regions={ds.regions} />
          <AreaPicker label="타 지역" prefix="other" regions={ds.regions} />
        </div>
      </Suspense>

      <div className="grid gap-8 sm:grid-cols-2">
        <ResultSection title={areaName(homeSggu) ?? "집 지역"} placeholder="집 지역을 고르면 가격이 나옵니다." cards={homeCards} />
        <ResultSection title={areaName(otherSggu) ?? "타 지역"} placeholder="타 지역을 고르면 가격이 나옵니다." cards={otherCards} />
      </div>

      <footer className="flex flex-col gap-1 border-t pt-4 text-sm text-muted-foreground">
        <p>
          출처: 건강보험심사평가원 비급여 진료비용 공개자료
          {ds.collectedAt && ` · 데이터 기준일 ${formatDay(ds.collectedAt)}`}
        </p>
        <p>가격은 의료기관이 신고한 금액이며 실제 금액은 병원에 확인하세요.</p>
        <p>동네 의원은 포함되어 있지 않습니다. 의원급은 기관에 데이터 요청 중입니다.</p>
      </footer>
    </main>
  );
}
