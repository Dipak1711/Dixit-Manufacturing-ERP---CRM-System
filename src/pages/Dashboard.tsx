import type { CSSProperties, ComponentType } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, Boxes, Camera, ClipboardCheck, Factory, FileText, Mic, Package, ShoppingCart, Store, TrendingUp, Truck, User, Users, UserCheck, MessageSquareWarning } from "lucide-react";
import { Badge, Button, PageHeader, Progress } from "../components/ui";
import { Digits, Sparkline } from "../components/ad/ui";
import { AreaChart, Donut, Leaders, Legend, Meter } from "../components/charts";
import { useStore } from "../store";
import { useI18n } from "../lib/i18n";
import { inr, inrShort, fmtDate, TODAY } from "../lib/utils";
import * as S from "../data/seed";

const ICONS: Record<string, typeof Package> = { pkg: Package, store: Store, cam: Camera, file: FileText, mic: Mic, user: User, truck: Truck };
const PALETTE = ["#10b981", "#4c9bff", "#9d8df5", "#f2b54a", "#f07a6a"];
const i = (n: number) => ({ "--i": n }) as CSSProperties;

type Kpi = { label: string; value: string; note?: string; to?: string; spark?: number[]; bad?: boolean; Icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }> };

/** Metric card in the dashboard look; the whole card links to its screen. */
function Kpis({ items }: { items: Kpi[] }) {
  const nav = useNavigate();
  const { t } = useI18n();
  return (
    <ul className="stats app-stats-8 enter" style={i(2)} aria-label="Key numbers">
      {items.map((m, k) => (
        <li key={m.label} className={`stat${m.to ? " app-stat-link press" : ""}`} onClick={m.to ? () => nav(m.to!) : undefined}>
          <span className="stat-label"><m.Icon size={16} strokeWidth={1.7} className="stat-icon" />
            {m.to ? <Link to={m.to} onClick={(e) => e.stopPropagation()}>{t(m.label)}</Link> : t(m.label)}</span>
          <div className="stat-row"><Digits value={m.value} delay={420 + k * 60} className="stat-value" /></div>
          {m.note && <p className="stat-note" data-good={!m.bad}>{m.note}</p>}
          {m.spark && <Sparkline data={m.spark} tone="good" />}
        </li>
      ))}
    </ul>
  );
}

export default function Dashboard() {
  const { role } = useStore();
  return role === "Employee" ? <EmployeeHome /> : <OfficeHome />;
}

function OfficeHome() {
  const s = useStore();
  const { t } = useI18n();
  const nav = useNavigate();
  const seedSO = new Set(S.salesOrders.map((x) => x.id));
  const seedPO = new Set(S.purchaseOrders.map((x) => x.id));
  const newSales = s.salesOrders.filter((x) => !seedSO.has(x.id)).reduce((a, x) => a + x.total, 0);
  const newPurch = s.purchaseOrders.filter((x) => !seedPO.has(x.id)).reduce((a, p) => a + p.lines.reduce((b, l) => b + l.qty * l.rate, 0), 0);
  const sales = S.monthlySales.reduce((a, m) => a + m.sales, 0) * 1e5 + newSales;
  const purch = S.monthlySales.reduce((a, m) => a + m.purchase, 0) * 1e5 + newPurch;
  const stockValue = s.stock.reduce((a, x) => a + x.qty * x.rate, 0);
  const pendingProd = s.production.filter((p) => p.stage !== "Ready");
  const dueThisWeek = pendingProd.filter((p) => new Date(p.due) < new Date("2026-10-30")).length;
  const present = s.employees.filter((e) => ["Present", "Half Day"].includes(s.attendance[e.id]?.status)).length;
  const openComplaints = s.complaints.filter((c) => c.status !== "Resolved");
  const low = s.stock.filter((x) => x.qty <= x.min).sort((a, b) => a.qty / a.min - b.qty / b.min);
  const months = S.monthlySales.map((m, k, arr) => k === arr.length - 1 ? { ...m, sales: m.sales + newSales / 1e5, purchase: m.purchase + newPurch / 1e5 } : m);
  const hr = new Date().getHours();

  const trend = [
    { name: t("Sales"), color: "var(--accent)", values: months.map((m) => m.sales) },
    { name: t("Purchases"), color: "#4c9bff", values: months.map((m) => m.purchase) },
  ];

  // Top buyers by order value (customers and dealers together).
  const byBuyer = new Map<string, number>();
  for (const o of s.salesOrders) {
    const name = o.dealerId ? s.dealers.find((d) => d.id === o.dealerId)?.name ?? "Dealer" : s.customerName(o.customerId);
    byBuyer.set(name, (byBuyer.get(name) ?? 0) + o.total);
  }
  const top = [...byBuyer].sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Stock value split by category.
  const byCat = new Map<string, number>();
  for (const x of s.stock) byCat.set(x.category, (byCat.get(x.category) ?? 0) + x.qty * x.rate);
  const slices = [...byCat].sort((a, b) => b[1] - a[1]).map(([name, value], k) => ({ name, value, color: PALETTE[k % PALETTE.length] }));

  const onTime = pendingProd.filter((p) => new Date(p.due) >= TODAY).length;

  return (
    <>
      <PageHeader title={`${t(hr < 12 ? "Good morning" : "Good afternoon")}`}
        description={`Here is how Manufacturing is doing this financial year · ${S.COMPANY.city}`}
        actions={<><Button variant="outline" icon={FileText} onClick={() => nav("/quotations")}>{t("New Quotation")}</Button><Button icon={Factory} onClick={() => nav("/production")}>{t("Production Orders")}</Button></>} />

      <Kpis items={[
        { label: "Total Sales", Icon: TrendingUp, value: inrShort(sales), note: "FY 2026-27 · Apr – Oct", to: "/sales-orders", spark: months.map((m) => m.sales) },
        { label: "Total Purchases", Icon: ShoppingCart, value: inrShort(purch), note: "Raw material & parts", to: "/purchase", spark: months.map((m) => m.purchase) },
        { label: "Available Stock", Icon: Boxes, value: inrShort(stockValue), note: `${s.stock.length} items · ${low.length} low`, bad: low.length > 0, to: "/inventory" },
        { label: "Pending Production Orders", Icon: Factory, value: String(pendingProd.length), note: `${dueThisWeek} due this week`, bad: dueThisWeek > 0, to: "/production" },
        { label: "Total Customers", Icon: Users, value: String(s.customers.length), note: `Across ${new Set(s.customers.map((c) => c.state)).size} states`, to: "/customers" },
        { label: "Total Dealers", Icon: Store, value: String(s.dealers.length), note: "Gujarat & Maharashtra", to: "/dealers" },
        { label: "Employee Attendance", Icon: UserCheck, value: `${present} / ${s.employees.length}`, note: "Present today", to: "/hr" },
        { label: "Pending Complaints", Icon: MessageSquareWarning, value: String(openComplaints.length), note: `${openComplaints.filter((c) => c.priority === "High").length} high priority`, bad: openComplaints.length > 0, to: "/complaints" },
      ]} />

      <div className="overview-grid">
        <section className="card enter" style={i(3)} aria-labelledby="h-trend">
          <header className="card-head"><h2 id="h-trend" className="card-title">{t("Sales vs Purchases")}</h2><Legend series={trend} /></header>
          <AreaChart name="Sales and purchases by month, ₹ lakh" labels={months.map((m) => m.m)} series={trend} fmt={(v) => `${Math.round(v)}`} />
          <p className="note">₹ lakh per month. History is sample data; orders you create in this demo are added to the latest month.</p>
        </section>
        <section className="card enter" style={i(3.5)} aria-labelledby="h-top">
          <header className="card-head"><h2 id="h-top" className="card-title">Top buyers</h2><span className="card-aside">order value</span></header>
          <Leaders rows={top.map(([name, v], k) => ({ key: name, name, count: inrShort(v), share: v / top[0][1], color: PALETTE[k % PALETTE.length] }))} />
        </section>
      </div>

      <div className="overview-grid">
        <section className="card enter" style={i(4)} aria-labelledby="h-prod">
          <header className="card-head"><h2 id="h-prod" className="card-title">{t("Production Status")}</h2><Link to="/production" className="link-more">{t("View all")} <ArrowRight size={14} /></Link></header>
          <ul className="mini-list">
            {s.production.slice().sort((a, b) => Number(a.stage === "Ready") - Number(b.stage === "Ready") || a.due.localeCompare(b.due)).slice(0, 4).map((p) => (
              <li key={p.id}>
                <div className="mini-row"><span className="mini-title">{p.title}</span><Badge>{p.stage}</Badge></div>
                <Progress value={((S.STAGES.indexOf(p.stage) + 1) / S.STAGES.length) * 100} tone={p.stage === "Ready" ? "green" : "teal"} />
                <p className="mini-sub"><span className="mono">{p.id}</span> · {s.customerName(p.customerId) !== "—" ? s.customerName(p.customerId) : "Stock build"} · due {fmtDate(p.due)}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="card enter" style={i(4.5)} aria-labelledby="h-stock">
          <header className="card-head"><h2 id="h-stock" className="card-title">Stock value</h2><span className="card-aside">by category</span></header>
          <Donut name="Stock value by category" fmt={inrShort} center={{ label: "in stock" }} slices={slices} />
        </section>
      </div>

      <section className="card pad enter" style={i(5)} aria-labelledby="h-today">
        <header className="card-head"><h2 id="h-today" className="card-title">Today</h2></header>
        <Meter label="Staff present" value={present} max={s.employees.length} fmt={(v) => `${v}`} target={Math.ceil(s.employees.length * 0.9)} note="Tick marks the 90% attendance target." />
        <Meter label="Open production orders still on schedule" value={onTime} max={Math.max(1, pendingProd.length)} fmt={(v) => `${v}`} />
        <Meter label="Stock items at or below minimum" value={low.length} max={s.stock.length} fmt={(v) => `${v}`} warnAt={0.15} badAt={0.3} note="Amber above 15% of items, red above 30%." />
      </section>

      <div className="overview-grid">
        <section className="block enter" style={i(5.5)} aria-labelledby="h-orders">
          <div className="block-head">
            <h2 id="h-orders" className="block-title">{t("Recent Orders")}</h2>
            <Link to="/sales-orders" className="link-more">{t("View all")} <ArrowRight size={14} /></Link>
          </div>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Order</th><th>{t("Customer")}</th><th className="hide-sm">Source</th><th>{t("Status")}</th><th className="num">{t("Amount")}</th></tr></thead>
            <tbody>
              {s.salesOrders.slice(0, 5).map((o) => (
                <tr key={o.id} className="row-link" onClick={() => nav("/sales-orders")}>
                  <td className="mono">{o.id}</td>
                  <td>{o.dealerId ? s.dealers.find((d) => d.id === o.dealerId)?.name : s.customerName(o.customerId)}</td>
                  <td className="hide-sm"><Badge>{o.source}</Badge></td>
                  <td><Badge>{o.status}</Badge></td>
                  <td className="num">{inr(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
        <section className="block enter" style={i(6)} aria-labelledby="h-low">
          <div className="block-head">
            <h2 id="h-low" className="block-title"><AlertTriangle size={15} /> {t("Low Stock Alerts")} · {low.length}</h2>
            <Link to="/inventory" className="link-more">{t("View all")} <ArrowRight size={14} /></Link>
          </div>
          <ul className="pr-list">
            {low.slice(0, 5).map((x) => (
              <li key={x.id} className="pr-row">
                <span className="status-dot" data-kind={x.qty === 0 ? "bad" : "review"}><AlertTriangle size={16} /></span>
                <div className="pr-text">
                  <p className="pr-title">{x.name}</p>
                  <p className="pr-sub">{x.category} · minimum {x.min} {x.unit}</p>
                </div>
                <div className="row-fig">{x.qty}<small>{x.unit}</small></div>
              </li>
            ))}
            {low.length === 0 && <li className="empty-row">All items are above their minimum level.</li>}
          </ul>
        </section>
      </div>

      <section className="card pad enter" style={i(6.5)} aria-labelledby="h-act">
        <header className="card-head"><h2 id="h-act" className="card-title">{t("Recent Activity")}</h2></header>
        <ul className="activity">
          {s.activities.slice(0, 6).map((a, k) => {
            const I = ICONS[a.icon] ?? FileText;
            return (
              <li key={k}>
                <span className="activity-icon"><I size={15} /></span>
                <p><b>{a.who}</b> <span className="muted">— {a.what}</span><small>{a.t}</small></p>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

function EmployeeHome() {
  const s = useStore();
  const nav = useNavigate();
  const me = s.employees.find((e) => e.id === s.me.employeeId)!;
  const att = s.attendance[me.id];
  const jobs = s.production.filter((p) => p.assignedTo.includes(me.id) && p.stage !== "Ready");
  const unread = s.threads.reduce((a, th) => a + th.msgs.filter((m) => m.from !== "me" && !m.read).length, 0);
  return (
    <>
      <PageHeader title={`Welcome, ${me.name.split(" ")[0]}`} description="Here is your work for today." />
      <Kpis items={[
        { label: "Today's attendance", Icon: UserCheck, value: att?.status ?? "—", note: att?.in ? `Punched in at ${att.in}` : "Not marked yet" },
        { label: "Job Cards", Icon: ClipboardCheck, value: String(jobs.length), note: "Assigned to you", to: "/production" },
        { label: "Messages", Icon: MessageSquareWarning, value: String(unread), note: "Unread", to: "/messages" },
      ]} />
      <section className="card pad enter" style={i(3)} aria-labelledby="h-jobs">
        <header className="card-head">
          <h2 id="h-jobs" className="card-title">My Job Cards</h2>
          <Button size="sm" variant="outline" icon={ArrowRight} onClick={() => nav("/production")}>Open Production</Button>
        </header>
        <ul className="mini-list">
          {jobs.map((p) => (
            <li key={p.id}>
              <div className="mini-row"><span className="mini-title">{p.jobCard} · {p.title}</span><Badge>{p.stage}</Badge></div>
              <Progress value={((S.STAGES.indexOf(p.stage) + 1) / S.STAGES.length) * 100} tone="teal" />
              <p className="mini-sub">Due {fmtDate(p.due)}</p>
            </li>
          ))}
          {jobs.length === 0 && <li className="empty-row">No job cards are assigned to you right now.</li>}
        </ul>
      </section>
    </>
  );
}
