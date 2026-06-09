import type { Metadata } from "next";
import Link from "next/link";
import { BsiCalculator } from "@/components/BsiCalculator";

export const metadata: Metadata = {
  title: "BSI 방법론 — BlueSpot",
  description:
    "BSI(BlindSpot Index) — 5개 지표 가중합으로 산출하는 공공 사각지대 지수 (0~95). 산출 공식·파라미터·데이터 파이프라인 공개.",
};

const FORMULA = `BSI(area, category) =
    w1 × Demand(area, category)                # 통계청·인구 기반 수요
  + w2 × SupplyGap(area, category)             # 공공시설·서비스 분포
  − w3 × ExistingService(area, category)       # 기존 서비스 커버리지 (페널티)
  + w4 × CitizenReportDensity(area, category)  # 시민 제보 밀도 (PostGIS DBSCAN)
  + w5 × AIConfidence(area, category)          # Claude 분류 신뢰도`;

interface ParamRow {
  param: string;
  name: string;
  range: string;
  desc: string;
}

const PARAMS: ParamRow[] = [
  { param: "w1", name: "수요 가중치",     range: "0.30~0.35", desc: "인구·연령·장애 분포 기반 수요. 복지·의료에서 높음" },
  { param: "w2", name: "공급 격차",       range: "0.25~0.30", desc: "POI 밀도·접근 거리. 교통·의료 핵심 변수" },
  { param: "w3", name: "서비스 페널티",   range: "0.15~0.20", desc: "중복 서비스 할인. 서비스 과밀 지역 BSI 낮춤" },
  { param: "w4", name: "시민 제보 밀도",  range: "0.15~0.20", desc: "ST_ClusterDBSCAN (eps=500m, minPoints=5)" },
  { param: "w5", name: "AI 신뢰도",       range: "0.10~0.15", desc: "Claude 분류 신뢰도 (0~1)" },
];

interface PipelineStep {
  num: string;
  title: string;
  body: string;
  accent: string;
}

const PIPELINE: PipelineStep[] = [
  { num: "01", title: "수집",      body: "시민 제보 + 공공데이터 47종", accent: "#1E40AF" },
  { num: "02", title: "교차검증",  body: "Claude 분류·중복 제거", accent: "#C4873B" },
  { num: "03", title: "점수화",    body: "BSI 가중합·DBSCAN 군집", accent: "#B91C1C" },
  { num: "04", title: "보도·추적", body: "솔루션 저널리즘·정책 변화 모니터링", accent: "#166534" },
];

export default function BsiPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      {/* ── Header — masthead style ── */}
      <header className="text-center mb-14">
        <div className="border-t-4 border-ink pt-6 mb-3" />
        <div className="border-t border-gold-leaf/40 mb-6" />

        <div className="font-mono text-[9px] tracking-[0.25em] uppercase text-gold-leaf mb-4">
          Methodology · Patent Pending
        </div>

        <h1
          className="font-display text-4xl sm:text-6xl font-black text-ink"
          style={{ letterSpacing: "-0.04em", lineHeight: "0.95" }}
        >
          BSI — BlindSpot Index
        </h1>

        <p
          className="font-garamond mt-4 text-lg text-ink/55 italic"
          style={{ wordBreak: "keep-all" }}
        >
          사각지대를 수치로 말하다 — 5개 지표 가중합으로 산출하는 공공 사각지대 지수 (0~95)
        </p>

        {/* Gold divider with diamond */}
        <div className="flex items-center gap-3 mt-6 mb-6">
          <span className="h-px flex-1 bg-gold-leaf/35" />
          <span style={{ color: "#C4873B", fontSize: "14px" }}>◆</span>
          <span className="h-px flex-1 bg-gold-leaf/35" />
        </div>

        {/* Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span
            className="font-mono text-[10px] font-bold px-3 py-1.5 rounded-sm border text-ink/70"
            style={{ borderColor: "rgba(196,135,59,0.45)" }}
          >
            오픈소스 공개 예정 (Apache 2.0)
          </span>
          <span className="font-mono text-[10px] font-bold px-3 py-1.5 rounded-sm bg-ink text-paper">
            특허 출원 예정
          </span>
        </div>
        <div className="border-t border-ink/10 mt-6" />
      </header>

      {/* ── Formula ── */}
      <section className="mb-14">
        <div className="font-mono text-[9px] font-bold tracking-[0.14em] uppercase text-gold-leaf mb-5">
          산출 공식
        </div>
        <div
          className="rounded-sm overflow-hidden shadow-ink-md"
          style={{ backgroundColor: "#0A1628" }}
        >
          <div
            className="px-5 py-2.5 border-b flex items-center justify-between"
            style={{ borderColor: "rgba(251,247,240,0.1)" }}
          >
            <span className="font-mono text-[9px] tracking-widest uppercase text-gold-leaf">
              bsi_core.formula
            </span>
            <span className="font-mono text-[9px] text-paper/30">v0.1</span>
          </div>
          <pre className="font-mono text-paper text-[11px] sm:text-[13px] leading-[1.9] px-5 py-5 overflow-x-auto">
            {FORMULA}
          </pre>
        </div>
        <p
          className="mt-3 text-sm text-ink/55 leading-[1.8]"
          style={{ wordBreak: "keep-all" }}
        >
          5개 지표를 가중합한 뒤 0~95 범위로 정규화합니다. 기존 서비스 커버리지는{" "}
          <span className="font-mono text-[12px] text-ruby">−w3</span> 페널티로 작용해,
          서비스가 충분한 지역의 BSI를 낮춥니다.
        </p>
      </section>

      {/* ── Parameter table ── */}
      <section className="mb-14">
        <div className="font-mono text-[9px] font-bold tracking-[0.14em] uppercase text-gold-leaf mb-5">
          파라미터 정의
        </div>
        <div
          className="rounded-sm border overflow-x-auto shadow-ink-sm"
          style={{ borderColor: "rgba(196,135,59,0.25)" }}
        >
          <table className="w-full min-w-[560px] text-sm border-collapse">
            <thead>
              <tr className="bg-ink text-paper">
                <th className="font-mono text-[10px] font-bold tracking-widest uppercase text-left px-5 py-3">
                  파라미터
                </th>
                <th className="font-mono text-[10px] font-bold tracking-widest uppercase text-left px-5 py-3">
                  초기값 범위
                </th>
                <th className="font-mono text-[10px] font-bold tracking-widest uppercase text-left px-5 py-3">
                  설명
                </th>
              </tr>
            </thead>
            <tbody>
              {PARAMS.map((row, idx) => (
                <tr
                  key={row.param}
                  className={idx % 2 === 0 ? "bg-paper" : "bg-paper-warm"}
                  style={{ borderTop: "1px solid rgba(196,135,59,0.18)" }}
                >
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <span className="font-mono text-xs font-bold text-blue-deep">
                      {row.param}
                    </span>
                    <span className="ml-2 font-medium text-ink">{row.name}</span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink/70 whitespace-nowrap">
                    {row.range}
                  </td>
                  <td
                    className="px-5 py-3.5 text-ink/60 leading-[1.7]"
                    style={{ wordBreak: "keep-all" }}
                  >
                    {row.desc}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 font-mono text-[10px] text-ink/45 leading-relaxed">
          가중치 합 = 1.0 · 학습 데이터: Y1 시민 제보 1만 건 + 공공데이터 47종 ·
          XGBoost 3,000건 이상부터 자동 학습
        </p>
      </section>

      {/* ── Interactive calculator ── */}
      <section className="mb-14">
        <div className="font-mono text-[9px] font-bold tracking-[0.14em] uppercase text-gold-leaf mb-2">
          인터랙티브 시뮬레이터
        </div>
        <h2
          className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2"
          style={{ letterSpacing: "-0.02em" }}
        >
          BSI를 직접 계산해 보세요
        </h2>
        <p
          className="text-sm text-ink/55 mb-6 max-w-2xl leading-[1.8]"
          style={{ wordBreak: "keep-all" }}
        >
          5개 지표를 조정하면 가중치 중앙값(w1=0.325, w2=0.275, w3=0.175, w4=0.175,
          w5=0.125)으로 BSI가 실시간 산출됩니다.
        </p>
        <BsiCalculator />
      </section>

      {/* ── Data pipeline ── */}
      <section className="mb-14">
        <div className="font-mono text-[9px] font-bold tracking-[0.14em] uppercase text-gold-leaf mb-5">
          데이터 파이프라인
        </div>
        <div className="grid gap-px grid-cols-1 md:grid-cols-4 bg-gold-leaf/20 rounded-sm overflow-hidden shadow-ink-sm">
          {PIPELINE.map((step, idx) => (
            <div key={step.num} className="bg-paper p-6 flex flex-col relative">
              <div className="flex items-center justify-between mb-3">
                <span
                  className="font-mono text-[11px] font-bold"
                  style={{ color: step.accent, letterSpacing: "0.1em" }}
                >
                  {step.num}
                </span>
                {idx < PIPELINE.length - 1 && (
                  <span className="hidden md:inline text-gold-leaf/60 text-xs">
                    →
                  </span>
                )}
              </div>
              <h3 className="font-display font-bold text-ink mb-2">
                {step.title}
              </h3>
              <div
                className="h-px w-8 mb-3"
                style={{ backgroundColor: step.accent }}
              />
              <p
                className="text-sm text-ink/55"
                style={{ lineHeight: "1.75", wordBreak: "keep-all" }}
              >
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="text-center border-t border-gold-leaf/25 pt-12">
        <p className="font-display text-2xl font-bold text-ink mb-2">
          숫자가 가리키는 동네로
        </p>
        <p className="text-sm text-ink/45 mb-6" style={{ wordBreak: "keep-all" }}>
          BSI는 제보 1건마다 다시 계산됩니다. 지금 확인하고, 제보로 바꾸세요.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            href="/map"
            className="font-display inline-flex items-center gap-2 px-7 py-3 rounded-sm bg-ink text-paper font-bold hover:bg-blue-deep transition-colors"
          >
            지도에서 BSI 확인하기
          </Link>
          <Link
            href="/report"
            className="font-display inline-flex items-center gap-2 px-7 py-3 rounded-sm font-medium border text-ink hover:border-gold-leaf hover:text-gold-leaf transition-colors"
            style={{ borderColor: "rgba(196,135,59,0.35)" }}
          >
            사각지대 제보하기
          </Link>
        </div>
      </section>
    </div>
  );
}
