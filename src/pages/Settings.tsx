import type { CSSProperties } from "react";
import { PageHeader } from "../components/ui";
import { ACCENTS, useFrame, type Accent } from "../components/AppFrame";
import { LANGS, useI18n } from "../lib/i18n";

export default function Settings() {
  const { accent, setAccent, theme, setTheme } = useFrame();
  const { lang, setLang } = useI18n();
  return (
    <>
      <PageHeader title="Settings" description="How the app looks on this device. Choices are saved in this browser." />
      <div className="settings-stack">
        <section className="card pad enter" style={{ "--i": 2 } as CSSProperties} aria-labelledby="h-look">
          <h2 id="h-look" className="card-title">Appearance</h2>
          <div className="setting-row">
            <div><p className="setting-title">Dark mode</p><p className="setting-detail">Easier on the eyes at night.</p></div>
            <button type="button" role="switch" className="switch" aria-checked={theme === "dark"} aria-label="Dark mode"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}><span className="switch-thumb" /></button>
          </div>
          <div className="setting-row">
            <div><p className="setting-title">Accent colour</p><p className="setting-detail">Buttons, selections and charts.</p></div>
            <div className="swatches" role="radiogroup" aria-label="Accent colour">
              {(Object.keys(ACCENTS) as Accent[]).map((a) => (
                <button key={a} type="button" role="radio" className="swatch press" aria-checked={accent === a} aria-label={ACCENTS[a].label}
                  style={{ "--swatch": ACCENTS[a].ui } as CSSProperties} onClick={() => setAccent(a)} />
              ))}
            </div>
          </div>
        </section>
        <section className="card pad enter" style={{ "--i": 2.5 } as CSSProperties} aria-labelledby="h-lang">
          <h2 id="h-lang" className="card-title">Language</h2>
          <div className="setting-row">
            <div><p className="setting-title">Screen language</p><p className="setting-detail">Menus and labels; names and figures stay as entered.</p></div>
            <select className="app-input app-select" style={{ width: "auto" }} value={lang} onChange={(e) => setLang(e.target.value as typeof lang)} aria-label="Screen language">
              {LANGS.map((l) => <option key={l.code} value={l.code}>{l.native} · {l.label}</option>)}
            </select>
          </div>
        </section>
      </div>
    </>
  );
}
