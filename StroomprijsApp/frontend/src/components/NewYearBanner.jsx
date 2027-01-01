/**
 * NewYearBanner — "Happy New Year 2027" pill floating at the bottom of every page, with
 * a fireworks show over the whole screen on load (about 9 s, never blocks
 * clicks). Shown until SHOW_UNTIL, can be closed, and respects
 * prefers-reduced-motion (banner only, no fireworks).
 */
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext";

const SHOW_UNTIL = new Date("2027-01-16T00:00:00+01:00");
const CLOSED_KEY = "sp_ny2027_closed";
const SHOW_MS = 9000;

const TEXT = {
  en: { title: "Happy New Year 2027!", sub: "Wishing you a bright year full of cheap hours. ⚡", replay: "Play fireworks again", close: "Close" },
  nl: { title: "Gelukkig Nieuwjaar 2027!", sub: "Een stralend jaar vol goedkope uren gewenst. ⚡", replay: "Vuurwerk opnieuw afspelen", close: "Sluiten" },
  fr: { title: "Bonne année 2027 !", sub: "Une année lumineuse pleine d'heures bon marché. ⚡", replay: "Rejouer le feu d'artifice", close: "Fermer" },
};

const COLORS = ["#FFD166", "#FF6B6B", "#4EE0C1", "#82C3FF", "#C084FC", "#22C55E", "#FFFFFF", "#F472B6"];

function Fireworks({ runId, onDone }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0;
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const rockets = [], sparks = [];
    const start = performance.now();
    let last = start, nextLaunch = start, raf = 0;
    const rand = (a, b) => a + Math.random() * (b - a);

    function launch() {
      const x = rand(w * 0.08, w * 0.92);
      rockets.push({ x, y: h + 10, vx: rand(-0.6, 0.6), vy: -rand(h * 0.011, h * 0.015) - 6,
        targetY: rand(h * 0.12, h * 0.5), color: COLORS[(Math.random() * COLORS.length) | 0] });
    }
    function explode(r) {
      const n = (w < 600 ? 45 : 70) + ((Math.random() * 30) | 0);
      const ring = Math.random() < 0.35;
      const color2 = COLORS[(Math.random() * COLORS.length) | 0];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rand(-0.05, 0.05);
        const s = ring ? rand(3.6, 4.2) : rand(1, 5);
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1,
          decay: rand(0.010, 0.018), color: Math.random() < 0.5 ? r.color : color2, twinkle: Math.random() < 0.4 });
      }
    }

    function frame(now) {
      const dt = Math.min((now - last) / 16.67, 3); last = now;
      const elapsed = now - start;
      // fade the previous frame for trails, but keep the canvas transparent
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      if (elapsed < SHOW_MS - 1800 && now >= nextLaunch) {
        const burst = elapsed < 1200 || Math.random() < 0.25 ? 2 : 1;
        for (let i = 0; i < burst; i++) launch();
        nextLaunch = now + rand(220, 520);
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 0.12 * dt;
        ctx.fillStyle = r.color;
        ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, Math.PI * 2); ctx.fill();
        if (r.y <= r.targetY || r.vy >= -1) { explode(r); rockets.splice(i, 1); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vx *= 0.985; s.vy = s.vy * 0.985 + 0.045 * dt;
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= s.decay * dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        const flick = s.twinkle ? (Math.random() < 0.5 ? 0.25 : 1) : 1;
        ctx.globalAlpha = Math.max(s.life, 0) * flick;
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (elapsed < SHOW_MS || rockets.length || sparks.length) raf = requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, w, h); onDone(); }
    }
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [runId]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} aria-hidden="true" className="sp-ny-canvas" />;
}

export default function NewYearBanner() {
  const { lang } = useLanguage();
  const t = TEXT[lang] || TEXT.en;
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [open, setOpen] = useState(() => {
    try { return new Date() < SHOW_UNTIL && !localStorage.getItem(CLOSED_KEY) && !location.pathname.startsWith("/admin"); }
    catch { return false; }
  });
  const [runId, setRunId] = useState(reduced ? 0 : 1);

  if (!open) return null;
  const close = () => { try { localStorage.setItem(CLOSED_KEY, "1"); } catch {} setOpen(false); setRunId(0); };

  return (
    <>
      {runId > 0 && <Fireworks runId={runId} onDone={() => setRunId(0)} />}
      <div className="sp-ny" role="region" aria-label={t.title}>
        <span className="sp-ny-spark" aria-hidden="true">🎆</span>
        <div className="sp-ny-text">
          <strong>{t.title}</strong>
          <span>{t.sub}</span>
        </div>
        {!reduced && (
          <button type="button" className="sp-ny-btn" onClick={() => setRunId(id => id + 1)} title={t.replay} aria-label={t.replay}>🎇</button>
        )}
        <button type="button" className="sp-ny-btn sp-ny-close" onClick={close} title={t.close} aria-label={t.close}>✕</button>
      </div>
      <style>{`
        .sp-ny-canvas{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000}
        .sp-ny{position:fixed;z-index:9997;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);
          width:max-content;max-width:calc(100% - 24px);border-radius:999px;box-shadow:0 10px 34px rgba(76,29,149,.45),0 0 0 1px rgba(255,255,255,.14);
          display:flex;align-items:center;justify-content:center;gap:12px;padding:9px 46px 9px 16px;
          background:linear-gradient(90deg,#1e1b4b,#4c1d95,#831843,#4c1d95,#1e1b4b);background-size:300% 100%;
          animation:sp-ny-shift 8s linear infinite;color:#fff;font-family:'DM Sans',system-ui,sans-serif;text-align:center;overflow:hidden}
        .sp-ny::after{content:"";position:absolute;inset:0;pointer-events:none;
          background-image:radial-gradient(2px 2px at 8% 30%,#FFD166,transparent),radial-gradient(2px 2px at 22% 70%,#4EE0C1,transparent),
          radial-gradient(2px 2px at 41% 25%,#fff,transparent),radial-gradient(2px 2px at 63% 75%,#F472B6,transparent),
          radial-gradient(2px 2px at 79% 35%,#82C3FF,transparent),radial-gradient(2px 2px at 93% 65%,#FFD166,transparent);
          animation:sp-ny-twinkle 1.6s ease-in-out infinite alternate}
        .sp-ny-text{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:4px 10px;position:relative;z-index:1}
        .sp-ny-text strong{font-size:15px;font-weight:900;letter-spacing:-.2px;
          background:linear-gradient(90deg,#FFD166,#fff,#FFD166);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;
          animation:sp-ny-shine 3s linear infinite}
        .sp-ny-text span{font-size:13px;opacity:.9}
        .sp-ny-spark{font-size:18px;position:relative;z-index:1;animation:sp-ny-pop 1.4s ease-in-out infinite}
        .sp-ny-btn{position:relative;z-index:1;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:999px;
          width:30px;height:30px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:14px;flex-shrink:0;padding:0}
        .sp-ny-btn:hover{background:rgba(255,255,255,.26)}
        .sp-ny-close{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px}
        @keyframes sp-ny-shift{to{background-position:300% 0}}
        @keyframes sp-ny-shine{to{background-position:-200% 0}}
        @keyframes sp-ny-twinkle{from{opacity:.25}to{opacity:1}}
        @keyframes sp-ny-pop{0%,100%{transform:scale(1)}50%{transform:scale(1.25) rotate(8deg)}}
        @media(max-width:520px){.sp-ny{left:12px;right:84px;transform:none;width:auto;max-width:none;border-radius:18px;gap:8px;padding:8px 42px 8px 12px}.sp-ny-text strong{font-size:14px}.sp-ny-text span{font-size:12px}.sp-ny-spark{display:none}}
        @media(prefers-reduced-motion:reduce){.sp-ny,.sp-ny::after,.sp-ny-text strong,.sp-ny-spark{animation:none}}
      `}</style>
    </>
  );
}
