
// The right-hand details panel: title bar, scrolling body, and an optional question box with a chat thread per item.
// Opened through useFrame().openDetails({ id, title, body, onAsk }). Adapted from ObsidianUI (MIT).
import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { ArrowUpIcon, PanelIcon, TriangleIcon } from "@/components/ad/icons";
import type { Details } from "@/components/AppFrame";

export type Phase = "in" | "out" | "pre";
type Message = { id: number; role: "user" | "assistant"; text: string; pending?: boolean };

type Props = {
  details: Details; phase: Phase; open: boolean; visible: boolean;
  panelRef: RefObject<HTMLElement | null>; hideRef: RefObject<HTMLButtonElement | null>; onHide: () => void;
};

export function DetailsPanel({ details, phase, open, visible, panelRef, hideRef, onHide }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [threads, setThreads] = useState<Record<string, Message[]>>({});
  const nextId = useRef(1);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const messages = threads[details.id] ?? [];

  const scrollToEnd = () => requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }));
  function ask(question: string) {
    const target = details.id, userId = nextId.current++, botId = nextId.current++;
    const put = (text: string) => {
      if (!mounted.current) return;
      setThreads((t) => ({ ...t, [target]: (t[target] ?? []).map((m) => (m.id === botId ? { ...m, pending: false, text } : m)) }));
      scrollToEnd();
    };
    setThreads((t) => ({ ...t, [target]: [...(t[target] ?? []), { id: userId, role: "user", text: question }, { id: botId, role: "assistant", text: "", pending: true }] }));
    scrollToEnd();
    Promise.resolve().then(() => details.onAsk!(question)).then(put, () => put("Something went wrong while answering. Try again."));
  }

  return (
    <aside ref={panelRef} id="app-details" className="details" data-open={open} inert={!visible} aria-labelledby="app-details-title">
      <header className="details-bar enter" style={{ "--i": 1 } as CSSProperties}>
        <button ref={hideRef} type="button" className="icon-btn press has-tip tip-below details-hide" data-tip="Hide details"
          aria-label="Hide details" aria-expanded={visible} aria-controls="app-details" onClick={onHide}>
          <PanelIcon side="right" open size={15} />
        </button>
        <span id="app-details-title" className="details-bar-title"><span key={details.id} className="swap-in">{details.title}</span></span>
      </header>

      <div className="details-scroll" ref={scrollRef} onScroll={(e) => { e.currentTarget.dataset.scrolled = String(e.currentTarget.scrollTop > 4); }}>
        <div className="details-body enter" style={{ "--i": 2 } as CSSProperties}>
          <div className="details-swap" data-phase={phase}>
            {details.body}
            {messages.length > 0 && (
              <ol className="thread" aria-label="Conversation" aria-live="polite">
                {messages.map((m) => <li key={m.id} className={`msg msg-${m.role}`}>{m.pending ? <span className="shimmer">Thinking…</span> : m.text}</li>)}
              </ol>
            )}
          </div>
        </div>
      </div>

      {details.onAsk && (
        <div className="enter composer-slot" style={{ "--i": 3 } as CSSProperties}>
          <Composer placeholder={details.askPlaceholder ?? "Ask about this item"} onSubmit={ask} />
        </div>
      )}
    </aside>
  );
}

function Composer({ placeholder, onSubmit }: { placeholder: string; onSubmit: (text: string) => void }) {
  const [value, setValue] = useState("");
  const has = value.trim().length > 0;
  const submit = (e?: FormEvent) => { e?.preventDefault(); if (!has) return; onSubmit(value.trim()); setValue(""); };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
  };
  return (
    <form className="composer" onSubmit={submit} data-has-value={has}>
      <label htmlFor="app-composer" className="sr-only">{placeholder}</label>
      <textarea id="app-composer" className="composer-input" rows={1} placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKeyDown} />
      <div className="composer-row">
        <span />
        <button type="submit" className="send press" aria-label="Send" disabled={!has}><ArrowUpIcon size={15} /></button>
      </div>
    </form>
  );
}

/** Collapsible section for the panel body (or any card). */
export function Disclosure({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className="acc" data-open={open}>
      <button type="button" className="acc-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <TriangleIcon size={10} className="acc-tri" />{title}
      </button>
      <div className="acc-panel" id={id}><div className="acc-inner">{children}</div></div>
    </div>
  );
}
