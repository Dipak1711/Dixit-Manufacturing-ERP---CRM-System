
// Charts in the ObsidianUI analytics-dashboard style. Plain SVG and CSS, no chart library.
// Every chart animates in on mount (bars grow, lines draw, rings sweep, numbers roll) and skips motion with reduced motion.
// See references/charts.md for when to use each one.
import { useId, type CSSProperties, type ReactNode } from "react";
import { Digits } from "@/components/ad/ui";
import { Badge } from "@/components/bits";

export type Series = { name: string; color: string; values: number[] };

/** A round axis maximum (1, 2, 2.5, 5 × 10ⁿ steps) so gridlines land on tidy numbers. */
export function niceCeil(n: number) {
  if (!(n > 0)) return 1;
  const mag = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => n <= s * 4) ?? mag * 10;
  return Math.ceil(n / step) * step;
}

/** First and last points align their tooltip to the inside, so it never runs off the chart (or the phone screen). */
const edge = (i: number, n: number) => (n > 2 && i === 0 ? " tip-at-start" : n > 2 && i === n - 1 ? " tip-at-end" : "");

/* ---------- Columns: one bar per label, a stacked segment per series ---------- */

/** Vertical bars. One series = plain columns; several = stacked. `fmt` writes axis values and tooltips. */
export function StackedBars({ labels, series, fmt, name }: { labels: string[]; series: Series[]; fmt: (v: number) => string; name: string }) {
  const totals = labels.map((_, i) => series.reduce((a, s) => a + (s.values[i] ?? 0), 0));
  const ceil = niceCeil(Math.max(0, ...totals));
  return (
    <figure className="chart" role="img" aria-label={`${name}: ${labels.map((l, i) => `${l} ${fmt(totals[i])}`).join(", ")}`}>
      <div className="chart-grid" aria-hidden="true">
        {[1, 0.5, 0].map((f) => <span key={f} data-value={f ? fmt(ceil * f) : "0"} />)}
      </div>
      <ol className="chart-cols" aria-hidden="true" style={{ "--cols": Math.max(1, labels.length) } as CSSProperties}>
        {labels.map((label, i) => (
          <li key={label} className="chart-col" style={{ "--col": i } as CSSProperties}>
            <div className={`bar-wrap has-tip tip-top${edge(i, labels.length)}`} data-tip={`${label} · ${fmt(totals[i])}`} style={{ height: `${(totals[i] / ceil) * 100}%` }}>
              <div className="bar">
                {series.map((s) => (s.values[i] ? <span key={s.name} className="bar-seg" style={{ flexGrow: s.values[i], "--c": s.color } as CSSProperties} /> : null))}
              </div>
            </div>
            <span className="chart-label">{label}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Colour key for multi-series charts. Put it in the card header. */
export const Legend = ({ series }: { series: { name: string; color: string }[] }) => (
  <ul className="legend" aria-label="Legend">
    {series.map((s) => <li key={s.name}><i style={{ "--c": s.color } as CSSProperties} aria-hidden="true" />{s.name}</li>)}
  </ul>
);

/* ---------- Area / line: a trend over time, one or more series ---------- */

function smooth(pts: [number, number][]) {
  // Quadratic smoothing through segment midpoints keeps the line soft without overshoot.
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += ` Q ${pts[i][0]} ${pts[i][1]} ${mx} ${my}`;
  }
  const last = pts[pts.length - 1];
  return `${d} T ${last[0]} ${last[1]}`;
}

/** Lines over time with a soft fill under each. `area={false}` for plain lines when series overlap a lot. */
export function AreaChart({ labels, series, fmt, name, area = true }: { labels: string[]; series: Series[]; fmt: (v: number) => string; name: string; area?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const n = labels.length;
  const ceil = niceCeil(Math.max(0, ...series.flatMap((s) => s.values)));
  const W = Math.max(1, n - 1) * 100, H = 100;
  const at = (i: number, v: number): [number, number] => [n > 1 ? i * 100 : W / 2, H - (v / ceil) * H];
  return (
    <figure className="chart area-chart" role="img"
      aria-label={`${name}: ${series.map((s) => `${s.name} ${labels.map((l, i) => `${l} ${fmt(s.values[i] ?? 0)}`).join(", ")}`).join("; ")}`}>
      <div className="chart-grid" aria-hidden="true">
        {[1, 0.5, 0].map((f) => <span key={f} data-value={f ? fmt(ceil * f) : "0"} />)}
      </div>
      <svg className="area-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          {series.map((s, k) => (
            <linearGradient key={k} id={`${uid}-${k}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={s.color} stopOpacity="0.26" />
              <stop offset="1" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {series.map((s, k) => {
          if (n < 2) return null;
          const line = smooth(s.values.map((v, i) => at(i, v)));
          return (
            <g key={s.name}>
              {area && <path className="area-fill" d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={`url(#${uid}-${k})`} />}
              <path className="area-line" d={line} pathLength={1} fill="none" stroke={s.color} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
      </svg>
      <div className="area-x" aria-hidden="true">
        {labels.map((l, i) => {
          const tip = `${l} · ${series.map((s) => (series.length > 1 ? `${s.name} ${fmt(s.values[i] ?? 0)}` : fmt(s.values[i] ?? 0))).join(" · ")}`;
          const pos = n > 1 ? (i / (n - 1)) * 100 : 50, half = n > 1 ? 50 / (n - 1) : 50;
          // Hover strip around each point, clamped so the first and last never stick out of the chart.
          const from = Math.max(0, pos - half), to = Math.min(100, pos + half);
          return (
            <span key={l}>
              <span className={`area-hit has-tip tip-top${edge(i, n)}`} data-tip={tip} style={{ left: `${from}%`, width: `${to - from}%` }} />
              <span className="chart-label area-label" style={{ left: `${pos}%` }}>{l}</span>
            </span>
          );
        })}
      </div>
    </figure>
  );
}

/* ---------- Donut: parts of one whole (3–6 parts) ---------- */

export type Slice = { name: string; value: number; color: string };

/** Ring split into parts, total in the middle, a legend with values and shares beside it. */
export function Donut({ slices, fmt, name, center }: { slices: Slice[]; fmt: (v: number) => string; name: string; center?: { label: string; value?: string } }) {
  const total = slices.reduce((a, s) => a + Math.max(0, s.value), 0);
  const shares = slices.map((s) => (total ? (Math.max(0, s.value) / total) * 100 : 0));
  const starts = shares.map((_, i) => shares.slice(0, i).reduce((a, v) => a + v, 0));
  return (
    <figure className="donut" role="img" aria-label={`${name}: ${slices.map((s) => `${s.name} ${fmt(s.value)}`).join(", ")}, total ${fmt(total)}`}>
      <div className="donut-ring">
        <svg viewBox="0 0 42 42" aria-hidden="true">
          <circle className="donut-track" cx="21" cy="21" r="15.9155" fill="none" strokeWidth="5" />
          {slices.map((s, i) => {
            // 0.6 gap between slices; tiny slices still show as a sliver. Offset 25 starts the ring at 12 o'clock.
            const len = Math.max(0.4, shares[i] - (slices.length > 1 ? 0.6 : 0));
            return <circle key={s.name} className="donut-seg" cx="21" cy="21" r="15.9155" fill="none" stroke={s.color} strokeWidth="5"
              strokeDasharray={`${len} ${100 - len}`} strokeDashoffset={25 - starts[i]} style={{ "--i": i } as CSSProperties} />;
          })}
        </svg>
        <div className="donut-center" aria-hidden="true">
          <Digits value={center?.value ?? fmt(total)} delay={500} className="donut-total" />
          <span>{center?.label ?? "Total"}</span>
        </div>
      </div>
      <ul className="donut-legend" aria-hidden="true">
        {slices.map((s) => (
          <li key={s.name}>
            <i style={{ background: s.color }} />
            <span className="donut-name">{s.name}</span>
            <span className="donut-val">{fmt(s.value)}</span>
            <span className="donut-pct">{total ? `${Math.round((s.value / total) * 100)}%` : "—"}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/* ---------- Ranked rows: who or what leads, with a share bar ---------- */

export type Row = { key: string; badge?: ReactNode; name: string; count: string; share: number; color: string; meta?: ReactNode; aside?: ReactNode };

/** Ranked list: badge, name and figure, a share bar that fills in, and an optional meta line. `share` is 0–1. */
export function Leaders({ rows }: { rows: Row[] }) {
  return (
    <ol className="leaders">
      {rows.map((r, i) => (
        <li key={r.key} className="leader" style={{ "--row": i, "--c": r.color } as CSSProperties}>
          {typeof r.badge === "string" || r.badge === undefined ? <Badge text={(r.badge as string) ?? r.name} color={r.color} /> : <span className="app-badge-round" style={{ background: r.color }} aria-hidden="true">{r.badge}</span>}
          <div className="leader-main">
            <div className="leader-line">
              <span className="leader-name">{r.name}</span>
              <span className="leader-count"><Digits value={r.count} delay={560 + i * 80} /></span>
            </div>
            <div className="share" aria-hidden="true"><span className="share-fill" style={{ "--share": Math.max(0.02, Math.min(1, r.share)) } as CSSProperties} /></div>
            {(r.meta || r.aside) && <div className="leader-meta">{r.meta}{r.aside && <span className="leader-pct">{r.aside}</span>}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Meter: progress toward a target or capacity ---------- */

/** A labelled bar toward a maximum, with an optional target tick. Turns amber past `warnAt` and red past `badAt` (shares 0–1). */
export function Meter({ label, value, max, fmt, target, warnAt, badAt, note }: {
  label: string; value: number; max: number; fmt: (v: number) => string; target?: number; warnAt?: number; badAt?: number; note?: ReactNode;
}) {
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const tone = badAt !== undefined && share >= badAt ? "bad" : warnAt !== undefined && share >= warnAt ? "warn" : "ok";
  return (
    <div className="meter" data-tone={tone}>
      <div className="meter-head">
        <span className="meter-label">{label}</span>
        <span className="meter-value"><Digits value={fmt(value)} delay={480} /> <small>of {fmt(max)}</small></span>
      </div>
      <div className="meter-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${fmt(value)} of ${fmt(max)}`}>
        <span className="meter-fill" style={{ "--share": share } as CSSProperties} />
        {target !== undefined && max > 0 && <span className="meter-target" style={{ left: `${Math.min(100, (target / max) * 100)}%` }} title={`Target ${fmt(target)}`} />}
      </div>
      {note && <p className="meter-note">{note}</p>}
    </div>
  );
}
