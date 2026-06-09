import type { Metadata } from "next";
import { DashboardClient } from "@/components/DashboardClient";

export const metadata: Metadata = {
  title: "B2G 대시보드 — BlueSpot",
  description:
    "지자체 구독(B2G SaaS) 데모 — 사각지대 현황, 우선 대응 권고, 정책 임팩트 추적",
};

const AS_OF_DATE = "2026-06-10";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Page header — editorial style */}
      <header className="mb-7">
        <span
          className="text-[10px] font-bold tracking-[0.16em] uppercase"
          style={{ fontFamily: "JetBrains Mono, monospace", color: "#C4873B" }}
        >
          B2G SaaS Demo · 지자체 구독 화면
        </span>

        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 mt-2">
          <h1
            className="text-3xl sm:text-4xl font-bold text-ink"
            style={{ fontFamily: "Fraunces, Georgia, serif", letterSpacing: "-0.025em" }}
          >
            경기도청 정책기획관 대시보드
          </h1>
          <span
            className="text-sm text-ink/40"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            기준일 {AS_OF_DATE}
          </span>
        </div>

        {/* Gold divider */}
        <div className="mt-4 flex items-center gap-3">
          <span className="h-px flex-1 bg-gold-leaf/30" />
          <span style={{ fontFamily: "JetBrains Mono, monospace", fontSize: "9px", color: "#C4873B" }}>
            ◆
          </span>
          <span className="h-px w-12 bg-gold-leaf/30" />
        </div>

        {/* Demo banner */}
        <div
          className="mt-4 flex items-start gap-3 rounded-sm border border-gold-leaf/40 bg-paper-warm px-4 py-3"
          style={{ wordBreak: "keep-all" }}
        >
          <span
            className="mt-0.5 shrink-0 rounded-sm bg-gold-leaf px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] text-paper"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            DEMO
          </span>
          <p className="text-xs sm:text-sm leading-relaxed text-ink/65">
            이 화면은 B2G 구독(월 300만 원) 상품의 데모입니다. 실제 운영 시 지자체
            행정데이터와 실시간 연동됩니다.
          </p>
        </div>
      </header>

      <DashboardClient />
    </div>
  );
}
