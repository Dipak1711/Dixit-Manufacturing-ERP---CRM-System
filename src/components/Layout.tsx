import { createContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, FileText, ShoppingCart, Boxes, Factory, Users, MessageSquareWarning, QrCode, UserCog, Activity,
  MessagesSquare, Store, Truck, FlaskConical, ClipboardList, Bell, ChevronDown, Check, Globe, Package, ReceiptText, Settings,
} from "lucide-react";
import { AppFrame, type NavItem as FrameItem } from "./AppFrame";
import { cn, initials } from "../lib/utils";
import { LANGS, useI18n } from "../lib/i18n";
import { useStore } from "../store";
import type { Role } from "../data/seed";

type NavItem = { to: string; label: string; icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>; roles: Role[]; tag?: "Preview" | "Awaiting client" };
const ALL: Role[] = ["Super Admin", "Admin", "Management", "Employee", "Dealer"];
const OFFICE: Role[] = ["Super Admin", "Admin", "Management"];
const ADMINS: Role[] = ["Super Admin", "Admin"];

const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Overview", items: [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, roles: ["Super Admin", "Admin", "Management", "Employee"] },
  ] },
  { group: "Sales", items: [
    { to: "/quotations", label: "Quotations", icon: FileText, roles: OFFICE },
    { to: "/sales-orders", label: "Sales Orders", icon: ReceiptText, roles: OFFICE },
  ] },
  { group: "Operations", items: [
    { to: "/purchase", label: "Purchase", icon: ShoppingCart, roles: OFFICE },
    { to: "/inventory", label: "Inventory", icon: Boxes, roles: [...OFFICE, "Employee"] },
    { to: "/production", label: "Production", icon: Factory, roles: [...OFFICE, "Employee"] },
    { to: "/dispatch", label: "Dispatch & Map", icon: Truck, roles: OFFICE, tag: "Preview" },
  ] },
  { group: "CRM", items: [
    { to: "/customers", label: "Customers", icon: Users, roles: OFFICE },
    { to: "/complaints", label: "Complaints", icon: MessageSquareWarning, roles: [...OFFICE, "Employee"] },
    { to: "/warranty", label: "Warranty Check", icon: QrCode, roles: ALL },
  ] },
  { group: "People", items: [
    { to: "/hr", label: "HR & Employees", icon: UserCog, roles: [...OFFICE, "Employee"] },
    { to: "/activity", label: "Activity Monitor", icon: Activity, roles: ADMINS, tag: "Preview" },
    { to: "/messages", label: "Messages", icon: MessagesSquare, roles: [...OFFICE, "Employee"], tag: "Preview" },
  ] },
  { group: "Dealers", items: [
    { to: "/dealers", label: "Dealers", icon: Store, roles: OFFICE, tag: "Preview" },
    { to: "/dealer-portal", label: "Dealer Portal", icon: Package, roles: ["Dealer"] },
  ] },
  { group: "More", items: [
    { to: "/rnd", label: "R&D", icon: FlaskConical, roles: OFFICE, tag: "Awaiting client" },
    { to: "/status", label: "Project Status", icon: ClipboardList, roles: ALL },
    { to: "/settings", label: "Settings", icon: Settings, roles: ALL },
  ] },
];

export const SubPageCtx = createContext<{ setOpen: (v: boolean) => void; slot: HTMLDivElement | null }>({ setOpen: () => {}, slot: null });
export const homeFor = (r: Role) => (r === "Dealer" ? "/dealer-portal" : "/");

function useOutside(ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, close]);
}

function Menu_({ trigger, children }: { trigger: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false));
  return (
    <div ref={ref} className="app-menu-wrap" onKeyDown={(e) => { if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); } }}>
      <div onClick={() => setOpen((o) => !o)}>{trigger(open)}</div>
      {open && <div className="app-menu">{children(() => setOpen(false))}</div>}
    </div>
  );
}

const userFor: Record<Role, { name: string; sub: string }> = {
  "Super Admin": { name: "Owner", sub: "Super Admin" },
  Admin: { name: "Pooja Rathod", sub: "Admin · Accounts" },
  Management: { name: "Management Head", sub: "Management" },
  Employee: { name: "Ramesh Parmar", sub: "Employee · Production" },
  Dealer: { name: "Jay Ambe Traders", sub: "Dealer · Ahmedabad" },
};

function HeaderActions() {
  const { lang, setLang, t } = useI18n();
  const { role, setRole, stock, complaints, threads } = useStore();
  const u = userFor[role];
  const low = stock.filter((s) => s.qty <= s.min).length;
  const open = complaints.filter((c) => c.status === "Open").length;
  const unread = threads.reduce((a, th) => a + th.msgs.filter((m) => m.from !== "me" && !m.read).length, 0);
  const alerts = role === "Dealer" ? [] : [
    { to: "/inventory", text: `${low} items at or below minimum stock`, n: low },
    { to: "/complaints", text: `${open} open customer complaints`, n: open },
    ...(role !== "Management" ? [{ to: "/messages", text: `${unread} unread messages`, n: unread }] : []),
  ].filter((a) => a.n > 0);
  return (
    <>
      <Menu_ trigger={(o) => (
        <button type="button" className="bar-btn press" aria-label={t("Language")} aria-expanded={o}>
          <Globe size={15} strokeWidth={1.8} />
          <span className="bar-btn-text">{LANGS.find((l) => l.code === lang)!.native}</span>
          <ChevronDown size={13} className="bar-chev" />
        </button>)}>
        {(close) => (<>
          <p className="app-menu-label">{t("Language")}</p>
          {LANGS.map((l) => (
            <button key={l.code} type="button" className="app-menu-item" onClick={() => { setLang(l.code); close(); }}>
              <span><b>{l.native}</b> <small>{l.label}</small></span>
              {lang === l.code && <Check size={15} className="app-menu-check" />}
            </button>
          ))}
        </>)}
      </Menu_>

      {alerts.length > 0 && (
        <Menu_ trigger={(o) => (
          <button type="button" className="icon-btn press bar-bell" aria-label={`Alerts, ${alerts.length}`} aria-expanded={o}>
            <Bell size={16} strokeWidth={1.8} /><span className="bar-dot" aria-hidden="true" />
          </button>)}>
          {(close) => (<>
            <p className="app-menu-label">Needs attention</p>
            {alerts.map((a) => <Link key={a.to} to={a.to} onClick={close} className="app-menu-item">{a.text}</Link>)}
          </>)}
        </Menu_>
      )}

      <Menu_ trigger={(o) => (
        <button type="button" className="bar-btn bar-user press" aria-expanded={o} aria-label={`${u.name}, switch role`}>
          <span className="app-av" aria-hidden="true">{initials(u.name)}</span>
          <span className="bar-btn-text">{u.name}</span>
          <ChevronDown size={13} className="bar-chev" />
        </button>)}>
        {(close) => (<>
          <p className="app-menu-label">{t("Switch role (demo)")}</p>
          {ALL.map((r) => (
            <button key={r} type="button" className="app-menu-item" onClick={() => { setRole(r); close(); }}>
              <span>{r}</span>{role === r && <Check size={15} className="app-menu-check" />}
            </button>
          ))}
          <p className="app-menu-note">Real login is not part of this demo; switching shows what each user type would see.</p>
        </>)}
      </Menu_>
    </>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [sub, setSub] = useState(false);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const loc = useLocation();
  const { t } = useI18n();
  const { role, threads, stock, complaints } = useStore();
  useEffect(() => { setSub(false); }, [loc.pathname]);

  const unread = threads.reduce((a, th) => a + th.msgs.filter((m) => m.from !== "me" && !m.read).length, 0);
  const counts: Record<string, number> = {
    "/messages": unread,
    "/inventory": stock.filter((s) => s.qty <= s.min).length,
    "/complaints": complaints.filter((c) => c.status === "Open").length,
  };
  const nav: FrameItem[] = NAV.flatMap((g) => g.items.filter((i) => i.roles.includes(role)).map((i) => ({
    href: i.to, label: t(i.label), Icon: i.icon, count: counts[i.to] || undefined,
    tag: i.tag ? (i.tag === "Awaiting client" ? "TBC" : "Preview") : undefined,
  })));
  const u = userFor[role];

  return (
    <AppFrame
      brand={{ name: "Manufacturing", mark: <span className="app-mark" aria-hidden="true"><Factory size={16} strokeWidth={2} /></span> }}
      nav={nav}
      user={{ name: u.name, initials: initials(u.name), detail: u.sub, href: "/settings" }}
      badge={<span className="has-tip tip-below tip-end" data-tip={`Sample data only · viewing as ${role}`}>Demo · {role}</span>}
      actions={<HeaderActions />}
    >
      <SubPageCtx.Provider value={{ setOpen: setSub, slot }}>
        <div className="page-content">
          <div className={cn("app-stack", sub && "hidden")}>{children}</div>
          <div ref={setSlot} />
        </div>
      </SubPageCtx.Provider>
    </AppFrame>
  );
}
export { NAV };
