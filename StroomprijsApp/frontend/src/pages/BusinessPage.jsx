/**
 * BusinessPage — /business
 * SmartPrice for Business — EV fleet charging cost page.
 */
import { useState, useEffect } from "react";

export default function BusinessPage({ onNavigate }) {
  // Internal links use this instead of a bare <a href> so clicking them swap
  // content client-side (App.jsx's history.pushState router) instead of a
  // full browser reload.
  const navTo = (path) => (e) => { e?.preventDefault?.(); onNavigate?.(path); };

  const [fleet, setFleet] = useState(20);
  const [km, setKm] = useState(1500);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "SmartPrice for Business — EV Fleet Charging";
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement("meta"); meta.setAttribute("name", "description"); document.head.appendChild(meta); }
    meta.setAttribute("content", "Understand EV fleet charging costs and explore SmartPrice's free Belgian fleet audit.");
  }, []);

  const currency = new Intl.NumberFormat("en-BE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const intFmt = new Intl.NumberFormat("en-BE");
  const perCar = Math.round(km * 0.2 * (0.2833 - 0.192) * 12);
  const saving = fleet * perCar;

  return (
    <div className="sp-biz">
      <header className="nav"><div className="wrap navin">
        <a className="brand" href="/" onClick={navTo("/")}>⚡ SmartPrice <span>Business</span></a>
        <nav className="links" aria-label="Main navigation">
          <a href="#calculator">Savings estimate</a>
          <a href="/session-calc" onClick={navTo("/session-calc")}>Session calculator</a>
          <a className="primary" href="/fleet-audit" onClick={navTo("/fleet-audit")}>Free fleet audit →</a>
        </nav>
      </div></header>

      <main>
        <section className="hero"><div className="wrap hero-in">
          <span className="pill">Belgian EV fleets · SmartPrice Business</span>
          <h1>Make EV charging costs easier to understand.</h1>
          <p>Compare charging sessions with hourly electricity prices, estimate your fleet's potential savings, and see whether a detailed reimbursement audit could help.</p>
          <div className="actions">
            <a className="btn btn-light" href="/fleet-audit" onClick={navTo("/fleet-audit")}>Start the free fleet audit →</a>
            <a className="btn btn-outline" href="#how-it-works">See how it works</a>
          </div>
        </div></section>

        <section className="trust"><div className="wrap trustin">
          <div><b>Free</b><span>Start with an instant fleet estimate</span></div>
          <div><b>Per session</b><span>Review charging time, energy and price</span></div>
          <div><b>Belgium</b><span>Built around the Belgian fleet context</span></div>
          <div><b>No signup</b><span>Try the online audit first</span></div>
        </div></section>

        <section className="section" id="how-it-works"><div className="wrap">
          <div className="intro">
            <span className="tag">A clear first step</span>
            <h2>From fleet details to a useful estimate</h2>
            <p>Start with a high-level view. If the numbers warrant it, move on to a session-level review.</p>
          </div>
          <div className="grid three">
            <article className="card"><span className="icon">🔎</span><h3>1. Describe your fleet</h3><p>Enter the number of EVs and average monthly distance in the free audit.</p></article>
            <article className="card"><span className="icon">⚡</span><h3>2. Review charging costs</h3><p>Use the session calculator to compare a charging session with the hourly market reference.</p></article>
            <article className="card"><span className="icon">📋</span><h3>3. Decide on a deeper audit</h3><p>Request a follow-up if you need help reviewing fleet charging and reimbursement records.</p></article>
          </div>
        </div></section>

        <section className="section soft" id="calculator"><div className="wrap">
          <div className="calc">
            <div>
              <span className="tag">Illustrative calculator</span>
              <h2>Explore a potential annual difference</h2>
              <p>Adjust the fleet size and driving distance to see how the estimate changes. Actual costs depend on charging behaviour, contract terms, taxes and network fees.</p>
              <div className="field">
                <label htmlFor="fleet">EVs in fleet <output id="fleetOut">{fleet}</output></label>
                <input id="fleet" type="range" min="2" max="150" value={fleet} onChange={e => setFleet(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="km">Average monthly km per car <output id="kmOut">{intFmt.format(km)} km</output></label>
                <input id="km" type="range" min="300" max="4000" step="100" value={km} onChange={e => setKm(Number(e.target.value))} />
              </div>
            </div>
            <div className="result" aria-live="polite">
              <small>Illustrative annual difference</small>
              <div className="amount">{currency.format(saving)}</div>
              <div>About {currency.format(perCar)} per vehicle / year</div>
              <p className="note">Planning estimate only. It uses a simplified per-kWh difference and does not guarantee savings or establish tax compliance. Request an audit for a review based on your situation.</p>
              <a className="btn btn-green" href="/fleet-audit" onClick={navTo("/fleet-audit")}>Get a free fleet audit →</a>
            </div>
          </div>
        </div></section>

        <section className="section"><div className="wrap">
          <div className="intro">
            <span className="tag">Tools for fleet teams</span>
            <h2>Choose what you need today</h2>
            <p>Start with a self-serve tool, then ask for help when you need more detail.</p>
          </div>
          <div className="grid three">
            <article className="card"><span className="icon">🧮</span><h3>Session calculator</h3><p>Review an individual charging session against the hourly EPEX reference.</p><a className="btn btn-green" href="/session-calc" onClick={navTo("/session-calc")}>Open calculator →</a></article>
            <article className="card"><span className="icon">🚗</span><h3>Free fleet audit</h3><p>Get a quick estimate using fleet size and average monthly distance.</p><a className="btn btn-green" href="/fleet-audit" onClick={navTo("/fleet-audit")}>Start free audit →</a></article>
            <article className="card"><span className="icon">📊</span><h3>Talk through your fleet</h3><p>Discuss whether a detailed review of your charging data is the right next step.</p><a className="btn btn-green" href="mailto:info@smartprice.be?subject=SmartPrice%20Business%20fleet%20audit">Contact SmartPrice →</a></article>
          </div>
        </div></section>

        <section className="section soft"><div className="wrap">
          <div className="intro"><span className="tag">Questions</span><h2>Before you start</h2></div>
          <div className="faq">
            <details><summary>Do I need to sign up for the first estimate?</summary><p>No. You can try the free fleet audit before deciding whether you need a more detailed review.</p></details>
            <details><summary>Does the estimate guarantee savings?</summary><p>No. It is an illustration based on simplified assumptions. Actual results vary with energy contracts, charging times, usage and applicable charges.</p></details>
            <details><summary>Does this page provide tax or legal advice?</summary><p>No. CIR 92 and reimbursement requirements depend on the facts of each case. Confirm your approach with your social secretariat or qualified adviser.</p></details>
            <details><summary>Can I review individual charging sessions?</summary><p>Yes. Open the SmartPrice session calculator to enter a session and view the hourly reference price.</p></details>
          </div>
        </div></section>

        <section className="section"><div className="wrap"><div className="cta">
          <span className="pill">Start with the free tool</span>
          <h2>See what your fleet estimate shows.</h2>
          <p>Use the instant audit as a first look, then decide whether a detailed review would be useful.</p>
          <a className="btn btn-light" href="/fleet-audit" onClick={navTo("/fleet-audit")}>Get the free fleet audit →</a>
        </div></div></section>
      </main>

      <footer className="footer"><div className="wrap footerin">
        <span>© SmartPrice.be · Business</span>
        <span><a href="/" onClick={navTo("/")}>Personal electricity prices</a> · <a href="mailto:info@smartprice.be">Contact</a></span>
      </div></footer>

      <style>{`
        .sp-biz{--ink:#0f172a;--muted:#526176;--blue:#1d4ed8;--green:#15803d;--line:#dce4ee;--wash:#f5f8fc;--white:#fff}
        .sp-biz,.sp-biz *{box-sizing:border-box}
        .sp-biz{margin:0;background:var(--white);color:var(--ink);font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
        .sp-biz a{color:inherit}.sp-biz button,.sp-biz input{font:inherit}
        .sp-biz .wrap{width:min(1120px,calc(100% - 40px));margin:auto}
        .sp-biz .nav{position:sticky;top:0;z-index:5;background:#fffffff2;backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
        .sp-biz .navin{min-height:68px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:9px 0}
        .sp-biz .brand{font-weight:850;font-size:19px;text-decoration:none;white-space:nowrap}
        .sp-biz .brand span{color:var(--blue)}
        .sp-biz .links{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
        .sp-biz .links a{padding:9px 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-size:14px;font-weight:700}
        .sp-biz .links .primary{background:var(--green);color:white;border-color:var(--green)}
        .sp-biz .hero{position:relative;overflow:hidden;background:radial-gradient(ellipse at 85% 15%,#2563eb 0,transparent 42%),linear-gradient(125deg,#0f172a,#172554 68%,#1e3a8a);color:white;padding:84px 0 74px}
        .sp-biz .hero:after{content:"";position:absolute;width:380px;height:380px;border:1px solid #ffffff20;border-radius:50%;right:-120px;bottom:-260px;box-shadow:0 0 0 45px #ffffff08,0 0 0 90px #ffffff06}
        .sp-biz .hero-in{position:relative;z-index:1;max-width:780px}
        .sp-biz .eyebrow{font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:#86efac}
        .sp-biz .pill{display:inline-flex;border:1px solid #ffffff45;border-radius:99px;background:#ffffff12;padding:5px 13px;color:#e2e8f0;font-size:13px;font-weight:700}
        .sp-biz .hero h1{max-width:760px;margin:20px 0 14px;font-size:clamp(36px,6vw,64px);line-height:1.04;letter-spacing:-.045em}
        .sp-biz .hero p{max-width:630px;color:#dbeafe;font-size:18px;margin:0 0 28px}
        .sp-biz .actions{display:flex;gap:12px;flex-wrap:wrap}
        .sp-biz .btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 20px;border:1px solid transparent;border-radius:999px;text-decoration:none;font-weight:800;cursor:pointer}
        .sp-biz .btn-light{background:white;color:#1e3a8a}
        .sp-biz .btn-outline{background:#ffffff12;color:white;border-color:#ffffff55}
        .sp-biz .btn-green{background:var(--green);color:white}
        .sp-biz .trust{background:#101b35;color:white}
        .sp-biz .trustin{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;padding:22px 0}
        .sp-biz .trust b{display:block;color:#86efac;font-size:21px}
        .sp-biz .trust span{display:block;color:#cbd5e1;font-size:13px;line-height:1.4}
        .sp-biz .section{padding:76px 0}
        .sp-biz .section.soft{background:var(--wash)}
        .sp-biz .intro{text-align:center;max-width:740px;margin:0 auto 34px}
        .sp-biz .intro h2{font-size:clamp(27px,4vw,40px);line-height:1.12;letter-spacing:-.03em;margin:8px 0 12px}
        .sp-biz .intro p{color:var(--muted);margin:0}
        .sp-biz .grid{display:grid;gap:18px}
        .sp-biz .three{grid-template-columns:repeat(3,minmax(0,1fr))}
        .sp-biz .two{grid-template-columns:repeat(2,minmax(0,1fr))}
        .sp-biz .card{background:white;border:1px solid var(--line);border-radius:20px;padding:24px;box-shadow:0 8px 28px #0f172a0a}
        .sp-biz .card h3{margin:5px 0 8px;font-size:19px}
        .sp-biz .card p,.sp-biz .card li{color:var(--muted)}
        .sp-biz .icon{font-size:26px}
        .sp-biz .card ul{padding-left:20px;margin:12px 0 0}
        .sp-biz .card li+li{margin-top:7px}
        .sp-biz .tag{display:inline-block;color:var(--blue);font-size:11px;font-weight:850;text-transform:uppercase;letter-spacing:.12em}
        .sp-biz .calc{display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:center;background:linear-gradient(135deg,#f0fdf4,#eff6ff);border:1px solid #cfe7d4;border-radius:24px;padding:clamp(22px,5vw,44px)}
        .sp-biz .calc h2{font-size:clamp(26px,4vw,38px);line-height:1.12;letter-spacing:-.03em;margin:9px 0 12px}
        .sp-biz .calc p{color:var(--muted)}
        .sp-biz .field{margin:20px 0}
        .sp-biz .field label{display:flex;justify-content:space-between;gap:12px;font-size:14px;font-weight:750}
        .sp-biz .field input{width:100%;margin-top:10px;accent-color:var(--green)}
        .sp-biz .result{padding:24px;border-radius:18px;background:white;border:1px solid #d5e8d8}
        .sp-biz .result small{display:block;color:var(--muted);font-weight:750;text-transform:uppercase;letter-spacing:.08em}
        .sp-biz .amount{font-size:clamp(42px,8vw,64px);font-weight:900;letter-spacing:-.06em;color:var(--green);line-height:1.2}
        .sp-biz .note{font-size:12px;color:#64748b!important;margin:12px 0 0}
        .sp-biz .faq{max-width:820px;margin:auto}
        .sp-biz .faq details{border-bottom:1px solid var(--line);padding:17px 0}
        .sp-biz .faq summary{font-weight:800;cursor:pointer}
        .sp-biz .faq details p{color:var(--muted);margin:10px 0 0}
        .sp-biz .cta{border-radius:24px;background:linear-gradient(125deg,#166534,#15803d 55%,#1d4ed8);padding:clamp(28px,6vw,56px);text-align:center;color:white}
        .sp-biz .cta h2{font-size:clamp(28px,4vw,42px);line-height:1.1;margin:8px 0}
        .sp-biz .cta p{max-width:620px;margin:0 auto 24px;color:#e2e8f0}
        .sp-biz .footer{border-top:1px solid var(--line);padding:24px 0;color:#64748b;font-size:13px}
        .sp-biz .footerin{display:flex;gap:15px;justify-content:space-between;flex-wrap:wrap}
        .sp-biz .footer a{color:#334155}
        @media(max-width:760px){
          .sp-biz .hero{padding:62px 0 54px}
          .sp-biz .trustin{grid-template-columns:repeat(2,1fr)}
          .sp-biz .section{padding:56px 0}
          .sp-biz .three,.sp-biz .two,.sp-biz .calc{grid-template-columns:1fr}
          .sp-biz .calc{gap:16px}
          .sp-biz .navin{align-items:flex-start}
          .sp-biz .links{width:100%}
          .sp-biz .links a{padding:8px 11px;font-size:13px}
        }
        @media(max-width:420px){
          .sp-biz .wrap{width:min(100% - 28px,1120px)}
          .sp-biz .trustin{gap:13px}
          .sp-biz .card{padding:20px}
          .sp-biz .hero p{font-size:16px}
        }
        @media(prefers-reduced-motion:reduce){
          .sp-biz *,.sp-biz *:before,.sp-biz *:after{animation-duration:.01ms!important;transition-duration:.01ms!important}
        }
      `}</style>
    </div>
  );
}
