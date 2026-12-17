import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import Home from "@/app/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

test("홈 화면은 제목, 두 지역 선택, 출처와 한계 문구를 보여준다", async () => {
  render(await Home({ searchParams: Promise.resolve({}) }));

  expect(
    screen.getByRole("heading", { level: 1, name: "독감 접종 가격 비교" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "집 지역" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "타 지역" })).toBeInTheDocument();
  expect(screen.getByText(/건강보험심사평가원 비급여 진료비용 공개자료/)).toBeInTheDocument();
  expect(screen.getByText(/실제 금액은 병원에 확인하세요/)).toBeInTheDocument();
  expect(screen.getByText(/동네 의원은 포함되어 있지 않습니다\. 의원급은 기관에 데이터 요청 중입니다\./)).toBeInTheDocument();
  expect(screen.queryByText(/최저가|추천|할인|근처|회사/)).not.toBeInTheDocument();
});

test("선택한 시군구에 보여 줄 병원이 없으면 빈 상태 문구를 보여준다", async () => {
  render(await Home({ searchParams: Promise.resolve({ homeSggu: "000000" }) }));
  expect(screen.getByText(/공개된 병원급 독감 가격이 없습니다/)).toBeInTheDocument();
});
