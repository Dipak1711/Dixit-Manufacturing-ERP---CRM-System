import { createPortal } from "react-dom";
import { useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ComponentType, type ReactNode, type SelectHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ArrowLeft, Check, Clock, Inbox, Minus, Pause, X } from "lucide-react";
import { SubPageCtx } from "./Layout";
import { Digits, Segmented } from "./ad/ui";
import { SearchIcon } from "./ad/icons";
import { cn } from "../lib/utils";
import { useI18n } from "../lib/i18n";

// Shared screen pieces in the ObsidianUI analytics-dashboard look (classes from ad.css / app.css).
// The props are unchanged from the earlier kit, so every page keeps working as written.

type Icon = ComponentType<{ className?: string; size?: number; strokeWidth?: number }>;

/** Scrolls the page area (the frame scrolls inside .main-scroll, not the window). */
const scrollPageTop = () => document.querySelector(".main-scroll")?.scrollTo({ top: 0 });

/* ---------- Page header: big title, one-line description, actions on the right ---------- */
export function PageHeader({ title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  const { t } = useI18n();
  return (
    <header className="page-head enter" style={{ "--i": 1 } as CSSProperties}>
      <div className="page-head-text">
        <h1 className="page-title">{t(title)}</h1>
        {description && <p className="page-sub">{description}</p>}
      </div>
      {actions && <div className="head-actions">{actions}</div>}
    </header>
  );
}

/* ---------- Buttons ---------- */
type BtnVariant = "primary" | "outline" | "ghost" | "danger" | "success" | "teal";
const btnCls: Record<BtnVariant, string> = {
  primary: "btn btn-primary", teal: "btn btn-primary", success: "btn btn-primary",
  danger: "btn btn-danger", outline: "btn", ghost: "btn btn-quiet",
};
export function Button({ variant = "primary", size = "md", icon: I, className, children, ...p }:
  { variant?: BtnVariant; size?: "sm" | "md"; icon?: Icon } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} className={cn(btnCls[variant], "press", size === "sm" && "btn-sm", className)}>
      {I && <I size={size === "sm" ? 14 : 15} strokeWidth={1.9} />}
      {children}
    </button>
  );
}

/* ---------- Cards ---------- */
export function Card({ title, subtitle, action, children, className, pad = true }: { title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  const { t } = useI18n();
  return (
    <section className={cn("card app-card min-w-0", pad && "pad", className)}>
      {(title || action) && (
        <header className={cn("card-head", !pad && "card-head-pad")}>
          <div className="min-w-0">
            <h2 className="card-title">{title && t(title)}</h2>
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

type Tone = "blue" | "teal" | "amber" | "red" | "violet" | "green" | "slate";
/** Soft tinted chips, built from the status colours so they follow light and dark mode. */
export const tones: Record<Tone, string> = {
  blue: "bg-info-soft text-info",
  teal: "bg-primary-soft text-primary",
  amber: "bg-warning-soft text-warning",
  red: "bg-danger-soft text-danger",
  violet: "bg-violet-soft text-violet",
  green: "bg-success-soft text-success",
  slate: "bg-muted text-muted-foreground",
};

/** One metric card: rolling digits, label with icon, and a note line. Clickable when it leads somewhere. */
export function StatCard({ icon: I, label, value, sub, onClick }: { icon: Icon; label: string; value: string; sub?: string; tone?: Tone; onClick?: () => void }) {
  const { t } = useI18n();
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} className={cn("stat app-stat", onClick && "app-stat-link press")}>
      <span className="stat-label"><I size={16} strokeWidth={1.7} className="stat-icon" />{t(label)}</span>
      <div className="stat-row"><Digits value={value} delay={420} className="stat-value" /></div>
      {sub && <p className="stat-note">{sub}</p>}
    </Tag>
  );
}

/* ---------- Status pills: icon + word + colour, never colour alone ---------- */
const statusTone: Record<string, Tone> = {
  Draft: "slate", Sent: "blue", Approved: "green", Converted: "teal", Expired: "slate", Rejected: "red",
  New: "blue", "In Production": "violet", "Ready to Dispatch": "amber", Dispatched: "teal", Delivered: "green",
  Ordered: "blue", "Partially Received": "amber", Received: "green",
  Open: "red", "In Progress": "amber", Resolved: "green", High: "red", Medium: "amber", Low: "slate",
  Present: "green", "Half Day": "amber", Absent: "red", Leave: "violet",
  Active: "green", Idle: "amber", Offline: "slate",
  "Pending approval": "amber", "Not required": "slate", Pending: "amber", Issued: "green",
  IN: "green", OUT: "red", ASSEMBLY: "violet",
  Design: "violet", Cutting: "blue", Fabrication: "blue", Assembly: "amber", Testing: "amber", Ready: "green",
  "Live demo": "green", Preview: "amber", "Awaiting client": "slate", Planned: "slate",
  Fixed: "blue", "Piece-rate": "teal", Dealer: "violet", Quotation: "blue", Direct: "slate",
  "In stock": "green", "Low stock": "amber", "Out of stock": "red",
};
const pillTone: Record<Tone, string> = { green: "ok", teal: "done", blue: "info", amber: "warn", red: "bad", violet: "hold", slate: "neutral" };
const pillIcon: Record<Tone, typeof Check> = { green: Check, teal: Check, blue: Clock, amber: Clock, red: X, violet: Pause, slate: Minus };
export function Badge({ children, tone }: { children: string; tone?: Tone; dot?: boolean }) {
  const { t } = useI18n();
  const tn = tone ?? statusTone[children] ?? "slate";
  const I = pillIcon[tn];
  return <span className="pill app-pill" data-tone={pillTone[tn]}><I size={13} strokeWidth={2.2} />{t(children)}</span>;
}

/* ---------- Form controls ---------- */
export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  const { t } = useI18n();
  return (
    <label className={cn("field", className)}>
      <span className="field-label">{t(label)}</span>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn("app-input", className)} />;
export const Select = ({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cn("app-input app-select", className)}>{children}</select>;
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cn("app-input app-textarea", className)} />;

export function SearchBox({ value, onChange, placeholder = "Search…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const { t } = useI18n();
  return (
    <label className="search app-search">
      <SearchIcon size={15} className="search-icon" />
      <span className="sr-only">{t(placeholder)}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={t(placeholder)} />
    </label>
  );
}

/** Sliding segmented tabs; a count shows after the label. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  const { t } = useI18n();
  const options = tabs.map((x) => ({ id: x.id, label: <>{t(x.label)}{x.count !== undefined && <span className="seg-count">{x.count}</span>}</> }));
  return <Segmented label="Sections" options={options} value={value} onChange={onChange} className="app-tabs" />;
}

/* ---------- Empty state: say what to do next ---------- */
export function Empty({ title, hint, action, icon: I = Inbox }: { title: string; hint?: string; action?: ReactNode; icon?: Icon }) {
  return (
    <div className="app-empty">
      <span className="app-empty-icon"><I size={20} strokeWidth={1.7} /></span>
      <p className="app-empty-title">{title}</p>
      {hint && <p className="app-empty-hint">{hint}</p>}
      {action && <div className="btn-row">{action}</div>}
    </div>
  );
}

/* ---------- Data table: search + optional filter + empty state ---------- */
export interface Col<T> { key: string; label: string; render?: (r: T) => ReactNode; align?: "right"; hideOnMobile?: boolean; sort?: (r: T) => string | number }
export function DataTable<T>({ rows, cols, searchText, filters, onRow, emptyTitle, emptyHint, emptyAction, toolbar, rowKey }: {
  rows: T[]; cols: Col<T>[]; searchText: (r: T) => string; onRow?: (r: T) => void; rowKey: (r: T) => string;
  filters?: { label: string; options: string[]; get: (r: T) => string }[]; toolbar?: ReactNode;
  emptyTitle: string; emptyHint?: string; emptyAction?: ReactNode;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const out = useMemo(() => {
    let r = rows.filter((x) => (!q || searchText(x).toLowerCase().includes(q.toLowerCase())) &&
      (filters ?? []).every((fl) => !f[fl.label] || f[fl.label] === "All" || fl.get(x) === f[fl.label]));
    const c = cols.find((x) => x.key === sort?.key);
    if (c?.sort && sort) r = [...r].sort((a, b) => (c.sort!(a) > c.sort!(b) ? 1 : -1) * sort.dir);
    return r;
  }, [rows, q, f, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="app-dt">
      <div className="toolbar app-dt-bar">
        <SearchBox value={q} onChange={setQ} />
        {filters?.map((fl) => (
          <Select key={fl.label} value={f[fl.label] ?? "All"} onChange={(e) => setF({ ...f, [fl.label]: e.target.value })} className="app-dt-filter" aria-label={fl.label}>
            {["All", ...fl.options].map((o) => <option key={o} value={o}>{o === "All" ? `${t(fl.label)}: ${t("All")}` : t(o)}</option>)}
          </Select>
        ))}
        {toolbar}
      </div>
      {out.length === 0 ? (
        <div className="card"><Empty title={rows.length === 0 ? emptyTitle : "No matching records"} hint={rows.length === 0 ? emptyHint : "Try clearing the search or filters."} action={rows.length === 0 ? emptyAction : undefined} /></div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {cols.map((c) => (
                  <th key={c.key} onClick={() => c.sort && setSort({ key: c.key, dir: sort?.key === c.key ? (-sort.dir as 1 | -1) : 1 })}
                    aria-sort={sort?.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
                    className={cn(c.align === "right" && "num", c.hideOnMobile && "hide-sm", c.sort && "th-sort")}>
                    {t(c.label)}{sort?.key === c.key && (sort.dir === 1 ? " ↑" : " ↓")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {out.map((r) => (
                <tr key={rowKey(r)} onClick={() => onRow?.(r)} className={cn(onRow && "row-link")}>
                  {cols.map((c) => (
                    <td key={c.key} className={cn(c.align === "right" && "num", c.hideOnMobile && "hide-sm")}>
                      {c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="app-dt-count">{out.length} of {rows.length}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Full-page view (replaces the list while open; browser Back returns to it) ---------- */
export function Drawer({ open, onClose, title, subtitle, children, footer, wide }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const { t } = useI18n();
  const { setOpen, slot } = useContext(SubPageCtx);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    setOpen(true);
    scrollPageTop();
    if (!history.state?.sub) history.pushState({ ...history.state, sub: 1 }, "");
    const pop = () => closeRef.current();
    const key = (e: KeyboardEvent) => e.key === "Escape" && (history.state?.sub ? history.back() : closeRef.current());
    window.addEventListener("popstate", pop);
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("popstate", pop); window.removeEventListener("keydown", key); setOpen(false); };
  }, [open, setOpen]);
  if (!open || !slot) return null;
  const back = () => (history.state?.sub ? history.back() : onClose());
  return createPortal(
    <div className="app-sub" style={{ maxWidth: wide ? 980 : 760 }}>
      <button type="button" onClick={back} className="btn btn-quiet btn-sm press app-back enter" style={{ "--i": 0.5 } as CSSProperties}><ArrowLeft size={15} /> Back</button>
      <header className="page-head enter" style={{ "--i": 1 } as CSSProperties}>
        <div className="page-head-text">
          <h1 className="page-title">{t(title)}</h1>
          {subtitle && <p className="page-sub">{subtitle}</p>}
        </div>
      </header>
      <div className="card pad enter" style={{ "--i": 2 } as CSSProperties}>{children}</div>
      {footer && <div className="app-sub-foot enter" style={{ "--i": 2.5 } as CSSProperties}>{footer}</div>}
    </div>,
    slot,
  );
}

export function Progress({ value, tone = "blue" }: { value: number; tone?: "blue" | "teal" | "green" | "amber" }) {
  const c = { blue: "var(--accent)", teal: "var(--accent)", green: "var(--ok)", amber: "var(--warn)" }[tone];
  return <div className="progress app-progress"><i style={{ width: `${Math.min(100, value)}%`, background: c }} /></div>;
}

const avatarColor: Record<Tone, string> = { blue: "#4c9bff", teal: "#10b981", amber: "#f2b54a", red: "#f07a6a", violet: "#9d8df5", green: "#16a34a", slate: "#71717a" };
export function Avatar({ name, size = 36, tone = "blue" }: { name: string; size?: number; tone?: Tone }) {
  const ini = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span className="app-badge-round" style={{ width: size, height: size, fontSize: size * 0.34, background: avatarColor[tone] }} aria-hidden="true">{ini}</span>;
}

/** Marks a screen or action as running on demo data only. */
export function DemoNote({ children }: { children: ReactNode }) {
  return <p className="flash warning app-demo-note"><span><b>Demo: </b>{children}</span></p>;
}

export function Kv({ k, v }: { k: string; v: ReactNode }) {
  return <div className="app-kv"><div className="app-kv-k">{k}</div><div className="app-kv-v">{v}</div></div>;
}
