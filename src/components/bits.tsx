
// Small shared pieces: status pill, flash message, page header, metric cards, number formats.
import type { CSSProperties, ComponentType, ReactNode } from "react";
import { Check, Clock, Minus, Pause, X } from "lucide-react";
import { Digits, Sparkline } from "@/components/ad/ui";
import { TrendIcon } from "@/components/ad/icons";

// Number formats. en-IN groups as 1,00,000; swap the locale for other markets.
const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const rs = (v: number) => INR.format(Math.round(v));
export const lakh = (v: number) => `₹${(v / 1e5).toFixed(1)} L`;
export const crore = (v: number) => `₹${(v / 1e7).toFixed(2)} Cr`;
export const num = (v: number) => Math.round(v).toLocaleString("en-IN");
export const compact = (v: number) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(1).replace(/\.0$/, "")}k` : `${Math.round(v)}`);
export const pct = (v: number, digits = 1) => `${v.toFixed(digits)}%`;

export type Tone = "done" | "ok" | "warn" | "bad" | "info" | "hold" | "neutral";
// Status words → tone. Add your own words here; anything unknown shows grey.
const KIND: [RegExp, Tone][] = [
  [/^(COMPLETE|COMPLETED|PAID|DONE|DELIVERED|CLOSED|MERGED)$/, "done"],
  [/^(APPROVED|ACTIVE|IN STOCK|QUALIFIED|READY|OK|ON TIME|NOT DUE|HEALTHY|LIVE)$/, "ok"],
  [/^(SPAM|NOT GENUINE|REJECTED|CANCELLED|LOST|FAILED|BLOCKED)$/, "bad"],
  [/^(OVERDUE|LATE|CHECK|ERROR|DOWN)$/, "bad"],
  [/^(ON HOLD|RUSH|PAUSED)$/, "hold"],
  [/^(OPEN|DUE SOON|NEW|UNPAID|AGED|PENDING|DRAFT|IN REVIEW)$/, "warn"],
  [/^(IN PRODUCTION|DISPATCHED|LOADED|SHIPPED|IN PROGRESS|QUOTED|SENT|RUNNING)$/, "info"],
];
const ICON: Record<Tone, typeof Check> = { done: Check, ok: Check, bad: X, warn: Clock, info: Clock, hold: Pause, neutral: Minus };

/** Icon + word + colour, so colour is never the only signal. Takes words like "IN PRODUCTION" or "in-production". */
export function Pill({ value, tone }: { value: string; tone?: Tone }) {
  const raw = value.trim().replace(/[_-]/g, " ").toUpperCase();
  const t = tone ?? KIND.find(([re]) => re.test(raw))?.[1] ?? "neutral";
  const words = raw.toLowerCase();
  const Icon = ICON[t];
  return <span className="pill app-pill" data-tone={t}><Icon size={13} strokeWidth={2.2} />{words.charAt(0).toUpperCase() + words.slice(1)}</span>;
}

/** Message after an action. ok = done, warning = needs a look, error = blocked (announced at once). */
export function Flash({ kind = "ok", children }: { kind?: "ok" | "warning" | "error"; children: ReactNode }) {
  return <p className={`flash ${kind} enter`} role={kind === "error" ? "alert" : "status"} style={{ "--i": 0.5 } as CSSProperties}><span>{children}</span></p>;
}

/** Big page title, a one-line subtitle, and buttons on the right. */
export function PageHead({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-head enter" style={{ "--i": 1 } as CSSProperties}>
      <div className="page-head-text">
        <h1 className="page-title">{title}</h1>
        {sub && <p className="page-sub">{sub}</p>}
      </div>
      {children && <div className="head-actions">{children}</div>}
    </header>
  );
}

export type Metric = {
  label: string;
  /** Shown as written; its digits roll up like a slot machine. */
  value: string;
  note?: string;
  /** Percent change; shows a badge with an arrow. */
  delta?: number;
  /** Colours the badge, note and sparkline. Defaults to delta >= 0. Set false for "bad" figures. */
  good?: boolean;
  spark?: number[];
  Icon?: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
};

/** One metric card: rolling digits, an optional change badge, a note line and a sparkline. */
export function Stat({ m, index }: { m: Metric; index: number }) {
  const good = m.good ?? (m.delta ?? 0) >= 0;
  return (
    <li className="stat enter" style={{ "--i": 2 + index * 0.4 } as CSSProperties}>
      <span className="stat-label">{m.Icon && <m.Icon size={16} strokeWidth={1.7} className="stat-icon" />}{m.label}</span>
      <div className="stat-row">
        <Digits value={m.value} delay={420 + index * 70} className="stat-value" />
        {m.delta !== undefined && (
          <span className="delta" data-good={good}>
            <TrendIcon size={13} strokeWidth={2} down={m.delta < 0} />
            <Digits value={`${m.delta < 0 ? "−" : "+"}${Math.abs(m.delta).toFixed(1)}%`} delay={500 + index * 70} />
          </span>
        )}
      </div>
      {m.note && <p className="stat-note" data-good={good}>{m.note}</p>}
      {m.spark && <Sparkline data={m.spark} tone={good ? "good" : "bad"} />}
    </li>
  );
}

/** A row of metric cards: 4 across on desktop, 2 on phones. Pass className="five" for 5. */
export const Stats = ({ items, className = "" }: { items: Metric[]; className?: string }) => (
  <ul className={`stats ${className}`.trim()} aria-label="Key numbers">{items.map((m, i) => <Stat key={m.label} m={m} index={i} />)}</ul>
);

/** Round initials badge in a colour, for people, customers and ranked rows. */
export const Badge = ({ text, color = "var(--accent)", size = 32 }: { text: string; color?: string; size?: number }) => (
  <span className="app-badge-round" style={{ background: color, width: size, height: size, fontSize: size * 0.34 } as CSSProperties} aria-hidden="true">
    {text.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
  </span>
);
