"use client";

import { useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Region } from "@/lib/flu/types";

type Props = {
  label: string;
  /** URL 파라미터 이름 접두사: home 또는 other */
  prefix: "home" | "other";
  regions: Region[];
};

export function AreaPicker({ label, prefix, regions }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const sido = params.get(`${prefix}Sido`) ?? "";
  const sggu = params.get(`${prefix}Sggu`) ?? "";
  const sggus = regions.find((r) => r.sidoCd === sido)?.sggus ?? [];

  function update(next: Record<string, string>) {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    router.push(`/?${q.toString()}`, { scroll: false });
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        <Select
          value={sido}
          items={regions.map((r) => ({ value: r.sidoCd, label: r.sidoNm }))}
          onValueChange={(v) =>
            update({ [`${prefix}Sido`]: v ?? "", [`${prefix}Sggu`]: "" })
          }
        >
          <SelectTrigger aria-label={`${label} 시도`} className="w-full">
            <SelectValue placeholder="시도" />
          </SelectTrigger>
          <SelectContent>
            {regions.map((r) => (
              <SelectItem key={r.sidoCd} value={r.sidoCd}>
                {r.sidoNm}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={sggu}
          items={sggus.map((g) => ({ value: g.sgguCd, label: g.sgguNm }))}
          disabled={!sido}
          onValueChange={(v) => update({ [`${prefix}Sggu`]: v ?? "" })}
        >
          <SelectTrigger aria-label={`${label} 시군구`} className="w-full">
            <SelectValue placeholder="시군구" />
          </SelectTrigger>
          <SelectContent>
            {sggus.map((g) => (
              <SelectItem key={g.sgguCd} value={g.sgguCd}>
                {g.sgguNm}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </fieldset>
  );
}
