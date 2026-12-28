/**
 * pages/ApiPage.jsx
 * Public API documentation for Home Assistant / developers
 * Route: /api-docs
 */
import { useState, useEffect } from "react";

const API = "https://api.smartprice.be";

const HA_KEY_DATE = "1 March 2027";

const JS_SNIPPET = `const res = await fetch("${API}/api/current");
const data = await res.json();
console.log(data.current.price_eur_mwh);`;

const PYTHON_SNIPPET = `import requests
data = requests.get("${API}/api/current").json()
print(data["current"]["price_eur_mwh"])`;

const HA_SNIPPET = `sensor:
  - platform: rest
    name: "EPEX Spot Belgium"
    resource: ${API}/api/current
    value_template: "{{ value_json.current.price_eur_kwh }}"
    unit_of_measurement: "€/kWh"
    scan_interval: 900
    json_attributes:
      - current`;

const NODE_RED_SNIPPET = `// HTTP Request node
// Method: GET
// URL: ${API}/api/current
// Return: a parsed JSON object

// Function node
const price = msg.payload.current.price_eur_mwh;
if (price < 50) {
  msg.payload = \`Cheap electricity: €\${price}/MWh\`;
  return msg;
}
return null;`;

const P1_PUSH_SNIPPET = `rest_command:
  push_p1_to_smartprice:
    url: ${API}/api/fluvius/push
    method: POST
    headers:
      x-api-key: "YOUR_SMARTPRICE_API_TOKEN"
      Content-Type: application/json
    payload: >
      {
        "power_w": {{ states('sensor.power_consumption_w') | int(0) }},
        "solar_w": {{ states('sensor.solar_power_w') | int(0) }},
        "energy_kwh": {{ states('sensor.energy_kwh_total') | float(0) }},
        "gas_m3": {{ states('sensor.gas_m3_total') | float(0) }}
      }

automation:
  - alias: "Push P1 to SmartPrice every 10s"
    trigger:
      platform: time_pattern
      seconds: "/10"
    action:
      service: rest_command.push_p1_to_smartprice`;

const P1_LATEST_RESPONSE = `{
  "reading": {
    "power_w": 1234,
    "solar_w": 456,
    "energy_kwh": 12345.678,
    "gas_m3": 1234.567,
    "recorded_at": "2026-06-19T08:00:00Z"
  },
  "epex": {
    "price_eur_kwh": 0.087,
    "charge_signal": "charge_now",
    "charge_threshold_eur_kwh": 0.12
  }
}`;

const P1_ENTITIES = `# Power consumption (W)
sensor.power_consumption        # DSMR component
sensor.p1_power_use             # Home Wizard P1
sensor.electricity_currently_delivered_1  # Slimme Meter

# Solar / return power (W)
sensor.power_production
sensor.p1_power_return

# Cumulative energy (kWh)
sensor.energy_consumption_total_kwh
sensor.p1_electricity_delivered_1

# Gas (m³)
sensor.gas_consumption_total
sensor.p1_gas_delivered`;

const ENDPOINTS = [
  {
    path: "/api/current",
    desc: "Belgian EPEX price for the current hour, in both price units. Prices come in 15-minute slots; this returns the first slot of the hour.",
    response: `{
  "success": true,
  "current": {
    "timestamp": "2026-12-13T13:00:00.000Z",
    "price_eur_mwh": 145.2,
    "price_eur_kwh": 0.1452,
    "source": "Energy-Charts",
    "day": "today",
    "hour": 14,
    "hour_label": "14:00",
    "is_current": true,
    "is_negative": false,
    "price_category": "expensive"
  },
  "timestamp": "2026-12-13T13:12:00.000Z"
}`,
  },
  {
    path: "/api/prices/today",
    desc: "All of today's prices in 15-minute slots, with summary statistics. Tomorrow's prices are included once they are published, usually around 14:30 Belgian time. Until then, stats.tomorrow is null.",
    response: `{
  "success": true,
  "source": "Energy-Charts",
  "data": [{
    "timestamp": "2026-12-13T14:00:00.000Z",
    "price_eur_mwh": 82.4,
    "price_eur_kwh": 0.0824,
    "day": "today",
    "hour": 15,
    "hour_label": "15:00",
    "is_negative": false
  }],
  "stats": {
    "today": { "min": 18.2, "max": 206.0, "avg": 94.7, "negative_hours": 0 },
    "tomorrow": null
  }
}`,
  },
  {
    path: "/api/cheapest?hours=5",
    desc: "The cheapest upcoming 15-minute slots, lowest price first. The hours query parameter sets how many slots to return (default 5).",
    response: `{
  "success": true,
  "cheapest_hours": [{
    "timestamp": "2026-12-13T22:00:00.000Z",
    "price_eur_mwh": 18.2,
    "price_eur_kwh": 0.0182,
    "hour_label": "23:00",
    "is_negative": false
  }]
}`,
  },
  {
    path: "/api/health",
    desc: "Service health, including whether price data is up to date. Response shortened.",
    response: `{
  "status": "ok",
  "version": "2.0.0",
  "checks": {
    "database": { "status": "ok" },
    "epex": { "status": "ok", "points": 96, "stale": false }
  }
}`,
  },
];

function CopyButton({ text, label = "Copy", className = "" }) {
  const [status, setStatus] = useState(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied");
    } catch {
      setStatus("Select and copy");
    }
    setTimeout(() => setStatus(null), 1300);
  };
  return <button type="button" className={`button ${className}`} onClick={copy}>{status || label}</button>;
}

function KeyForm() {
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | done | error | limit
  const submit = async (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setState("bademail"); return; }
    setState("sending");
    try {
      const lang = (localStorage.getItem("sp_lang") || "en").slice(0, 2);
      const r = await fetch(`${API}/api/keys/request`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), lang, website: hp, source: "api-docs" }) });
      setState(r.ok ? "done" : r.status === 429 ? "limit" : "error");
    } catch { setState("error"); }
  };
  if (state === "done") return <div className="keydone">✓ Check your inbox: we sent your key to <strong>{email.trim()}</strong>. It can take a minute; look in spam too.</div>;
  return (
    <form className="keyform" onSubmit={submit} noValidate>
      <input type="email" required placeholder="you@example.com" value={email} onChange={e => { setEmail(e.target.value); if (state !== "sending") setState("idle"); }} aria-label="Email address" autoComplete="email" />
      <input type="text" name="website" value={hp} onChange={e => setHp(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }} />
      <button type="submit" className="button keybtn" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Email me a free key"}</button>
      {state === "bademail" && <div className="keyerr">Enter a valid email address.</div>}
      {state === "limit" && <div className="keyerr">Too many requests. Try again later, or check your inbox for the key we already sent.</div>}
      {state === "error" && <div className="keyerr">Sending failed. Please email <a href="mailto:info@smartprice.be">info@smartprice.be</a>.</div>}
    </form>
  );
}

function CodeCard({ title, code }) {
  return (
    <article className="codecard">
      <CopyButton text={code} className="copy" />
      <h3>{title}</h3>
      <pre>{code}</pre>
    </article>
  );
}

function Endpoint({ path, desc, response, open }) {
  return (
    <details className="endpoint" open={open}>
      <summary><span className="method">GET</span><span className="path">{path}</span><span className="chevron" aria-hidden="true" /></summary>
      <div className="endpoint-body"><p>{desc}</p>{response && <pre className="response">{response}</pre>}</div>
    </details>
  );
}

export default function ApiPage({ onGetStarted }) {
  useEffect(() => {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    document.title = "Free Belgian Energy Price API — EPEX Spot, EV, Gas | SmartPrice.be";
    const desc = document.querySelector("meta[name='description']");
    if (desc) desc.setAttribute("content", "Free REST API for live Belgian EPEX Spot electricity prices, TTF gas prices, and EV charging data. Works with Home Assistant, Node-RED, and any developer integration.");
    const canonical = document.getElementById("canonical-tag");
    if (canonical) canonical.setAttribute("href", "https://smartprice.be/api-docs");
    return () => { document.title = "SmartPrice.be — Belgium Real-Time Electricity & Gas Prices"; };
  }, []);

  return (
    <div className="sp-api">
      <header className="nav"><div className="wrap navin">
        <a className="brand" href="/">🇧🇪 SmartPrice <span>API</span></a>
        <button type="button" className="button" onClick={onGetStarted}>Open dashboard →</button>
      </div></header>

      <main className="wrap">
        <section className="hero">
          <span className="pill">🔓 Public price endpoints · Free API key for Home Assistant · JSON</span>
          <h1>Belgian energy data,<br />ready to integrate.</h1>
          <p>Read Belgian EPEX Spot prices from any server or application. Home Assistant and Node-RED snippets below are examples; public price endpoints require no authentication. The SmartPrice Home Assistant integration uses a <a href="#key">free API key</a>.</p>
          <div className="base">
            <div><small>Base URL</small><code>{API}</code></div>
            <CopyButton text={API} label="Copy base URL" />
          </div>
          <div className="info"><strong>Browser CORS:</strong> Browser-based clients must use an allowed origin. Server-side clients such as curl and backend services can call the public endpoints without browser CORS restrictions.</div>
        </section>

        <section className="section" id="key">
          <div className="keybox">
            <h2>Free API key</h2>
            <p>Using the <strong>SmartPrice Home Assistant integration</strong>? It needs a free key from {HA_KEY_DATE}. Enter your email and we send you one. No password, no payment.</p>
            <KeyForm />
            <ol className="keysteps">
              <li><strong>Home Assistant:</strong> Settings → Devices &amp; services → SmartPrice Belgium → Configure, and paste the key.</li>
              <li><strong>Your own scripts:</strong> send the key in the <code>X-SmartPrice-Key</code> header. Keyed callers get their own rate-limit bucket.</li>
            </ol>
            <p className="keynote">The public price endpoints below stay open without a key. We use your email only to send the key and important API notices.</p>
          </div>
        </section>

        <section className="section">
          <h2>01 · Quick start</h2>
          <p>Try the current price endpoint in the language you use.</p>
          <div className="quick">
            <CodeCard title="curl" code={`curl ${API}/api/current`} />
            <CodeCard title="JavaScript" code={JS_SNIPPET} />
            <CodeCard title="Python" code={PYTHON_SNIPPET} />
          </div>
          <div className="notice">The API reports wholesale EPEX prices. <strong>145.2 €/MWh = 0.1452 €/kWh.</strong> Supplier charges, network costs and taxes are not included.</div>
        </section>

        <section className="section">
          <h2>02 · Endpoints</h2>
          <p>Examples below show the response shape. Timestamps and prices are sample data.</p>
          {ENDPOINTS.map((e, i) => <Endpoint key={e.path} {...e} open={i === 0} />)}
        </section>

        <section className="section">
          <h2>03 · Home Assistant REST sensor</h2>
          <p>Add the REST integration to <code>configuration.yaml</code>. No custom component needed.</p>
          <CodeCard title="configuration.yaml" code={HA_SNIPPET} />
          <div className="notice">Use the field name <code>price_eur_kwh</code> for €/kWh or <code>price_eur_mwh</code> for €/MWh. Direct callers are limited to one request per endpoint per 15 minutes, so keep <code>scan_interval</code> at 900 or higher.</div>
        </section>

        <section className="section">
          <h2>04 · Node-RED and n8n</h2>
          <p>Point an HTTP Request node at any price endpoint. No headers required.</p>
          <CodeCard title="Node-RED" code={NODE_RED_SNIPPET} />
        </section>

        <section className="section" id="fluvius">
          <h2>05 · Fluvius P1 smart meter</h2>
          <p>Push readings from your digital meter's P1 port to see live consumption, solar export and a charge signal in your dashboard.</p>
          <div className="notice">
            <strong>An API token is required for this section only.</strong> Meter readings are tied to your account, so send your token in the <code>x-api-key</code> header. It is separate from your password and can be revoked.
            <div className="notice-action"><button type="button" className="button" onClick={onGetStarted}>Sign in → Profile → Generate API token</button></div>
          </div>
          <CodeCard title="configuration.yaml · push every 10 seconds" code={P1_PUSH_SNIPPET} />
          <Endpoint path="/api/fluvius/latest" desc="Your latest reading, with a signal that says when the price is low enough to charge." response={P1_LATEST_RESPONSE} />
          <Endpoint path="/api/fluvius/history?hours=24" desc="Readings grouped into 5-minute buckets for the last 24 hours. The maximum is 168 hours (7 days)." />
          <CodeCard title="Common P1 entity names" code={P1_ENTITIES} />
        </section>

        <section className="section">
          <h2>06 · Usage notes</h2>
          <div className="panel"><table className="table"><tbody>
            <tr><td>Authentication</td><td>Not required for public price endpoints. The Home Assistant integration needs a <a href="#key">free API key</a> from {HA_KEY_DATE}; send it in the <code>X-SmartPrice-Key</code> header.</td></tr>
            <tr><td>Rate limit</td><td>Direct callers: one request per endpoint per 15 minutes. SmartPrice website traffic is exempt.</td></tr>
            <tr><td>Price updates</td><td>Prices are set a day ahead in 15-minute slots. Tomorrow's usually appear around 14:30 Belgian time.</td></tr>
            <tr><td>Data units</td><td><code>price_eur_mwh</code> is €/MWh; <code>price_eur_kwh</code> is €/kWh.</td></tr>
            <tr><td>License</td><td>Data from <a href="https://energy-charts.info" target="_blank" rel="noopener noreferrer">Energy-Charts.info</a> (Fraunhofer ISE) and Elia Open Data under CC BY 4.0. Attribute the source in your application; verify source terms when redistributing.</td></tr>
            <tr><td>Browser access</td><td>Cross-origin browser calls depend on the configured CORS allowlist. Server-side calls are not subject to browser CORS.</td></tr>
            <tr><td>High volume</td><td>For high-volume or commercial use, contact <a href="mailto:info@smartprice.be">info@smartprice.be</a>.</td></tr>
          </tbody></table></div>
        </section>
      </main>

      <footer className="footer"><div className="wrap footerin">
        <span>SmartPrice.be API · Public Belgian energy price data</span>
        <span><a href="/ev-charging-belgium">EV planner</a> · <a href="mailto:info@smartprice.be">Support</a></span>
      </div></footer>

      <style>{`
        .sp-api{--bg:#07111f;--panel:#0e1b2d;--panel2:#0a1524;--line:#21344d;--text:#eef5ff;--muted:#a3b2c6;--teal:#4ee0c1;--blue:#82c3ff;--green:#81e1a9;min-height:100vh;background:var(--bg);color:var(--text);font:15px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
        .sp-api,.sp-api *{box-sizing:border-box}
        .sp-api a{color:var(--blue)}
        .sp-api .wrap{width:min(980px,calc(100% - 40px));margin:auto}
        .sp-api .nav{position:sticky;top:0;z-index:4;background:#07111fee;backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
        .sp-api .navin{min-height:64px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .sp-api .brand{text-decoration:none;color:var(--text);font-weight:900}
        .sp-api .brand span{color:var(--teal)}
        .sp-api .hero{padding:55px 0 32px}
        .sp-api .pill{display:inline-flex;border:1px solid #1d5b55;background:#0d2928;border-radius:999px;padding:5px 12px;color:#a6f1dc;font-size:12px;font-weight:800}
        .sp-api .hero h1{font-size:clamp(34px,5vw,55px);line-height:1.04;letter-spacing:-.045em;margin:15px 0 12px}
        .sp-api .hero p{color:#bac9dc;max-width:730px;font-size:16px;margin:0}
        .sp-api .base{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:16px 18px;margin-top:25px;border:1px solid var(--line);border-radius:15px;background:linear-gradient(120deg,#0e1b2d,#0b1727)}
        .sp-api .base small{display:block;color:var(--muted);font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800}
        .sp-api .base code{font-size:15px;color:var(--blue)}
        .sp-api .button{border:1px solid #31506e;background:#11243a;border-radius:10px;color:#dff4ff;padding:8px 11px;font-family:inherit;font-weight:750;font-size:12px;cursor:pointer}
        .sp-api .button:hover{border-color:var(--teal)}
        .sp-api .section{padding:24px 0 10px;scroll-margin-top:64px}
        .sp-api .section h2{font-size:21px;margin:0 0 12px;color:var(--teal);letter-spacing:-.02em}
        .sp-api .section>p{color:var(--muted);margin:0 0 17px}
        .sp-api .quick{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
        .sp-api .codecard{position:relative;background:var(--panel2);border:1px solid var(--line);border-radius:14px;padding:16px;min-width:0}
        .sp-api .codecard h3{margin:0 0 14px;padding-right:70px;color:#dcecff;font-size:13px}
        .sp-api .codecard pre{margin:0;overflow:auto;white-space:pre;color:#91d7ff;font:12px/1.65 ui-monospace,SFMono-Regular,Consolas,monospace}
        .sp-api .copy{position:absolute;right:9px;top:9px}
        .sp-api .info{margin-top:14px;padding:12px 14px;border:1px solid #5b4b22;background:#2d2410;border-radius:12px;color:#f5dc9e;font-size:12px}
        .sp-api .notice{margin:12px 0;padding:13px 15px;border:1px solid #244362;background:#0d2035;border-radius:12px;color:#bbd5ee;font-size:13px}
        .sp-api .notice strong{color:#e9f4ff}
        .sp-api .notice-action{margin-top:10px}
        .sp-api .endpoint{border:1px solid var(--line);border-radius:14px;background:var(--panel);margin:10px 0;overflow:hidden}
        .sp-api .endpoint summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:12px;padding:14px 16px}
        .sp-api .endpoint summary::-webkit-details-marker{display:none}
        .sp-api .method{color:var(--green);font:800 11px ui-monospace,monospace;border:1px solid #286043;background:#10261d;border-radius:6px;padding:3px 7px}
        .sp-api .path{font:13px ui-monospace,monospace;color:var(--blue);flex:1;min-width:0;overflow-wrap:anywhere}
        .sp-api .chevron{color:var(--muted)}
        .sp-api .chevron:before{content:"+"}
        .sp-api .endpoint[open] .chevron:before{content:"−"}
        .sp-api .endpoint-body{border-top:1px solid var(--line);padding:14px 16px 16px}
        .sp-api .endpoint-body p{margin:0 0 12px;color:var(--muted);font-size:13px}
        .sp-api .endpoint-body p:last-child{margin-bottom:0}
        .sp-api .response{margin:0;background:#08121f;border:1px solid #1b2b40;border-radius:10px;padding:14px;overflow:auto;color:#b5edcb;font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace}
        .sp-api .panel{border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:14px}
        .sp-api .table{width:100%;border-collapse:collapse;font-size:13px}
        .sp-api .table td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}
        .sp-api .table tr:last-child td{border-bottom:0}
        .sp-api .table td:first-child{color:#d9e7f6;font-weight:750}
        .sp-api .table td:last-child{color:var(--muted)}
        .sp-api .footer{margin-top:42px;border-top:1px solid var(--line);padding:20px 0;color:var(--muted);font-size:12px}
        .sp-api .footerin{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .sp-api .keybox{border:1px solid #1d5b55;background:linear-gradient(120deg,#0d2928,#0e1b2d);border-radius:16px;padding:20px 22px}
        .sp-api .keybox h2{margin-bottom:8px}
        .sp-api .keybox>p{color:#bac9dc;margin:0 0 14px}
        .sp-api .keyform{position:relative;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
        .sp-api .keyform input[type=email]{flex:1 1 240px;min-width:0;padding:11px 13px;border-radius:10px;border:1px solid #31506e;background:#08121f;color:var(--text);font:inherit;font-size:14px}
        .sp-api .keyform input[type=email]:focus{outline:none;border-color:var(--teal)}
        .sp-api .keybtn{padding:11px 16px;font-size:13px;background:#14544b;border-color:#2b8a78;color:#e8fff8}
        .sp-api .keybtn:disabled{opacity:.7;cursor:default}
        .sp-api .keyerr{flex-basis:100%;color:#ffb4a8;font-size:12px}
        .sp-api .keydone{padding:12px 14px;border:1px solid #286043;background:#10261d;border-radius:10px;color:#b5edcb;font-size:14px}
        .sp-api .keysteps{margin:16px 0 8px;padding-left:20px;color:var(--muted);font-size:13px}
        .sp-api .keysteps li{margin-bottom:5px}
        .sp-api .keynote{color:var(--muted);font-size:12px;margin:0}
        @media(max-width:760px){
          .sp-api .quick{grid-template-columns:minmax(0,1fr)}
          .sp-api .hero{padding-top:40px}
          .sp-api .wrap{width:calc(100% - 30px)}
        }
      `}</style>
    </div>
  );
}
