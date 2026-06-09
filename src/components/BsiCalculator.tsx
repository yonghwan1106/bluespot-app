"use client";

import { useState, type ChangeEvent } from "react";
import { BsiBadge } from "@/components/BsiBadge";

type MetricKey =
  | "demand"
  | "supplyGap"
  | "existing"
  | "reportDensity"
  | "aiConfidence";

type MetricValues = Record<MetricKey, number>;

interface MetricDef {
  key: MetricKey;
  symbol: string;
  label: string;
  weight: number;
  penalty: boolean;
}

const METRICS: MetricDef[] = [
  { key: "demand",        symbol: "w1", label: "수요 강도",            weight: 0.325, penalty: false },
  { key: "supplyGap",     symbol: "w2", label: "공급 격차",            weight: 0.275, penalty: false },
  { key: "existing",      symbol: "w3", label: "기존 서비스 커버리지", weight: 0.175, penalty: true },
  { key: "reportDensity", symbol: "w4", label: "시민 제보 밀도",       weight: 0.175, penalty: false },
  { key: "aiConfidence",  symbol: "w5", label: "AI 신뢰도",            weight: 0.125, penalty: false },
];

interface Preset {
  name: string;
  values: MetricValues;
}

const PRESETS: Preset[] = [
  {
    name: "야간 소아응급 (화성 봉담)",
    values: { demand: 85, supplyGap: 92, existing: 15, reportDensity: 78, aiConfidence: 90 },
  },
  {
    name: "교통 사각 (인천 강화)",
    values: { demand: 75, supplyGap: 88, existing: 22, reportDensity: 65, aiConfidence: 85 },
  },
  {
    name: "서비스 과밀 (수원 광교)",
    values: { demand: 60, supplyGap: 30, existing: 85, reportDensity: 20, aiConfidence: 80 },
  },
];

function computeBsi(v: MetricValues): number {
  const raw = METRICS.reduce(
    (sum, m) => sum + (m.penalty ? -1 : 1) * m.weight * v[m.key],
    0,
  );
  return Math.round(Math.min(95, Math.max(0, raw)));
}

/** BsiBadge.tsx 의 bsiLevelEditorial 등급 체계와 동일한 5단계 컷오프 */
function bsiGrade(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "심각", color: "#B91C1C" }; // ruby
  if (score >= 60) return { label: "주의", color: "#C4873B" }; // gold-leaf
  if (score >= 40) return { label: "관찰", color: "#A16207" }; // 노랑 계열
  if (score >= 20) return { label: "양호", color: "#166534" }; // moss
  return { label: "안정", color: "#065F46" };
}

export function BsiCalculator() {
  const [values, setValues] = useState<MetricValues>(PRESETS[0].values);
  const [activePreset, setActivePreset] = useState<number | null>(0);

  const bsi = computeBsi(values);
  const grade = bsiGrade(bsi);

  const handleSlider =
    (key: MetricKey) => (e: ChangeEvent<HTMLInputElement>) => {
      const next = Number(e.target.value);
      setActivePreset(null);
      setValues((prev) => ({ ...prev, [key]: next }));
    };

  const applyPreset = (idx: number) => {
    setValues({ ...PRESETS[idx].values });
    setActivePreset(idx);
  };

  return (
    <div
      className="rounded-sm border overflow-hidden shadow-ink-sm"
      style={{ borderColor: "rgba(196,135,59,0.25)" }}
    >
      {/* Preset row */}
      <div
        className="px-5 py-4 border-b bg-paper-warm flex flex-wrap items-center gap-2"
        style={{ borderColor: "rgba(196,135,59,0.2)" }}
      >
        <span className="font-mono text-[9px] font-bold tracking-[0.14em] uppercase text-gold-leaf mr-1">
          사례 프리셋
        </span>
        {PRESETS.map((p, idx) => (
          <button
            key={p.name}
            type="button"
            onClick={() => applyPreset(idx)}
            className={`font-mono text-[11px] px-3 py-1.5 rounded-sm border transition-colors ${
              activePreset === idx
                ? "bg-ink text-paper border-ink"
                : "bg-paper text-ink/65 hover:text-ink hover:border-gold-leaf"
            }`}
            style={
              activePreset === idx
                ? undefined
                : { borderColor: "rgba(196,135,59,0.35)" }
            }
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-[1.4fr_1fr]">
        {/* Sliders */}
        <div className="bg-paper p-5 sm:p-6 space-y-5">
          {METRICS.map((m) => {
            const contribution = (m.penalty ? -1 : 1) * m.weight * values[m.key];
            const accent = m.penalty ? "#B91C1C" : "#C4873B";
            return (
              <div key={m.key}>
                <div className="flex items-baseline justify-between mb-1.5">
                  <label
                    htmlFor={`bsi-${m.key}`}
                    className="text-sm font-medium text-ink"
                    style={{ wordBreak: "keep-all" }}
                  >
                    {m.label}
                    <span className="font-mono text-[10px] text-ink/40 ml-2">
                      {m.symbol}={m.weight.toFixed(3)}
                      {m.penalty ? " (페널티)" : ""}
                    </span>
                  </label>
                  <span className="font-mono text-xs text-ink/70 tabular-nums">
                    {values[m.key]}
                    <span
                      className="ml-2 text-[10px]"
                      style={{ color: accent }}
                    >
                      {contribution >= 0 ? "+" : "−"}
                      {Math.abs(contribution).toFixed(1)}
                    </span>
                  </span>
                </div>
                <input
                  id={`bsi-${m.key}`}
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={values[m.key]}
                  onChange={handleSlider(m.key)}
                  className="w-full h-1.5 cursor-pointer"
                  style={{ accentColor: accent }}
                />
              </div>
            );
          })}

          <p className="font-mono text-[10px] text-ink/40 pt-1 border-t border-gold-leaf/20">
            가중치 중앙값 고정 · BSI = w1·수요 + w2·공급격차 − w3·기존서비스 +
            w4·제보밀도 + w5·AI신뢰도 (0~95 클램프)
          </p>
        </div>

        {/* Result panel */}
        <div
          className="p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-4"
          style={{ backgroundColor: "#0A1628" }}
        >
          <span className="font-mono text-[9px] tracking-[0.25em] uppercase text-gold-leaf">
            BlindSpot Index
          </span>
          <div className="flex items-baseline gap-2">
            <span
              className="font-display text-6xl sm:text-7xl font-black leading-none tabular-nums"
              style={{ color: grade.color, letterSpacing: "-0.04em" }}
            >
              {bsi}
            </span>
            <span className="font-mono text-sm text-paper/35">/ 95</span>
          </div>

          {/* Scale bar */}
          <div className="w-full max-w-[220px]">
            <div className="relative h-1.5 rounded-full overflow-hidden flex">
              <span className="h-full" style={{ width: "21.05%", backgroundColor: "#166534" }} />
              <span className="h-full" style={{ width: "21.05%", backgroundColor: "#84CC16" }} />
              <span className="h-full" style={{ width: "21.05%", backgroundColor: "#FCD34D" }} />
              <span className="h-full" style={{ width: "21.05%", backgroundColor: "#C4873B" }} />
              <span className="h-full" style={{ width: "15.8%", backgroundColor: "#B91C1C" }} />
              <span
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full border-2"
                style={{
                  left: `${(bsi / 95) * 100}%`,
                  backgroundColor: grade.color,
                  borderColor: "#FBF7F0",
                }}
              />
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[8px] text-paper/30">
              <span>0</span>
              <span>20</span>
              <span>40</span>
              <span>60</span>
              <span>80</span>
              <span>95</span>
            </div>
          </div>

          <BsiBadge score={bsi} size="lg" />

          <p
            className="text-[11px] text-paper/45 leading-relaxed max-w-[240px]"
            style={{ wordBreak: "keep-all" }}
          >
            {grade.label === "심각" &&
              "즉시 보도·정책 협업 대상. 솔루션 저널리즘 우선 큐에 배정됩니다."}
            {grade.label === "주의" &&
              "추가 제보 수집과 교차검증을 강화하는 구간입니다."}
            {grade.label === "관찰" &&
              "추세 모니터링 구간. 제보 밀도 변화를 추적합니다."}
            {(grade.label === "양호" || grade.label === "안정") &&
              "서비스 커버리지가 수요를 상회하는 구간입니다."}
          </p>
        </div>
      </div>
    </div>
  );
}
