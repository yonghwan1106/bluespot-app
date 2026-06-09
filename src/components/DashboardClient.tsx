"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import { SPOTS, type Spot } from "@/data/mockSpots";
import { CATEGORIES, type Category } from "@/data/categories";
import { REGIONS } from "@/data/mockRegions";
import { BsiBadge } from "@/components/BsiBadge";
import { bsiColor } from "@/lib/utils";

/* ---------------------------------------------------------------- */
/* Types & constants                                                 */
/* ---------------------------------------------------------------- */

type SpotStatus = Spot["status"];

const PIPELINE_STAGES: SpotStatus[] = ["신규", "검증중", "보도예정", "해결"];

const STATUS_META: Record<SpotStatus, { color: string; bg: string }> = {
  신규: { color: "#1E40AF", bg: "rgba(30,64,175,0.08)" },
  검증중: { color: "#92400E", bg: "rgba(196,135,59,0.14)" },
  보도예정: { color: "#B91C1C", bg: "rgba(185,28,28,0.08)" },
  해결: { color: "#166534", bg: "rgba(22,101,52,0.10)" },
};

interface CategoryRow {
  category: Category;
  count: number;
  avgBsi: number;
}

interface RegionRow {
  regionId: string;
  name: string;
  province: string;
  count: number;
  avgBsi: number;
}

interface KpiData {
  total: number;
  avgBsi: number;
  critical: number;
  resolved: number;
  resolvedRate: number;
}

/* ---------------------------------------------------------------- */
/* Main component                                                    */
/* ---------------------------------------------------------------- */

export function DashboardClient() {
  /* --- aggregations (all derived from SPOTS mock data) --- */

  const regionNameById = useMemo(() => {
    const m = new Map<string, { name: string; province: string }>();
    for (const r of REGIONS) m.set(r.id, { name: r.name, province: r.province });
    return m;
  }, []);

  const kpi = useMemo<KpiData>(() => {
    const total = SPOTS.length;
    const sum = SPOTS.reduce((s, spot) => s + spot.bsi, 0);
    const critical = SPOTS.filter((s) => s.bsi >= 80).length;
    const resolved = SPOTS.filter((s) => s.status === "해결").length;
    return {
      total,
      avgBsi: total > 0 ? sum / total : 0,
      critical,
      resolved,
      resolvedRate: total > 0 ? (resolved / total) * 100 : 0,
    };
  }, []);

  const categoryRows = useMemo<CategoryRow[]>(() => {
    const rows = CATEGORIES.map((category) => {
      const spots = SPOTS.filter((s) => s.category === category.slug);
      const count = spots.length;
      const avgBsi =
        count > 0 ? spots.reduce((s, spot) => s + spot.bsi, 0) / count : 0;
      return { category, count, avgBsi };
    });
    return rows.sort((a, b) => b.count - a.count || b.avgBsi - a.avgBsi);
  }, []);

  const maxCategoryCount = useMemo(
    () => Math.max(1, ...categoryRows.map((r) => r.count)),
    [categoryRows],
  );

  const pipeline = useMemo(
    () =>
      PIPELINE_STAGES.map((stage) => ({
        stage,
        count: SPOTS.filter((s) => s.status === stage).length,
      })),
    [],
  );

  const top8 = useMemo<Spot[]>(
    () =>
      [...SPOTS]
        .sort((a, b) => b.bsi - a.bsi || b.reporters - a.reporters)
        .slice(0, 8),
    [],
  );

  const regionTop10 = useMemo<RegionRow[]>(() => {
    const acc = new Map<string, { count: number; sum: number }>();
    for (const s of SPOTS) {
      const cur = acc.get(s.regionId) ?? { count: 0, sum: 0 };
      acc.set(s.regionId, { count: cur.count + 1, sum: cur.sum + s.bsi });
    }
    const rows: RegionRow[] = [];
    for (const [regionId, { count, sum }] of acc) {
      const info = regionNameById.get(regionId);
      rows.push({
        regionId,
        name: info?.name ?? regionId,
        province: info?.province ?? "",
        count,
        avgBsi: count > 0 ? sum / count : 0,
      });
    }
    return rows
      .sort((a, b) => b.count - a.count || b.avgBsi - a.avgBsi)
      .slice(0, 10);
  }, [regionNameById]);

  const maxRegionCount = useMemo(
    () => Math.max(1, ...regionTop10.map((r) => r.count)),
    [regionTop10],
  );

  /* --- render --- */

  return (
    <div className="flex flex-col gap-10">
      {/* 2) KPI cards */}
      <section aria-label="핵심 지표">
        <div className="grid grid-cols-2 gap-px sm:grid-cols-4 bg-gold-leaf/20 rounded-sm overflow-hidden shadow-ink-sm">
          <KpiCard
            label="등록 사각지대"
            value={kpi.total.toLocaleString()}
            suffix="건"
            accent="#1E40AF"
          />
          <KpiCard
            label="평균 BSI"
            value={kpi.avgBsi.toFixed(1)}
            suffix="점"
            accent="#C4873B"
          />
          <KpiCard
            label="심각 단계 (BSI 80+)"
            value={kpi.critical.toLocaleString()}
            suffix="건"
            accent="#B91C1C"
            emphasized
          />
          <KpiCard
            label="해결 완료"
            value={kpi.resolved.toLocaleString()}
            suffix={`건 · ${kpi.resolvedRate.toFixed(0)}%`}
            accent="#166534"
          />
        </div>
      </section>

      {/* 3) Category distribution */}
      <section aria-label="카테고리별 분포">
        <SectionHeading
          kicker="Category Distribution"
          title="카테고리별 분포"
          note="바 길이 = 건수 · 바 색 = 평균 BSI 등급"
        />
        <div className="rounded-sm border border-ink/10 bg-paper shadow-ink-sm px-4 py-5 sm:px-6">
          <ul className="flex flex-col gap-2.5">
            {categoryRows.map((row) => (
              <li key={row.category.slug} className="flex items-center gap-2 sm:gap-3">
                <span className="w-6 shrink-0 text-center text-sm" aria-hidden>
                  {row.category.emoji}
                </span>
                <span className="w-12 sm:w-14 shrink-0 text-xs font-medium text-ink/75">
                  {row.category.label}
                </span>
                <div className="relative h-4 flex-1 rounded-sm bg-ink/5 overflow-hidden">
                  <div
                    className="h-full rounded-sm"
                    style={{
                      width: `${(row.count / maxCategoryCount) * 100}%`,
                      backgroundColor: bsiColor(row.avgBsi),
                      opacity: 0.85,
                    }}
                  />
                </div>
                <span
                  className="w-9 shrink-0 text-right text-xs font-bold text-ink"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                >
                  {row.count}
                </span>
                <span
                  className="w-16 sm:w-20 shrink-0 text-right text-[10px] text-ink/45"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                >
                  BSI {row.avgBsi.toFixed(1)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 4) Processing pipeline funnel */}
      <section aria-label="처리 파이프라인">
        <SectionHeading
          kicker="Pipeline"
          title="처리 파이프라인"
          note="제보 → 검증 → 보도 → 해결 4단계"
        />
        <div className="flex flex-col sm:flex-row sm:items-stretch gap-2">
          {pipeline.map((p, i) => (
            <div key={p.stage} className="flex flex-1 items-center gap-2">
              <div
                className="flex-1 rounded-sm border bg-paper px-4 py-4 shadow-ink-sm"
                style={{ borderColor: `${STATUS_META[p.stage].color}33` }}
              >
                <div
                  className="text-[9px] font-bold tracking-[0.14em] uppercase"
                  style={{
                    fontFamily: "JetBrains Mono, monospace",
                    color: STATUS_META[p.stage].color,
                  }}
                >
                  {`STEP ${i + 1}`}
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-ink">{p.stage}</span>
                  <span
                    className="text-2xl font-black leading-none"
                    style={{
                      fontFamily: "Fraunces, Georgia, serif",
                      color: STATUS_META[p.stage].color,
                    }}
                  >
                    {p.count}
                  </span>
                </div>
                <div
                  className="mt-2 h-0.5 w-8 rounded-full"
                  style={{ backgroundColor: STATUS_META[p.stage].color }}
                />
              </div>
              {i < pipeline.length - 1 && (
                <span
                  className="hidden sm:block shrink-0 text-ink/30 text-sm"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                  aria-hidden
                >
                  →
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 5) Priority response Top 8 */}
      <section aria-label="우선 대응 권고">
        <SectionHeading
          kicker="Priority Queue"
          title="우선 대응 권고 Top 8"
          note="BSI 내림차순"
        />
        <div className="overflow-x-auto rounded-sm border border-ink/10 bg-paper shadow-ink-sm">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-gold-leaf/30">
                <Th className="w-12 text-center">순위</Th>
                <Th>제목</Th>
                <Th className="w-24">카테고리</Th>
                <Th className="w-24">지역</Th>
                <Th className="w-32">BSI</Th>
                <Th className="w-16 text-right">제보</Th>
                <Th className="w-20 text-center">상태</Th>
              </tr>
            </thead>
            <tbody>
              {top8.map((spot, i) => {
                const cat = CATEGORIES.find((c) => c.slug === spot.category);
                const region = regionNameById.get(spot.regionId);
                return (
                  <tr
                    key={spot.id}
                    className="border-b border-ink/5 last:border-b-0 hover:bg-paper-warm/60 transition-colors"
                  >
                    <td
                      className="px-3 py-3 text-center font-bold text-ink/60"
                      style={{ fontFamily: "JetBrains Mono, monospace" }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </td>
                    <td className="px-3 py-3 font-medium text-ink" style={{ wordBreak: "keep-all" }}>
                      {spot.title}
                    </td>
                    <td className="px-3 py-3 text-xs text-ink/70 whitespace-nowrap">
                      <span aria-hidden>{cat?.emoji}</span> {cat?.label ?? spot.category}
                    </td>
                    <td className="px-3 py-3 text-xs text-ink/70 whitespace-nowrap">
                      {region?.name ?? spot.regionId}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <BsiBadge score={spot.bsi} size="sm" />
                    </td>
                    <td
                      className="px-3 py-3 text-right text-xs text-ink/60"
                      style={{ fontFamily: "JetBrains Mono, monospace" }}
                    >
                      {spot.reporters}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <StatusPill status={spot.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6) Regional status Top 10 */}
      <section aria-label="지역별 현황">
        <SectionHeading
          kicker="Regional Breakdown"
          title="지역별 현황 — 시·군·구 Top 10"
          note="건수 기준"
        />
        <div className="rounded-sm border border-ink/10 bg-paper shadow-ink-sm px-4 py-5 sm:px-6">
          <ul className="flex flex-col gap-2.5">
            {regionTop10.map((row, i) => (
              <li key={row.regionId} className="flex items-center gap-2 sm:gap-3">
                <span
                  className="w-6 shrink-0 text-center text-[10px] font-bold text-ink/40"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="w-20 sm:w-24 shrink-0 truncate text-xs font-medium text-ink/75">
                  {row.name}
                  <span className="ml-1 text-[9px] text-ink/35">{row.province}</span>
                </span>
                <div className="relative h-4 flex-1 rounded-sm bg-ink/5 overflow-hidden">
                  <div
                    className="h-full rounded-sm bg-blue-deep"
                    style={{
                      width: `${(row.count / maxRegionCount) * 100}%`,
                      opacity: 0.8,
                    }}
                  />
                </div>
                <span
                  className="w-9 shrink-0 text-right text-xs font-bold text-ink"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                >
                  {row.count}
                </span>
                <span
                  className="w-16 sm:w-20 shrink-0 text-right text-[10px] text-ink/45"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                >
                  BSI {row.avgBsi.toFixed(1)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7) Policy impact tracking */}
      <section aria-label="정책 임팩트 추적">
        <SectionHeading
          kicker="Policy Impact"
          title="정책 임팩트 추적"
          note="보도 → 정책 반영 사이클 추적 (데모)"
        />
        <div className="rounded-sm border border-moss/25 bg-paper shadow-ink-sm px-5 py-6 sm:px-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-baseline gap-6">
              <div>
                <div
                  className="text-[9px] font-bold tracking-[0.14em] uppercase text-moss"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                >
                  해결 완료
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    className="text-3xl font-black text-moss leading-none"
                    style={{ fontFamily: "Fraunces, Georgia, serif" }}
                  >
                    {kpi.resolved}
                  </span>
                  <span
                    className="text-xs text-ink/40"
                    style={{ fontFamily: "JetBrains Mono, monospace" }}
                  >
                    건 / {kpi.total}건
                  </span>
                </div>
              </div>
              <div>
                <div
                  className="text-[9px] font-bold tracking-[0.14em] uppercase text-ink/45"
                  style={{ fontFamily: "JetBrains Mono, monospace" }}
                >
                  평균 해결 소요
                </div>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span
                    className="text-3xl font-black text-ink leading-none"
                    style={{ fontFamily: "Fraunces, Georgia, serif" }}
                  >
                    41
                  </span>
                  <span
                    className="text-xs text-ink/40"
                    style={{ fontFamily: "JetBrains Mono, monospace" }}
                  >
                    일 (데모)
                  </span>
                </div>
              </div>
            </div>
            <p
              className="max-w-md text-xs leading-relaxed text-ink/55"
              style={{ wordBreak: "keep-all" }}
            >
              해결된 사각지대는 보도 → 정책 반영 → 현장 변화의 사이클로 추적됩니다.
              실제 운영 시 의회 회의록·예산 데이터와 자동 매칭됩니다 (데모).
            </p>
          </div>

          <div className="mt-5 border-t border-ink/10 pt-4">
            <Link
              href="/article/seoul-medical-gap"
              className="group inline-flex items-center gap-2 text-sm font-medium text-blue-deep"
            >
              <span
                className="rounded-sm bg-blue-deep/10 px-2 py-0.5 text-[9px] font-bold tracking-[0.12em]"
                style={{ fontFamily: "JetBrains Mono, monospace" }}
              >
                솔루션 저널리즘
              </span>
              <span className="group-hover:underline" style={{ wordBreak: "keep-all" }}>
                연계 보도 사례 — 야간 의료 공백 심층 리포트 읽기
              </span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 8) CTA */}
      <section aria-label="바로가기" className="pb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/map"
            className="inline-flex items-center justify-center gap-2 rounded-sm bg-ink px-6 py-3 text-sm font-bold text-paper shadow-ink-sm transition-opacity hover:opacity-85"
          >
            전체 지도 보기
            <span aria-hidden style={{ fontFamily: "JetBrains Mono, monospace" }}>
              →
            </span>
          </Link>
          <Link
            href="/bsi"
            className="inline-flex items-center justify-center gap-2 rounded-sm border border-ink/25 bg-paper px-6 py-3 text-sm font-bold text-ink transition-colors hover:border-gold-leaf hover:text-gold-leaf"
          >
            BSI 방법론
            <span aria-hidden style={{ fontFamily: "JetBrains Mono, monospace" }}>
              →
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Sub-components                                                    */
/* ---------------------------------------------------------------- */

function SectionHeading({
  kicker,
  title,
  note,
}: {
  kicker: string;
  title: string;
  note?: string;
}) {
  return (
    <div className="mb-3">
      <span
        className="text-[9px] font-bold tracking-[0.16em] uppercase"
        style={{ fontFamily: "JetBrains Mono, monospace", color: "#C4873B" }}
      >
        {kicker}
      </span>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2
          className="text-xl sm:text-2xl font-bold text-ink"
          style={{ fontFamily: "Fraunces, Georgia, serif", letterSpacing: "-0.02em" }}
        >
          {title}
        </h2>
        {note && (
          <span
            className="text-[10px] text-ink/40"
            style={{ fontFamily: "JetBrains Mono, monospace" }}
          >
            {note}
          </span>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  suffix,
  accent,
  emphasized = false,
}: {
  label: string;
  value: string;
  suffix: string;
  accent: string;
  emphasized?: boolean;
}) {
  return (
    <div className="bg-paper px-5 py-6 flex flex-col gap-1">
      <div
        className="text-[9px] font-bold tracking-[0.14em] uppercase"
        style={{ fontFamily: "JetBrains Mono, monospace", color: accent }}
      >
        {label}
      </div>
      <div className="flex items-baseline gap-1.5 mt-1">
        <span
          className="text-3xl font-black leading-none"
          style={{
            fontFamily: "Fraunces, Georgia, serif",
            color: emphasized ? accent : "#0A1628",
          }}
        >
          {value}
        </span>
        <span
          className="text-xs text-ink/40"
          style={{ fontFamily: "JetBrains Mono, monospace" }}
        >
          {suffix}
        </span>
      </div>
      <div className="mt-2 h-0.5 rounded-full w-8" style={{ backgroundColor: accent }} />
    </div>
  );
}

function StatusPill({ status }: { status: SpotStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className="inline-flex items-center rounded-sm px-2 py-0.5 text-[10px] font-bold whitespace-nowrap"
      style={{
        fontFamily: "JetBrains Mono, monospace",
        color: meta.color,
        backgroundColor: meta.bg,
      }}
    >
      {status}
    </span>
  );
}

function Th({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`px-3 py-2.5 text-[9px] font-bold tracking-[0.14em] uppercase text-ink/45 ${className}`}
      style={{ fontFamily: "JetBrains Mono, monospace" }}
    >
      {children}
    </th>
  );
}
