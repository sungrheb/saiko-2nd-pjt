export type Price = {
  npayCd: string;
  product: string;
  min: number;
  max: number;
  from: string; // YYYYMMDD 적용 시작일
  collectedAt: string; // YYYY-MM-DD 수집일
};

export type Hospital = {
  ykiho: string;
  name: string;
  clNm: string;
  sidoCd: string;
  sgguCd: string;
  url: string;
  prices: Price[];
};

export type Region = {
  sidoCd: string;
  sidoNm: string;
  sggus: { sgguCd: string; sgguNm: string }[];
};

export type Dataset = {
  collectedAt: string;
  regions: Region[];
  hospitals: Hospital[];
};

export type RawRow = {
  ykiho: string;
  name: string;
  clNm: string;
  sidoCd: string;
  sidoNm: string;
  sgguCd: string;
  sgguNm: string;
  url: string;
  npayCd: string;
  product: string;
  min: number;
  max: number;
  from: string;
};
