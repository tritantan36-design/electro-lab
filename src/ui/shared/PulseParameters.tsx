import type { PulseConfig } from "@/src/types/domain";
import { pulseMetrics, pulseNumber, pulseSummary, pulseMetricNumber } from "@/src/features/experiments/pulse";
import { formatCompact, formatNumber } from "@/src/utils/format";

function tick(value: number) { return value !== 0 && (Math.abs(value) >= 1e5 || Math.abs(value) < 1e-4) ? value.toExponential(2) : formatCompact(value, 4); }
export function PulseParameters({ config }: { config: PulseConfig }) {
  const metrics = pulseMetrics(config), fraction = config.reductionDurationS / metrics.periodSeconds;
  const scale = Math.max(Math.abs(config.reductionPotentialV), Math.abs(config.recoveryPotentialV), 1);
  const a = config.reductionPotentialV / scale, b = config.recoveryPotentialV / scale;
  const y = (v: number) => a === b ? 53 : 18 + (Math.max(a, b) - v) / Math.abs(a - b) * 64;
  const r = y(a), o = y(b), left = 76, half = 105;
  const points = [[left, r], [left + half * fraction, r], [left + half * fraction, o], [left + half, o], [left + half, r], [left + half + half * fraction, r], [left + half + half * fraction, o], [left + half * 2, o], [left + half * 2, r]].map(pair => pair.join(",")).join(" ");
  return <section className="pulse-parameters" aria-label="脉冲参数">
    <div className="pulse-stage-values"><div><span>还原阶段</span><strong>{pulseNumber(config.reductionPotentialV)} V</strong><strong>{pulseNumber(config.reductionDurationS)} s</strong></div><div><span>恢复/氧化阶段</span><strong>{pulseNumber(config.recoveryPotentialV)} V</strong><strong>{pulseNumber(config.recoveryDurationS)} s</strong></div></div>
    <svg viewBox="0 0 302 116" role="img" aria-label={`理想设定波形（非实测）：${pulseSummary(config)}；周期 ${metrics.periodSeconds} s；横向长度按设定阶段时长比例绘制`}>
      <line x1={left} y1="94" x2="286" y2="94" className="pulse-axis" />
      <polyline points={points} className="pulse-wave" vectorEffect="non-scaling-stroke" />
      <text x="69" y={r + 4} textAnchor="end">{tick(config.reductionPotentialV)} V</text>
      {a !== b ? <text x="69" y={o + 4} textAnchor="end">{tick(config.recoveryPotentialV)} V</text> : null}
      <text x={left + half / 2} y="110" textAnchor="middle">{tick(metrics.periodSeconds)} s / 周期</text>
    </svg>
    <p className="muted-copy">理想设定波形，非实测曲线</p>
    <div className="detail-list pulse-metrics"><span>设定周期</span><strong>{pulseMetricNumber(metrics.periodSeconds)} s</strong><span>设定还原占空比</span><strong>{formatNumber(metrics.reductionDutyPercent, 2)}%</strong></div>
  </section>;
}
