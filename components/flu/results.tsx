import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type Card as HospitalCard, formatDay, formatPrice, safeUrl } from "@/lib/flu/query";

function HospitalItem({ card }: { card: HospitalCard }) {
  const href = safeUrl(card.url);
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {card.name}
          <Badge variant="secondary">{card.clNm}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="flex flex-col gap-1.5">
          {card.prices.map((p) => (
            <li key={p.npayCd} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-sm text-muted-foreground">{p.product}</span>
              <span className="font-medium tabular-nums">
                {formatPrice(p.min, p.max)}
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  {formatDay(`${p.from.slice(0, 4)}-${p.from.slice(4, 6)}-${p.from.slice(6, 8)}`)} 적용
                </span>
              </span>
            </li>
          ))}
        </ul>
        {card.staleDate && (
          <p className="text-xs text-muted-foreground">{formatDay(card.staleDate)} 기준</p>
        )}
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm underline underline-offset-4"
          >
            병원 홈페이지
          </a>
        )}
      </CardContent>
    </Card>
  );
}

export function ResultSection({
  title,
  placeholder,
  cards,
}: {
  title: string;
  /** 지역을 아직 고르지 않았을 때의 안내 */
  placeholder: string;
  cards: HospitalCard[] | null;
}) {
  return (
    <section aria-labelledby={`${title}-h`} className="flex flex-col gap-3">
      <h2 id={`${title}-h`} className="font-heading text-lg font-semibold">
        {title}
      </h2>
      {cards === null ? (
        <p className="text-sm text-muted-foreground">{placeholder}</p>
      ) : cards.length === 0 ? (
        <Alert>
          <AlertDescription>
            이 지역에는 공개된 병원급 독감 가격이 없습니다. 동네 의원 가격은 현재 제공하지 않으며, 기관에 데이터를 요청 중입니다.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="flex flex-col gap-3">
          {cards.map((c) => (
            <HospitalItem key={c.ykiho} card={c} />
          ))}
        </div>
      )}
    </section>
  );
}
