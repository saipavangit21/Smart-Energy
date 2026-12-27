/**
 * LandingPage.jsx — SmartPrice.be
 * v9: Enterprise-scale design — animated hero, scroll animations,
 *     transparent-to-solid nav, animated counters, hover effects
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { useLanguage } from "../context/LanguageContext";
import { useColors, useTheme } from "../context/ThemeContext";
import LangSwitcher  from "../components/LangSwitcher";
import ThemeSwitcher from "../components/ThemeSwitcher";

const API = import.meta.env.VITE_API_URL || "https://api.smartprice.be";

/* ── helpers ─────────────────────────────────────────────────── */
const retailKwh = mwh => (mwh / 1000) + 0.173;
const fmtHour   = h   => `${String(h).padStart(2,"0")}:00`;

function priceColor(mwh) {
  if (mwh == null) return "#94A3B8";
  if (mwh < 0)   return "#10B981";
  if (mwh < 60)  return "#10B981";
  if (mwh < 110) return "#84CC16";
  if (mwh < 160) return "#F59E0B";
  if (mwh < 220) return "#F97316";
  return "#EF4444";
}
function priceLabel(mwh) {
  if (mwh == null) return null;
  if (mwh < 0)   return "FREE";
  if (mwh < 60)  return "VERY LOW";
  if (mwh < 110) return "LOW";
  if (mwh < 160) return "NORMAL";
  if (mwh < 220) return "HIGH";
  return "VERY HIGH";
}

/* ── animated counter ────────────────────────────────────────── */
function AnimatedNumber({ value, prefix = "", suffix = "", duration = 1800 }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef(null);
  const animated = useRef(false);
  useEffect(() => {
    const target = parseFloat(String(value).replace(/[^0-9.]/g, ""));
    if (isNaN(target)) { setDisplay(value); return; }
    // Allow re-animating when value changes — e.g. the real stat loads async
    // and replaces an initial placeholder default, which should still animate
    // in rather than being stuck at whatever value first triggered this.
    animated.current = false;
    const observer = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || animated.current) return;
      animated.current = true;
      const start = performance.now();
      const tick = now => {
        const p = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        setDisplay(Math.round(ease * target));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value, duration]);
  return <span ref={ref}>{prefix}{typeof display === "number" ? display.toLocaleString() : display}{suffix}</span>;
}

/* ── scroll-reveal hook ──────────────────────────────────────── */
function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("sp-visible");
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -60px 0px" });
    const els = document.querySelectorAll(".sp-animate");
    els.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  });
}

/* ═══════════════════════════════════════════════════════════════ */
export default function LandingPage({ onGetStarted, onOpenCalculator, onNavigate }) {
  const { tSection, lang } = useLanguage();
  const L = tSection("landing");
  const themeC = useColors();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const C = {
    ...themeC,
    primary:    themeC.green,
    bright:     themeC.green,
    light:      themeC.soft,
    highlight:  isDark ? "rgba(16,185,129,0.08)" : "#DCFCE7",
    border2:    isDark ? "rgba(16,185,129,0.22)" : "rgba(22,163,74,0.2)",
    amber:      themeC.yellow,
    purple:     "#7C3AED",
    shadowHover:`0 20px 60px ${themeC.green}30`,
  };
  const locale = lang === "fr" ? "fr-BE" : lang === "nl" ? "nl-BE" : "en-BE";
  const fmtKwh  = mwh => new Intl.NumberFormat(locale, {minimumFractionDigits:3,maximumFractionDigits:3}).format(retailKwh(mwh));
  const fmtNum0 = val => new Intl.NumberFormat(locale, {minimumFractionDigits:0,maximumFractionDigits:0}).format(val);
  const fmtNum1 = val => new Intl.NumberFormat(locale, {minimumFractionDigits:1,maximumFractionDigits:1}).format(val);
  const fmtNum2 = val => new Intl.NumberFormat(locale, {minimumFractionDigits:2,maximumFractionDigits:2}).format(val);
  const fmtNum3 = val => new Intl.NumberFormat(locale, {minimumFractionDigits:3,maximumFractionDigits:3}).format(val);

  useEffect(() => {
    document.title = "SmartPrice.be — Live Belgian Electricity & Gas Prices | Free";
    const desc = document.querySelector("meta[name='description']");
    if (desc) desc.setAttribute("content", "Track live EPEX Spot electricity prices in Belgium, compare all suppliers, find the cheapest hours for EV charging, heat pumps & household appliances, and set price alerts. 100% free.");
  }, []);

  /* state */
  const [prices,       setPrices]       = useState([]);
  const [scrolled,     setScrolled]     = useState(false);
  const [battPct,      setBattPct]      = useState(20);
  const [needByHour,   setNeedByHour]   = useState(7);
  const [chargerKw,    setChargerKw]    = useState(7.4);
  const [planResult,   setPlanResult]   = useState(null);
  const [hasSolar,     setHasSolar]     = useState(false);
  const [nlEmail,      setNlEmail]      = useState("");
  const [nlState,      setNlState]      = useState("idle");
  const [fluviusEmail, setFluviusEmail] = useState("");
  const [fluviusState, setFluviusState] = useState("idle");
  const [copiedCmd,    setCopiedCmd]    = useState(false);
  const [barTooltip,   setBarTooltip]   = useState(null);
  const [fetchedAt,    setFetchedAt]    = useState(null);
  const [siteStats,    setSiteStats]    = useState(null);
  const [gasCurrent,   setGasCurrent]   = useState(null);

  /* Real hourly bars for the price-preview card — today's prices, one per
     2h, scaled to today's own min/max (not fake sample data). */
  const todayPrices = prices.filter(p => p.day === "today" && p.hour != null);
  const chartBars = [];
  for (let h = 0; h < 24; h += 2) {
    const match = todayPrices.find(p => p.hour === h);
    if (match) chartBars.push({ hour: h, mwh: match.price_eur_mwh });
  }
  const barVals  = chartBars.map(b => b.mwh);
  const barMin   = barVals.length ? Math.min(...barVals) : 0;
  const barMax   = barVals.length ? Math.max(...barVals) : 1;
  const barMed   = barVals.length ? [...barVals].sort((a,b)=>a-b)[Math.floor(barVals.length/2)] : 0;

  /* scroll reveal */
  useScrollReveal();

  /* nav scroll detection */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* data fetching */
  useEffect(() => {
    fetch(`${API}/api/prices/today`, { credentials: "include" }).then(r => r.json())
      .then(d => { if (d.data?.length) { setPrices(d.data); setFetchedAt(d.fetched_at || new Date().toISOString()); }}).catch(()=>{});
  }, []);
  useEffect(() => {
    fetch(`${API}/api/gas/current`, { credentials: "include" }).then(r=>r.json()).then(d=>{ if(d.success&&d.ttf) setGasCurrent({price:d.ttf.price,ttf_cEkWh:d.ttf_cEkWh}); }).catch(()=>{});
  }, []);
  useEffect(() => {
    fetch(`${API}/api/stats`, { credentials: "include" }).then(r=>r.json()).then(d=>{ if(d.success) setSiteStats(d); }).catch(()=>{});
  }, []);

  /* planner */
  useEffect(() => {
    if (!prices.length) return;
    const needed = ((100 - battPct) / 100) * 60;
    const hoursNeeded = Math.max(1, Math.ceil(needed / chargerKw));
    const nowH = new Date().getHours();
    const upcoming = prices.filter(p => {
      const h = new Date(p.timestamp_utc||p.timestamp).getHours();
      return needByHour > nowH ? (h >= nowH && h < needByHour) : (h >= nowH || h < needByHour);
    }).sort((a,b) => new Date(a.timestamp_utc||a.timestamp)-new Date(b.timestamp_utc||b.timestamp));
    if (upcoming.length < hoursNeeded) { setPlanResult(null); return; }
    let best = null;
    for (let i = 0; i <= upcoming.length - hoursNeeded; i++) {
      const win = upcoming.slice(i, i + hoursNeeded);
      const avg = win.reduce((s,p)=>s+p.price_eur_mwh,0)/hoursNeeded;
      if (!best || avg < best.avg) best = {
        avg, hours: hoursNeeded, needed,
        start: new Date(win[0].timestamp_utc||win[0].timestamp).getHours(),
        end:   new Date(win[hoursNeeded-1].timestamp_utc||win[hoursNeeded-1].timestamp).getHours()+1,
        cost:  (avg/1000+0.173)*needed,
      };
    }
    const nowSlice = prices.filter(p=>{ const h=new Date(p.timestamp_utc||p.timestamp).getHours(); return h>=nowH&&h<nowH+hoursNeeded; });
    const nowAvg = nowSlice.length ? nowSlice.reduce((s,p)=>s+p.price_eur_mwh,0)/nowSlice.length : (prices.find(p=>p.is_current)?.price_eur_mwh??120);
    if (best) best.saving = Math.max(0,(nowAvg/1000+0.173)*needed-best.cost);
    setPlanResult(best);
  }, [prices, battPct, needByHour, chargerKw]);

  /* derived price values */
  const nowH       = new Date().getHours();
  const nowM       = new Date().getMinutes();
  const current    = prices.find(p=>p.is_current)||prices[prices.length-1];
  const currentMwh = current?.price_eur_mwh??null;
  const currentCol = priceColor(currentMwh);
  const currentLbl = priceLabel(currentMwh);
  const upcoming2  = prices.filter(p=>p.hour!=null?(p.hour>=(current?.hour??nowH)&&p.day==="today")||p.day==="tomorrow":false);
  const sorted     = [...upcoming2].sort((a,b)=>a.price_eur_mwh-b.price_eur_mwh);
  const futureOnly = sorted.filter(p=>!p.is_current);
  const cheapEntry = futureOnly[0]||sorted[0];
  const cheapHour  = cheapEntry?.hour??null;
  const cheapMwh   = cheapEntry?.price_eur_mwh??null;
  const cheapIsNow = cheapEntry?.is_current??false;
  let cheapWindowEnd = cheapHour!=null?cheapHour+1:null;
  if (cheapHour!=null&&futureOnly[1]&&Math.abs(futureOnly[1].hour-cheapHour)<=1)
    cheapWindowEnd = Math.max(cheapHour,futureOnly[1].hour)+1;
  const peakEntry  = [...upcoming2].sort((a,b)=>b.price_eur_mwh-a.price_eur_mwh)[0];
  const peakH      = peakEntry?.hour??null;
  const peakMwh    = peakEntry?.price_eur_mwh??null;
  const savingToday = currentMwh!=null&&cheapMwh!=null?Math.max(0,(retailKwh(currentMwh)-retailKwh(cheapMwh))*40):null;
  const minsUntilCheap = cheapHour!=null?(cheapHour-nowH)*60-nowM:null;
  const cheapNow   = minsUntilCheap!=null&&minsUntilCheap<=0;
  const cheapSoon  = minsUntilCheap!=null&&minsUntilCheap>0&&minsUntilCheap<=90;

  /* night window — cheapest hour between 22:00 and 06:00 */
  const nightPrices = prices.filter(p => p.hour!=null && (p.hour>=22||p.hour<6));
  const nightCheap  = [...nightPrices].sort((a,b)=>a.price_eur_mwh-b.price_eur_mwh)[0];
  const nightH      = nightCheap?.hour??null;
  const nightMwh    = nightCheap?.price_eur_mwh??null;

  const updatedMinsAgo = fetchedAt?Math.max(0,Math.floor((Date.now()-new Date(fetchedAt).getTime())/60000)):null;
  const updatedStr = updatedMinsAgo===null?null:updatedMinsAgo===0?"just now":`${updatedMinsAgo} min ago`;

  /* form handlers */
  async function submitNewsletter(e) {
    e.preventDefault();
    if (!nlEmail || nlState !== "idle") return;
    setNlState("loading");
    try {
      const r = await fetch(`${API}/api/newsletter/subscribe`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: nlEmail, language: lang }),
      });
      setNlState(r.ok ? "done" : "error");
    } catch { setNlState("error"); }
  }

  async function submitFluvius(e) {
    e.preventDefault();
    if (!fluviusEmail||fluviusState!=="idle") return;
    setFluviusState("loading");
    try { const r=await fetch(`${API}/api/leads`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:fluviusEmail,source:"fluvius_waitlist"})}); setFluviusState(r.ok?"done":"error"); } catch { setFluviusState("error"); }
  }

  const SUPPLIERS = [
    {name:"Engie",abbr:"EN",color:"#fff",bg:"#0066A1"},
    {name:"Luminus",abbr:"LU",color:"#1a1a1a",bg:"#FFB800"},
    {name:"Bolt",abbr:"⚡",color:"#fff",bg:"#1A1A2E"},
    {name:"TotalEnergies",abbr:"TE",color:"#fff",bg:"#EF3340"},
    {name:"Eneco",abbr:"EC",color:"#fff",bg:"#00A651"},
    {name:"Mega",abbr:"MG",color:"#fff",bg:"#7C3AED"},
    {name:"Octa+",abbr:"O+",color:"#fff",bg:"#F97316"},
  ];

  /* ── TICKER DATA ────────────────────────────────────────────── */
  const tickerItems = [
    currentMwh!=null && `⚡ Live price: ${Math.round(currentMwh)} €/MWh`,
    cheapHour!=null  && `🟢 Best window: ${fmtHour(cheapHour)}–${fmtHour(cheapWindowEnd??cheapHour+1)} · €${cheapMwh!=null?fmtKwh(cheapMwh):"—"}/kWh`,
    gasCurrent       && `🔥 Gas TTF: €${gasCurrent.price!=null?fmtNum1(gasCurrent.price):"—"}/MWh`,
    savingToday!=null&&savingToday>0.5 && `💶 Save €${fmtNum2(savingToday)} per 40 kWh charge today`,
    `🇧🇪 EPEX Spot Belgium · updated every 15 min`,
    siteStats?.registered_users && `👥 ${siteStats.registered_users}+ Belgian households tracking`,
  ].filter(Boolean);

  /* ─────────────────────────────────────────────────────────────
     RENDER
  ───────────────────────────────────────────────────────────── */
  return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:"'DM Sans',system-ui,sans-serif",color:C.text,overflowX:"hidden"}}>

      {/* ── NAV — transparent over hero, solid on scroll ─────────── */}
      <nav style={{
        position:"fixed",top:0,left:0,right:0,zIndex:200,
        background: scrolled ? C.navBg : "transparent",
        backdropFilter: scrolled ? "blur(12px)" : "none",
        borderBottom: scrolled ? `1px solid ${C.border}` : "none",
        boxShadow: scrolled ? "0 2px 20px rgba(0,0,0,0.08)" : "none",
        transition: "all 0.4s cubic-bezier(0.4,0,0.2,1)",
        padding:"0 clamp(14px,4vw,32px)",height:68,display:"flex",alignItems:"center",justifyContent:"space-between",
      }}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span className="sp-nav-flag" style={{fontSize:24}}>🇧🇪</span>
          <span style={{fontSize:18,fontWeight:900,letterSpacing:"-0.5px",color:scrolled?C.text:"#fff"}}>SmartPrice</span>
          <span className="sp-nav-live" style={{fontSize:9,color:"#22C55E",background:scrolled?"rgba(34,197,94,0.1)":"rgba(255,255,255,0.15)",border:scrolled?"1px solid rgba(34,197,94,0.3)":"1px solid rgba(255,255,255,0.3)",borderRadius:20,padding:"2px 8px",fontWeight:700,animation:"sp-pulse 2s ease infinite"}}>● LIVE</span>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <span className="sp-nav-theme"><ThemeSwitcher /></span>
          <LangSwitcher />
          <a className="sp-nav-extra" href="/ev-charging-belgium" style={{padding:"7px 16px",borderRadius:20,fontSize:12,fontWeight:700,background:scrolled?"rgba(34,197,94,0.08)":"rgba(255,255,255,0.12)",border:scrolled?"1px solid rgba(34,197,94,0.2)":"1px solid rgba(255,255,255,0.25)",color:scrolled?C.primary:"#fff",textDecoration:"none"}}>{L.navEv||"🚗 EV"}</a>
          <a className="sp-nav-extra" href="/business" style={{padding:"7px 16px",borderRadius:20,fontSize:12,fontWeight:700,background:scrolled?(isDark?"rgba(30,64,175,0.15)":"#EFF6FF"):"rgba(255,255,255,0.12)",border:scrolled?"1px solid rgba(30,64,175,0.25)":"1px solid rgba(255,255,255,0.25)",color:scrolled?(isDark?"#93C5FD":"#1E40AF"):"#fff",textDecoration:"none"}}>{L.navBusiness||"🏢 Business"}</a>
          <a className="sp-nav-extra" href="/ev-companies" style={{padding:"7px 16px",borderRadius:20,fontSize:12,fontWeight:700,background:scrolled?"rgba(217,119,6,0.10)":"rgba(255,255,255,0.12)",border:scrolled?"1px solid rgba(217,119,6,0.3)":"1px solid rgba(255,255,255,0.25)",color:scrolled?"#D97706":"#fff",textDecoration:"none"}}>{L.navEvCo||"⚡ EV API"}</a>
          <button className="sp-nav-dash" onClick={onGetStarted} style={{padding:"9px 22px",borderRadius:20,fontSize:13,fontWeight:800,background:scrolled?"linear-gradient(135deg,#16A34A,#22C55E)":"rgba(255,255,255,0.2)",color:"#fff",border:scrolled?"none":"1px solid rgba(255,255,255,0.35)",cursor:"pointer",boxShadow:scrolled?"0 4px 16px rgba(22,163,74,0.3)":"none"}}>
            {L.navDashboard||"Dashboard →"}
          </button>
        </div>
      </nav>

      {/* ── HERO — dark gradient, household copy on the left, live price card on the right ── */}
      <div className="sp-hero sp-hero-v2" style={{minHeight:"100vh",display:"flex",alignItems:"center",padding:"104px 32px 64px",position:"relative",overflow:"hidden"}}>

        {/* Decorative floating glow */}
        <div className="sp-blob sp-blob-1" />
        <div className="sp-blob sp-blob-2" />

        <div className="sp-hero-grid" style={{width:"min(1200px,100%)",margin:"0 auto",display:"grid",gridTemplateColumns:"1.04fr 0.96fr",gap:64,alignItems:"center",position:"relative",zIndex:1}}>

          {/* ── Left: household copy ── */}
          <div className="sp-hero-copy">
            <div style={{display:"flex",alignItems:"center",gap:9,color:"#62E0A2",fontSize:11,fontWeight:800,letterSpacing:"1.8px",textTransform:"uppercase"}}>
              <span style={{width:7,height:7,borderRadius:"50%",background:"#62E0A2",boxShadow:"0 0 15px #62E0A2"}} />
              {L.heroEyebrow||"Belgium · Day-ahead electricity"}
            </div>

            <h1 style={{fontSize:"clamp(38px,5.2vw,62px)",fontWeight:900,lineHeight:1.05,letterSpacing:"-2px",margin:"18px 0 16px",maxWidth:600,color:"#fff"}}>
              {L.slide0Headline||"Use energy when it costs "}<span style={{color:"#62E0A2"}}>{L.slide0Accent||"less."}</span>
            </h1>
            <p style={{maxWidth:480,color:"rgba(255,255,255,0.65)",fontSize:16,lineHeight:1.7,margin:"0 0 24px"}}>
              {L.slide0Intro||"See the cheapest hours, plan your EV charge, and understand what the changing electricity market means for your home."}
            </p>

            <div style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
              <button onClick={onGetStarted} style={{background:"#62E0A2",color:"#082017",fontWeight:800,borderRadius:10,padding:"13px 18px",display:"inline-flex",alignItems:"center",gap:9,border:"none",cursor:"pointer",fontSize:15,fontFamily:"inherit"}}>
                {L.slide0Cta||"See today's prices"} <span aria-hidden="true">→</span>
              </button>
              <a href="/business" style={{color:"#fff",fontWeight:750,borderRadius:10,padding:"12px 17px",border:"1px solid rgba(255,255,255,0.3)",background:"rgba(255,255,255,0.06)",textDecoration:"none",fontSize:15}}>
                {L.heroBusinessCta||"For business →"}
              </a>
            </div>

            <div style={{marginTop:32,paddingTop:20,borderTop:"1px solid rgba(255,255,255,0.11)",display:"flex",gap:20,alignItems:"center",flexWrap:"wrap",color:"#b1bfbc",fontSize:12}}>
              <span><strong style={{color:"#f5f8f6",fontSize:14}}>{L.proofFreeLabel||"Free"}</strong> {L.proofFreeSub||"to get started"}</span>
              <span style={{borderLeft:"1px solid rgba(255,255,255,0.11)",paddingLeft:20}}><strong style={{color:"#f5f8f6",fontSize:14}}>{L.proofBelgiumLabel||"Belgium"}</strong> {L.proofBelgiumSub||"focused"}</span>
              <span style={{borderLeft:"1px solid rgba(255,255,255,0.11)",paddingLeft:20}}><strong style={{color:"#f5f8f6",fontSize:14}}>{L.proofRefreshLabel||"15 min"}</strong> {L.proofRefreshSub||"market refresh"}</span>
            </div>

          </div>

          {/* ── Right: live price demo card ── */}
          <aside className="sp-hero-demo" aria-label="SmartPrice live price preview" style={{background:"linear-gradient(145deg,#10242e,#0b1922)",border:"1px solid rgba(255,255,255,0.14)",borderRadius:22,padding:24,boxShadow:"0 28px 80px rgba(0,0,0,0.24)",position:"relative",overflow:"hidden"}}>
            <div style={{position:"absolute",width:260,height:260,borderRadius:"50%",background:"rgba(56,180,123,0.12)",filter:"blur(70px)",right:-120,top:-150,pointerEvents:"none"}} />
            <div style={{position:"relative",display:"flex",justifyContent:"space-between",alignItems:"center",color:"#b3c2bf",fontSize:12}}>
              <span>{L.demoRegion||"Belgium · electricity"}</span>
              <span style={{color:"#62E0A2",fontSize:10,fontWeight:800,letterSpacing:"1px"}}>● {L.demoLive||"LIVE PRICE VIEW"}</span>
            </div>
            {currentMwh!=null ? (
              <>
                <div style={{position:"relative",margin:"28px 0 22px",display:"flex",alignItems:"flex-end",justifyContent:"space-between",gap:12}}>
                  <div>
                    <div style={{fontSize:11,color:"#9eb0ac",marginBottom:8}}>{L.demoCurrentLabel||"CURRENT WHOLESALE PRICE"}</div>
                    <div style={{display:"flex",alignItems:"baseline"}}>
                      <span style={{fontSize:"clamp(42px,5vw,60px)",fontWeight:800,letterSpacing:"-0.07em",lineHeight:1,color:"#fff"}}>{fmtKwh(currentMwh)}</span>
                      <span style={{fontSize:14,color:"#a9b9b6",margin:"0 0 7px 8px"}}>/kWh</span>
                    </div>
                  </div>
                  {currentLbl && <span style={{color:"#62E0A2",background:"rgba(98,224,162,0.1)",border:"1px solid rgba(98,224,162,0.22)",borderRadius:999,padding:"7px 10px",fontSize:11,fontWeight:750,whiteSpace:"nowrap"}}>{currentLbl}</span>}
                </div>
                {chartBars.length > 0 && (
                  <>
                    <div style={{height:114,display:"flex",gap:7,alignItems:"flex-end",borderBottom:"1px solid rgba(255,255,255,0.11)",padding:"4px 2px 0"}}>
                      {chartBars.map((b,i)=>{
                        const range = Math.max(1, barMax-barMin);
                        const pct = 18 + ((b.mwh-barMin)/range)*82;
                        return <i key={i} style={{flex:1,minWidth:8,borderRadius:"5px 5px 0 0",height:`${pct}%`,background:b.mwh>barMed?"linear-gradient(180deg,#d9a85d,#8c5a31)":"linear-gradient(180deg,#66e5a5,#238b64)",opacity:0.83}} />;
                      })}
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",color:"#80918e",fontSize:10,marginTop:8}}>
                      <span>{fmtHour(chartBars[0].hour)}</span>
                      <span>{fmtHour(chartBars[Math.floor(chartBars.length/2)].hour)}</span>
                      <span>{fmtHour(chartBars[chartBars.length-1].hour)}</span>
                    </div>
                  </>
                )}
                {cheapHour!=null && (
                  <div style={{marginTop:19,border:"1px solid rgba(98,224,162,0.2)",background:"rgba(98,224,162,0.07)",borderRadius:12,padding:14,display:"flex",justifyContent:"space-between",gap:15,alignItems:"center"}}>
                    <div>
                      <small style={{display:"block",color:"#a9b9b6",fontSize:10,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:5}}>{L.demoBestWindow||"Cheapest upcoming window"}</small>
                      <strong style={{fontSize:15,color:"#fff"}}>{cheapIsNow?(L.rightNowText||"Right now!"):`${fmtHour(cheapHour)} – ${fmtHour(cheapWindowEnd??cheapHour+1)}`}</strong>
                    </div>
                    <b onClick={()=>onNavigate?.("/ev-charging-belgium")} style={{color:"#62E0A2",fontSize:13,cursor:"pointer"}}>{L.demoPlanCharge||"Plan a charge →"}</b>
                  </div>
                )}
                <p style={{color:"#778984",fontSize:10,margin:"12px 0 0"}}>{L.demoDisclaimer||"Live Belgian EPEX wholesale price. Your final retail tariff may differ."}</p>
              </>
            ) : (
              <div style={{padding:"40px 0",textAlign:"center",color:"#9eb0ac",fontSize:13}}>{L.demoNoData||"Prices load in a moment…"}</div>
            )}
          </aside>
        </div>
      </div>

      {/* ── OPTIONS — five ways to use SmartPrice ───────────────────── */}
      <div id="sp-products" style={{background:isDark?"#0A1525":"#F0F7FF",borderTop:`1px solid ${isDark?"rgba(255,255,255,0.07)":"rgba(0,0,0,0.07)"}`,padding:"64px 32px 56px"}}>
        <div style={{maxWidth:1140,margin:"0 auto"}}>
          <div className="sp-animate" style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",gap:22,marginBottom:36,flexWrap:"wrap"}}>
            <div>
              <div style={{fontSize:11,fontWeight:800,color:C.primary,textTransform:"uppercase",letterSpacing:3,marginBottom:14}}>{L.optionsEyebrow||"One service · five ways to use it"}</div>
              <h2 style={{fontSize:"clamp(26px,3.5vw,40px)",fontWeight:900,color:C.text,letterSpacing:"-0.8px",lineHeight:1.15,margin:0,maxWidth:520}}>{L.optionsHeading||"Start with what you came here to do."}</h2>
            </div>
            <p style={{color:C.muted,fontSize:14,lineHeight:1.7,maxWidth:320,margin:0}}>{L.optionsSub||"Live Belgian prices stay free. Pick a path and go straight to the tool that fits."}</p>
          </div>

          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:14}}>
            {[
              { kicker:L.opt1Kicker||"01 · Household", title:L.opt1Title||"Check prices", desc:L.opt1Desc||"See today's prices and find the next cheaper hour for everyday energy use.", cta:L.opt1Cta||"Open price dashboard →", onClick:onGetStarted },
              { kicker:L.opt4Kicker||"04 · Fleets", title:L.opt4Title||"Review fleet costs", desc:L.opt4Desc||"Explore EV reimbursement and fleet audit tools for Belgian businesses.", cta:L.opt4Cta||"Open business tools →", path:"/business" },
              { kicker:L.opt2Kicker||"02 · EV drivers", title:L.opt2Title||"Plan a charge", desc:L.opt2Desc||"Compare charging windows and estimate the cost for your car.", cta:L.opt2Cta||"Open EV planner →", path:"/ev-charging-belgium" },
              { kicker:L.opt3Kicker||"03 · Home Assistant", title:L.opt3Title||"Automate at home", desc:L.opt3Desc||"Add SmartPrice sensors and use price levels in your own automations.", cta:L.opt3Cta||"See HACS setup →", path:"/api-docs" },
              { kicker:L.opt5Kicker||"05 · Developers", title:L.opt5Title||"Build with prices", desc:L.opt5Desc||"Bring public Belgian electricity price data into your product or service.", cta:L.opt5Cta||"Explore API options →", path:"/ev-companies" },
            ].map((o,i)=>(
              <div key={i} className="sp-animate sp-option-card" style={{transitionDelay:`${i*0.06}s`,minHeight:178,border:`1px solid ${isDark?C.border:"#dfe8e2"}`,borderRadius:15,padding:20,background:isDark?C.card:"#fff",display:"flex",flexDirection:"column",cursor:"pointer",transition:"transform 0.18s,border-color 0.18s,box-shadow 0.18s"}}
                onClick={()=>o.onClick?o.onClick():onNavigate?.(o.path)}
                onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow="0 12px 30px rgba(22,79,49,0.09)";}}
                onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="none";}}>
                <span style={{fontSize:10,color:"#178455",letterSpacing:"0.11em",textTransform:"uppercase",fontWeight:800}}>{o.kicker.replace(/^\d+\s*·\s*/, "")}</span>
                <h3 style={{margin:"11px 0 7px",fontSize:17,letterSpacing:"-0.03em",color:C.text}}>{o.title}</h3>
                <p style={{margin:0,color:C.muted,fontSize:12,lineHeight:1.55,flex:1}}>{o.desc}</p>
                <span style={{marginTop:15,fontSize:12,fontWeight:750,color:"#168256"}}>{o.cta}</span>
              </div>
            ))}
          </div>

          <div style={{display:"flex",justifyContent:"space-between",gap:18,alignItems:"center",borderTop:`1px solid ${isDark?C.border:"#dbe5de"}`,marginTop:28,paddingTop:16,color:C.muted,fontSize:11,flexWrap:"wrap"}}>
            <span><strong style={{color:C.text}}>{L.bottomlineMain||"Made for Belgium."}</strong> {L.bottomlineSub||"Clear market data, useful next steps, no clutter."}</span>
          </div>
        </div>
      </div>

      {/* ── FOOTER (compact) ─────────────────────────────────────── */}
      <footer style={{background:isDark?"#0A1220":"#0F172A",borderTop:"1px solid rgba(255,255,255,0.07)",padding:"28px 32px"}}>
        <div style={{maxWidth:1140,margin:"0 auto",display:"flex",justifyContent:"space-between",alignItems:"center",gap:"14px 28px",flexWrap:"wrap"}}>
          <div style={{fontSize:18,fontWeight:900,color:"#fff",letterSpacing:"-0.5px"}}>SmartPrice<span style={{color:"#22C55E"}}>.be</span></div>
          <nav style={{display:"flex",gap:"8px 20px",flexWrap:"wrap"}}>
            {[["Business","/business"],["EV charging","/ev-charging-belgium"],["Compare suppliers","/calculator/electricity"],["API","/api-docs"],["Privacy","#privacy"],["info@smartprice.be","mailto:info@smartprice.be"]].map(([l,h])=>(
              <a key={l} href={h}
                onClick={h==="#privacy"?e=>{e.preventDefault();window.dispatchEvent(new CustomEvent("showPrivacy"))}:undefined}
                style={{color:"rgba(255,255,255,0.65)",textDecoration:"none",fontSize:13,fontWeight:500}}>{l}</a>
            ))}
          </nav>
        </div>
        <div style={{maxWidth:1140,margin:"16px auto 0",fontSize:11,color:"rgba(255,255,255,0.35)"}}>© 2026 SmartPrice.be · Data: Energy-Charts.info · Elia Open Data (CC BY 4.0) · Updated every 15 min</div>
      </footer>

      {/* ── GLOBAL STYLES + ANIMATIONS ────────────────────────────── */}
      <style>{`
        * { box-sizing: border-box; }

        /* Animated hero gradient — Belgian enterprise navy */
        .sp-hero {
          background: linear-gradient(-45deg, #0B0F1A, #0F1E38, #071628, #1E3A8A, #0B1628, #0F1E38);
          background-size: 400% 400%;
          animation: sp-gradient 14s ease infinite;
          position: relative;
        }

        @keyframes sp-gradient {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        /* Floating blob decorations — background is overridden inline per
           hero scene; this transition makes that color change smooth */
        .sp-blob {
          position: absolute;
          border-radius: 50%;
          background: rgba(59,130,246,0.07);
          pointer-events: none;
          transition: background 1.2s ease;
        }
        .sp-blob-1 {
          width: 600px; height: 600px;
          top: -200px; right: -100px;
          animation: sp-float1 18s ease-in-out infinite;
        }
        .sp-blob-2 {
          width: 400px; height: 400px;
          bottom: -100px; left: -80px;
          animation: sp-float2 14s ease-in-out infinite;
        }
        .sp-blob-3 {
          width: 280px; height: 280px;
          top: 30%; left: 15%;
          animation: sp-float1 22s ease-in-out infinite reverse;
          opacity: 0.5;
        }
        @keyframes sp-float1 {
          0%,100% { transform: translate(0,0) scale(1); }
          33%  { transform: translate(30px,-40px) scale(1.04); }
          66%  { transform: translate(-20px,20px) scale(0.97); }
        }
        @keyframes sp-float2 {
          0%,100% { transform: translate(0,0) scale(1); }
          50%  { transform: translate(20px,-25px) scale(1.06); }
        }

        /* Glass card in hero */
        .sp-glass {
          background: rgba(255,255,255,0.12);
          border: 1px solid rgba(255,255,255,0.25);
          backdrop-filter: blur(16px);
        }

        /* Scroll-reveal animations */
        .sp-animate {
          opacity: 0;
          transform: translateY(40px);
          transition: opacity 0.8s cubic-bezier(0.16,1,0.3,1),
                      transform 0.8s cubic-bezier(0.16,1,0.3,1);
        }
        .sp-animate.sp-visible {
          opacity: 1;
          transform: translateY(0);
        }
        .sp-delay-1 { transition-delay: 0.12s; }
        .sp-delay-2 { transition-delay: 0.24s; }
        .sp-delay-3 { transition-delay: 0.36s; }
        .sp-delay-4 { transition-delay: 0.48s; }

        /* Pulse on LIVE badge */
        @keyframes sp-pulse {
          0%,100% { opacity: 1; }
          50%  { opacity: 0.5; }
        }

        /* Scroll indicator */
        .sp-scroll-indicator {
          position: absolute;
          bottom: 36px;
          left: 50%;
          transform: translateX(-50%);
          cursor: pointer;
          animation: sp-bounce 2.5s ease infinite;
        }
        .sp-scroll-chevron {
          width: 24px; height: 24px;
          border-right: 2.5px solid rgba(255,255,255,0.6);
          border-bottom: 2.5px solid rgba(255,255,255,0.6);
          transform: rotate(45deg);
          margin: auto;
        }
        @keyframes sp-bounce {
          0%,100% { transform: translateX(-50%) translateY(0); }
          50%  { transform: translateX(-50%) translateY(8px); }
        }

        /* Ticker */
        .sp-ticker-track {
          display: flex;
          animation: sp-ticker 30s linear infinite;
          width: max-content;
        }
        @keyframes sp-ticker {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }

        /* Enterprise card base */
        .sp-card-enterprise {
          background: ${C.card};
          border: 1px solid ${C.border};
          box-shadow: ${C.shadow};
          transition: box-shadow 0.3s ease, transform 0.3s ease;
        }
        .sp-card-enterprise:hover {
          box-shadow: 0 16px 48px rgba(16,185,129,0.12);
        }

        /* Skeleton shimmer */
        @keyframes sp-shimmer {
          0%,100% { opacity: 0.55; }
          50%      { opacity: 1; }
        }
        .sp-shimmer { animation: sp-shimmer 1.5s ease-in-out infinite; }

        /* Metric cards */
        .sp-metric-card {
          border-radius: 18px;
          padding: 22px 24px;
        }
        .sp-metric-green { background: rgba(22,163,74,0.04); border: 1px solid rgba(22,163,74,0.2); }
        .sp-metric-red   { background: rgba(220,38,38,0.03); border: 1px solid rgba(220,38,38,0.15); }
        .sp-metric-amber { background: rgba(217,119,6,0.04);  border: 1px solid rgba(217,119,6,0.2);  }

        /* CTAs */
        .sp-cta-primary {
          display: inline-block;
          padding: 14px 36px;
          border-radius: 30px;
          font-size: 15px;
          font-weight: 800;
          background: #FCD34D;
          color: #15803D;
          border: none;
          cursor: pointer;
          box-shadow: 0 6px 28px rgba(0,0,0,0.2);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }
        .sp-cta-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 36px rgba(0,0,0,0.25);
        }
        .sp-cta-ghost {
          display: inline-block;
          padding: 14px 28px;
          border-radius: 30px;
          font-size: 14px;
          font-weight: 700;
          background: rgba(255,255,255,0.12);
          color: #fff;
          border: 1px solid rgba(255,255,255,0.3);
          cursor: pointer;
          backdrop-filter: blur(8px);
          transition: background 0.2s;
        }
        .sp-cta-ghost:hover { background: rgba(255,255,255,0.2); }
        .sp-cta-green-solid {
          display: inline-block;
          padding: 13px 32px;
          border-radius: 30px;
          font-size: 15px;
          font-weight: 800;
          background: linear-gradient(135deg,#16A34A,#22C55E);
          color: #fff;
          border: none;
          cursor: pointer;
          box-shadow: 0 6px 24px rgba(22,163,74,0.3);
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .sp-cta-green-solid:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 32px rgba(22,163,74,0.4);
        }
        .sp-cta-outline-green {
          display: inline-block;
          padding: 10px 24px;
          border-radius: 24px;
          font-size: 14px;
          font-weight: 700;
          background: rgba(22,163,74,0.07);
          border: 1px solid rgba(22,163,74,0.25);
          color: #16A34A;
          cursor: pointer;
          text-decoration: none;
          transition: background 0.2s;
        }
        .sp-cta-outline-green:hover { background: rgba(22,163,74,0.14); }
        .sp-cta-outline-amber {
          display: inline-block;
          padding: 9px 20px;
          border-radius: 24px;
          font-size: 13px;
          font-weight: 700;
          background: rgba(249,115,22,0.08);
          border: 1px solid rgba(249,115,22,0.25);
          color: #F97316;
          text-decoration: none;
          transition: background 0.2s;
        }
        .sp-cta-outline-amber:hover { background: rgba(249,115,22,0.14); }

        input[type=range] { height: 6px; border-radius: 3px; }

        /* At-a-Glance table grid */
        .sp-glance-header {
          display: grid;
          grid-template-columns: 168px 130px 1fr 118px;
          gap: 12px;
          padding: 0 0 10px;
        }
        .sp-glance-row {
          display: grid;
          grid-template-columns: 168px 130px 1fr 118px;
          gap: 12px;
          padding: 13px 0;
          align-items: center;
        }

        /* Mobile — stack each row as a card */
        @media (max-width: 640px) {
          .sp-glance-header { display: none; }
          .sp-glance-row {
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 14px 0;
          }
          .sp-glance-row > div:first-child { margin-bottom: 2px; }
        }

        /* Prevent horizontal scroll from any fixed-width child */
        @media (max-width: 768px) {
          .sp-card-enterprise { overflow-x: hidden; }
        }

        /* Hero grid — stack copy above the demo card on narrow screens */
        @media (max-width: 860px) {
          .sp-hero-v2 { padding: 96px 20px 48px; min-height: auto; }
          .sp-hero-grid { grid-template-columns: 1fr !important; gap: 28px !important; }
          .sp-hero-demo { max-width: 560px; margin: 0 auto; }
        }
        @media (max-width: 640px) {
          .sp-hero-v2 { padding: 88px 18px 40px; }
        }
        /* Phones: keep the top bar to logo, theme, language and Dashboard */
        @media (max-width: 760px) {
          .sp-nav-extra { display: none !important; }
        }
        @media (max-width: 520px) {
          .sp-nav-live, .sp-nav-theme { display: none !important; }
          .sp-nav-dash { padding: 8px 12px !important; white-space: nowrap; }
        }
        @media (max-width: 380px) {
          .sp-nav-flag { display: none !important; }
        }

        /* Options grid already auto-fits via inline grid-template-columns */
      `}</style>
    </div>
  );
}
