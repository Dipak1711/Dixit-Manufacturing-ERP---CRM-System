
// App frame in the ObsidianUI analytics-dashboard look: icon rail (expands to labels), page header bar, scrolling page,
// and a details panel on the right. Routes are react-router pages rendered as children. Adapted from ObsidianUI (MIT).
import { Link, useLocation } from "react-router-dom";
import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type ComponentType, type KeyboardEvent, type ReactNode,
} from "react";
import { PanelIcon } from "@/components/ad/icons";
import { DetailsPanel, type Phase } from "@/components/DetailsPanel";
// ad.css and app.css load from index.css inside a cascade layer, so Tailwind utilities on the pages still apply.

export type NavItem = { href: string; label: string; Icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>; count?: number; tag?: string };
export type Details = {
  /** Stable id: opening the same id again only re-shows the panel; a new id cross-fades. */
  id: string;
  title: ReactNode;
  body: ReactNode;
  /** Answers the question box at the bottom. Leave out to hide the box. */
  onAsk?: (question: string) => Promise<string> | string;
  askPlaceholder?: string;
};

export const ACCENTS = {
  emerald: { label: "Emerald", ui: "#10b981" },
  blue: { label: "Blue", ui: "#4c9bff" },
  violet: { label: "Violet", ui: "#9d8df5" },
  amber: { label: "Amber", ui: "#f2b54a" },
} as const;
export type Accent = keyof typeof ACCENTS;
export type Theme = "light" | "dark";

type FrameState = {
  /** Open the right-hand panel with this content. */
  openDetails: (d: Details) => void;
  /** Id of the panel content on screen, for aria-pressed on the row that opened it. */
  shownId: string | null;
  accent: Accent;
  setAccent: (a: Accent) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
};
const FrameContext = createContext<FrameState | null>(null);
export function useFrame() {
  const ctx = useContext(FrameContext);
  if (!ctx) throw new Error("useFrame outside <AppFrame>");
  return ctx;
}

/** Keep in sync with the container queries in ad.css. */
const OVERLAY_WIDTH = 1180;
const COMPACT_WIDTH = 760;
const EXIT_MS = 150;

function useContainerWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private window */ } };

type Props = {
  brand: { name: string; mark: ReactNode };
  nav: readonly NavItem[];
  user: { name: string; initials: string; detail: string; href: string };
  /** "fill" runs edge to edge (an app route); "floating" sits in a rounded window with a margin (a preview or landing page). */
  variant?: "fill" | "floating";
  /** Small label at the right of the header bar, e.g. "Demo data". */
  badge?: ReactNode;
  /** Controls at the right of the header bar (language, alerts, account). */
  actions?: ReactNode;
  defaultAccent?: Accent;
  children: ReactNode;
};

export function AppFrame({ brand, nav, user, variant = "fill", badge, actions, defaultAccent = "emerald", children }: Props) {
  const path = useLocation().pathname;
  const [rootRef, width] = useContainerWidth();
  const [shown, setShown] = useState<Details | null>(null);
  const [phase, setPhase] = useState<Phase>("in");
  const [panelOpen, setPanelOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(true); // starts hidden: most screens need the width
  const [navOpen, setNavOpen] = useState(false);
  const [accent, setAccentState] = useState<Accent>(defaultAccent);
  const [theme, setThemeState] = useState<Theme>("light");
  const [booted, setBooted] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const reopenRef = useRef<HTMLButtonElement>(null);
  const hideRef = useRef<HTMLButtonElement>(null);

  const overlay = width !== null && width <= OVERLAY_WIDTH;
  const compact = width !== null && width <= COMPACT_WIDTH;
  const layout = useRef({ overlay, compact });
  useEffect(() => { layout.current = { overlay, compact }; }, [overlay, compact]);
  const detailsVisible = !!shown && (overlay ? panelOpen : !collapsed);
  const navFloating = compact && navOpen;

  useEffect(() => {
    const t = window.setTimeout(() => setBooted(true), 900);
    try {
      const a = localStorage.getItem("ui.accent");
      if (a && a in ACCENTS) setAccentState(a as Accent);
      if (localStorage.getItem("ui.theme") === "dark") setThemeState("dark");
    } catch { /* private window */ }
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    if (layout.current.compact) setNavOpen(false);
  }, [path]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const setAccent = useCallback((a: Accent) => { setAccentState(a); save("ui.accent", a); }, []);
  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    save("ui.theme", t);
    document.documentElement.classList.toggle("dark", t === "dark");
  }, []);

  const hideDetails = useCallback(() => {
    const hadFocus = panelRef.current?.contains(document.activeElement) ?? false;
    if (layout.current.overlay) setPanelOpen(false);
    else setCollapsed(true);
    if (hadFocus) requestAnimationFrame(() => reopenRef.current?.focus({ preventScroll: true }));
  }, []);
  function showDetails() {
    if (layout.current.overlay) setPanelOpen(true);
    else setCollapsed(false);
    requestAnimationFrame(() => hideRef.current?.focus({ preventScroll: true }));
  }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (detailsVisible) hideDetails();
    else if (navFloating) setNavOpen(false);
    else return;
    e.preventDefault();
  }

  const shownId = shown?.id ?? null;
  const ctx = useMemo<FrameState>(() => {
    function openDetails(d: Details) {
      if (layout.current.overlay) setPanelOpen(true);
      else setCollapsed(false);
      window.clearTimeout(timer.current);
      if (!shownId || d.id === shownId) { setShown(d); setPhase("in"); return; }
      setPhase("out");
      timer.current = window.setTimeout(() => {
        setShown(d);
        setPhase("pre");
        // Two frames so the "pre" offset paints before transitioning to "in".
        requestAnimationFrame(() => requestAnimationFrame(() => setPhase("in")));
      }, EXIT_MS);
    }
    return { openDetails, shownId: detailsVisible ? shownId : null, accent, setAccent, theme, setTheme };
  }, [shownId, detailsVisible, accent, setAccent, theme, setTheme]);

  const activeIndex = nav.findIndex((n) => n.href === path);
  const title = nav[activeIndex]?.label ?? "";

  return (
    <FrameContext value={ctx}>
      <div
        ref={rootRef}
        className={`obsidian-analytics-dashboard${theme === "dark" ? " dark" : ""}`}
        data-compact={compact}
        data-variant={variant}
        style={{ "--accent": ACCENTS[accent].ui } as CSSProperties}
        onKeyDown={onKeyDown}
      >
        <div className="window" data-panel-open={panelOpen} data-collapsed={!shown || collapsed} data-nav-open={navOpen}
          data-scrim={(overlay && panelOpen) || navFloating} data-booted={booted}>
          <nav id="app-nav" className="rail" aria-label="Main screens" data-expanded={navOpen}>
            <Link to={nav[0]?.href ?? "/"} className="rail-brand press" aria-label={`${brand.name} home`}>
              <span className="rail-logo-custom">{brand.mark}</span>
              <span className="rail-label rail-brand-name" aria-hidden="true">{brand.name}</span>
            </Link>
            <div className="rail-nav" style={{ "--active": Math.max(0, activeIndex) } as CSSProperties}>
              <span className="rail-indicator" aria-hidden="true" data-hidden={activeIndex < 0} />
              <ul className="rail-list">
                {nav.map(({ href, label, Icon, count, tag }, i) => (
                  <li key={href}>
                    <Link to={href} className="rail-btn press has-tip tip-right" data-tip={count ? `${label} · ${count}` : label} aria-label={count ? `${label}, ${count}` : label}
                      aria-current={i === activeIndex ? "page" : undefined} data-active={i === activeIndex}>
                      <Icon size={19} strokeWidth={1.7} className="rail-icon" />
                      {!!count && <span className="rail-count" aria-hidden="true">{count}</span>}
                      <span className="rail-label" aria-hidden="true"><span className="rail-label-text">{label}</span>{tag && <span className="rail-tag">{tag}</span>}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <Link to={user.href} className="rail-account press has-tip tip-right" data-tip={`${user.name} · Settings`} aria-label={`${user.name}, settings`}>
              <span className="app-av rail-icon" aria-hidden="true">{user.initials}</span>
              <span className="rail-label rail-account-text" aria-hidden="true">
                <span className="rail-account-name">{user.name}</span>
                <span className="rail-account-mail">{user.detail}</span>
              </span>
            </Link>
          </nav>

          <main className="main" id="main">
            <header className="main-bar enter" style={{ "--i": 0 } as CSSProperties}>
              <button type="button" className="icon-btn press has-tip tip-below" data-tip={navOpen ? "Collapse menu" : "Expand menu"}
                aria-label="Menu" aria-expanded={navOpen} aria-controls="app-nav" onClick={() => setNavOpen((o) => !o)}>
                <PanelIcon side="left" open={navOpen} size={15} />
              </button>
              <span className="main-bar-title"><span key={title} className="swap-in">{title}</span></span>
              {badge && <span className="app-badge tag">{badge}</span>}
              {actions && <div className="main-bar-actions">{actions}</div>}
              {shown && (
                <button ref={reopenRef} type="button" className="icon-btn press has-tip tip-below tip-end details-reopen"
                  data-tip="Show details" data-visible={!detailsVisible} inert={detailsVisible}
                  aria-label="Show details" aria-expanded={detailsVisible} aria-controls="app-details" onClick={showDetails}>
                  <PanelIcon side="right" size={15} />
                </button>
              )}
            </header>
            <div className="main-scroll" ref={scrollRef}>
              {/* Keyed by route so every screen replays its entrance stagger. */}
              <div key={path} className="page">{children}</div>
            </div>
          </main>

          {shown && <DetailsPanel details={shown} phase={phase} open={panelOpen} visible={detailsVisible} panelRef={panelRef} hideRef={hideRef} onHide={hideDetails} />}
          <button type="button" className="scrim" aria-label="Close panel" tabIndex={-1} onMouseDown={(e) => e.preventDefault()}
            onClick={() => { if (panelOpen) hideDetails(); if (layout.current.compact) setNavOpen(false); }} />
        </div>
      </div>
    </FrameContext>
  );
}
