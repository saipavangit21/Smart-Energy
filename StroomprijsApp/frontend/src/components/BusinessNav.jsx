/**
 * components/BusinessNav.jsx
 * Shared header for /business, /session-calc and /fleet-audit.
 */
import LangSwitcher from "./LangSwitcher";
import { useLanguage } from "../context/LanguageContext";

const LABELS = {
  en: { business: "Savings estimate", services: "Business services", session: "Session calculator", fleet: "Free fleet audit →" },
  nl: { business: "Besparingsschatting", services: "Zakelijke diensten", session: "Sessiecalculator", fleet: "Gratis vlootaudit →" },
  fr: { business: "Estimation des économies", services: "Services aux entreprises", session: "Calculateur de session", fleet: "Audit de flotte gratuit →" },
};

const LINKS = [
  { key: "business", href: "/business#calculator" },
  { key: "services", href: "/business#fleet-services" },
  { key: "session", href: "/session-calc" },
  { key: "fleet", href: "/fleet-audit", primary: true },
];

export default function BusinessNav({ current, showLang = true }) {
  const { lang } = useLanguage();
  const L = LABELS[lang] || LABELS.en;
  return (
    <header className="sp-bnav"><div className="sp-bnav-in">
      <a className="sp-bnav-brand" href={current === "business" ? "/" : "/business"}>⚡ SmartPrice <span>Business</span></a>
      {showLang && <div className="sp-bnav-lang"><LangSwitcher /></div>}
      <nav className="sp-bnav-links" aria-label="Business navigation">
        {LINKS.map(l => (
          <a key={l.key}
            href={current === "business" && l.key === "business" ? "#calculator" : current === "business" && l.key === "services" ? "#fleet-services" : l.href}
            className={[l.primary && "primary", current === l.key && "current"].filter(Boolean).join(" ")}
            aria-current={current === l.key ? "page" : undefined}>
            {L[l.key]}
          </a>
        ))}
      </nav>
      <style>{`
        .sp-bnav{position:sticky;top:0;z-index:100;background:#fffffff2;backdrop-filter:blur(12px);border-bottom:1px solid #dce4ee;font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#0f172a}
        .sp-bnav *{box-sizing:border-box}
        .sp-bnav-in{width:min(1120px,calc(100% - 40px));margin:auto;min-height:68px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:9px 0}
        .sp-bnav-brand{font-weight:850;font-size:19px;text-decoration:none;white-space:nowrap;color:inherit;margin-right:auto}
        .sp-bnav-brand span{color:#1d4ed8}
        .sp-bnav-links{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
        .sp-bnav-links a{padding:9px 14px;border:1px solid #dce4ee;border-radius:999px;text-decoration:none;font-size:14px;font-weight:700;color:inherit;background:#fff}
        .sp-bnav-links a.current{border-color:#1d4ed8;color:#1d4ed8;background:#eff6ff}
        .sp-bnav-links a.primary{background:#15803d;color:#fff;border-color:#15803d}
        .sp-bnav-links a.primary.current{box-shadow:0 0 0 3px #bbf7d0}
        @media(max-width:760px){
          .sp-bnav{position:static}
          .sp-bnav-in{gap:10px}
          .sp-bnav-links{width:100%;gap:8px}
          .sp-bnav-links a{padding:8px 11px;font-size:13px}
        }
        @media(max-width:420px){.sp-bnav-in{width:min(100% - 28px,1120px)}}
      `}</style>
    </div></header>
  );
}
