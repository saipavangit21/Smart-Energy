/**
 * pages/seo/EvChargingPage.jsx
 * Route: /ev-charging-belgium
 * SEO target: "cheap EV charging Belgium", "best time to charge EV Belgium"
 * Live EPEX price, cheapest upcoming hours and a charge cost planner.
 */
import { useState, useEffect, useMemo } from "react";
import { useLanguage } from "../../context/LanguageContext";
import LangSwitcher from "../../components/LangSwitcher";

const API = import.meta.env.VITE_API_URL || "https://api.smartprice.be";

const EV_MODELS = [
  { name: "Tesla Model 3 SR", kwh: 57.5, charger: 11 },
  { name: "Tesla Model 3 LR", kwh: 75,   charger: 11 },
  { name: "VW ID.4",          kwh: 77,   charger: 11 },
  { name: "Peugeot e-208",    kwh: 50,   charger: 11 },
  { name: "Renault Zoe",      kwh: 52,   charger: 22 },
  { name: "Hyundai Ioniq 5",  kwh: 72.5, charger: 11 },
  { name: "Kia EV6",          kwh: 77.5, charger: 11 },
  { name: "BMW i4",           kwh: 80.5, charger: 11 },
  { name: "Volvo EX40",       kwh: 69,   charger: 11 },
];

const CONTENT = {
  en: {
    navStations: "Charging stations", navApi: "Home Assistant & API", navPlan: "Plan a charge ↓",
    tag: "🚘 EV charging · Belgium",
    title: "Choose a better time to charge.",
    intro: "Compare hourly EPEX prices, estimate the energy-only cost for your battery, and plan a charging window around your target charge level.",
    planCta: "Plan a charge", stationsCta: "Find public stations",
    nowLabel: "Current Belgian EPEX price",
    tiers: { negative: "Negative price", veryCheap: "Very low price", cheap: "Low price", moderate: "Moderate price", expensive: "High price", peak: "Peak price" },
    wholesaleNote: "EPEX wholesale price only. Your retail price can also include supplier fees, grid charges and taxes.",
    loading: "Loading live prices…", unavailable: "Live prices are unavailable right now. Please try again in a few minutes.",
    hoursKicker: "Plan around your deadline", hoursTitle: "Upcoming lower-price hours",
    hoursDesc: "The three cheapest hours ahead, averaged from live EPEX prices", apiDetails: "API details →",
    today: "Today", tomorrow: "Tomorrow",
    calcKicker: "EV charge planner", calcTitle: "Estimate a charge at different hours",
    calcDesc: "Set your battery and charge levels to estimate the energy you need.", basis: "EPEX energy component only",
    vehicle: "Vehicle", custom: "Custom", charger: "Charger power", battery: "Battery size", sessions: "Charging sessions / year",
    from: "Current charge", to: "Target charge",
    resultKicker: "Estimated cost · live upcoming prices", atPower: "at", lower: "Lowest hour", average: "Average", peak: "Peak hour",
    saving: "Difference between the lowest and peak hour:", perCharge: "per charge", perYear: "/ year at selected sessions",
    disclaimer: "Estimate multiplies the battery energy needed by one EPEX wholesale price, even when charging takes several hours. It excludes charging losses, supplier mark-up, grid charges, taxes and public charging tariffs. The yearly figure assumes the same price difference for every session. A negative EPEX price does not mean your total electricity bill is free or negative.",
    nlKicker: "Free weekly digest", nlTitle: "Get next week's cheapest hours by email", nlDesc: "EPEX stats once a week. No account needed.",
    nlPlaceholder: "your@email.com", nlSubmit: "Send me the digest →", nlDone: "You're subscribed. You can unsubscribe with one click at any time.", nlError: "Something went wrong. Please try again.",
    tipsKicker: "Practical charging notes", tipsTitle: "Keep the comparison grounded",
    tips: [
      ["Check your contract", "Dynamic contracts pass through hourly prices differently. Check the supplier's fees and terms."],
      ["Plan for departure", "Set the required charge level and finish time before shifting charging to a cheaper window."],
      ["Account for grid costs", "In Flanders, a high monthly 15-minute peak can affect network charges. Consider other large loads."],
      ["Use automation carefully", "Read live price data and use a safe charger control with a manual override."],
    ],
    compare: "Compare dynamic EV-friendly plans →",
    haKicker: "Connect your own tools", haTitle: "Use SmartPrice with Home Assistant",
    haDesc: "Read Belgian prices from the public REST API and build automations that match your charger and household.", haCta: "View API examples →",
    faqTitle: "EV charging questions",
    faq: [
      ["Are these full retail charging costs?", "No. The calculator illustrates the EPEX energy component only. Supplier fees, grid charges, taxes, charger losses and public-station tariffs may change the final amount."],
      ["Does a negative EPEX price mean charging is free?", "Not necessarily. A negative wholesale market price does not remove other contract and network charges. Check your supplier's tariff."],
      ["How are annual differences calculated?", "The planner multiplies the per-charge difference by your selected annual session count. It is an illustration, not a savings guarantee."],
    ],
    footer: "EV charging planner", footerData: "Data: Energy-Charts.info (CC BY 4.0)", apiDocs: "API documentation", contact: "Contact",
  },
  nl: {
    navStations: "Laadstations", navApi: "Home Assistant & API", navPlan: "Plan een laadbeurt ↓",
    tag: "🚘 Elektrisch laden · België",
    title: "Kies een beter moment om te laden.",
    intro: "Vergelijk EPEX-prijzen per uur, schat de energiekost voor uw batterij en plan een laadmoment volgens uw gewenste laadniveau.",
    planCta: "Plan een laadbeurt", stationsCta: "Zoek publieke laadstations",
    nowLabel: "Huidige Belgische EPEX-prijs",
    tiers: { negative: "Negatieve prijs", veryCheap: "Zeer lage prijs", cheap: "Lage prijs", moderate: "Gemiddelde prijs", expensive: "Hoge prijs", peak: "Piekprijs" },
    wholesaleNote: "Alleen de EPEX-groothandelsprijs. Uw eindprijs kan ook leverancierskosten, netkosten en belastingen bevatten.",
    loading: "Live prijzen laden…", unavailable: "Live prijzen zijn nu niet beschikbaar. Probeer het over enkele minuten opnieuw.",
    hoursKicker: "Plan rond uw vertrektijd", hoursTitle: "Komende goedkopere uren",
    hoursDesc: "De drie goedkoopste komende uren, gemiddeld uit live EPEX-prijzen", apiDetails: "API-details →",
    today: "Vandaag", tomorrow: "Morgen",
    calcKicker: "EV-laadplanner", calcTitle: "Schat een laadbeurt op verschillende uren",
    calcDesc: "Stel uw batterij en laadniveaus in om de benodigde energie te schatten.", basis: "Alleen EPEX-energiecomponent",
    vehicle: "Voertuig", custom: "Aangepast", charger: "Laadvermogen", battery: "Batterijcapaciteit", sessions: "Laadbeurten / jaar",
    from: "Huidig laadniveau", to: "Gewenst laadniveau",
    resultKicker: "Geschatte kost · live komende prijzen", atPower: "aan", lower: "Goedkoopste uur", average: "Gemiddeld", peak: "Piekuur",
    saving: "Verschil tussen het goedkoopste uur en het piekuur:", perCharge: "per laadbeurt", perYear: "/ jaar bij het gekozen aantal laadbeurten",
    disclaimer: "De schatting vermenigvuldigt de benodigde batterij-energie met één EPEX-groothandelsprijs, ook als het laden meerdere uren duurt. Laadverliezen, leveranciersmarge, netkosten, belastingen en publieke laadtarieven zijn niet inbegrepen. Het jaarbedrag gaat uit van hetzelfde prijsverschil bij elke laadbeurt. Een negatieve EPEX-prijs betekent niet dat uw totale elektriciteitsfactuur gratis of negatief is.",
    nlKicker: "Gratis wekelijkse update", nlTitle: "Ontvang de goedkoopste uren van volgende week per e-mail", nlDesc: "Eén keer per week EPEX-cijfers. Geen account nodig.",
    nlPlaceholder: "uw@email.be", nlSubmit: "Stuur mij de update →", nlDone: "U bent ingeschreven. U kunt zich altijd met één klik uitschrijven.", nlError: "Er ging iets mis. Probeer het opnieuw.",
    tipsKicker: "Praktische laadtips", tipsTitle: "Vergelijk realistisch",
    tips: [
      ["Controleer uw contract", "Dynamische contracten rekenen uurprijzen op verschillende manieren door. Controleer de kosten en voorwaarden van de leverancier."],
      ["Plan uw vertrek", "Bepaal het gewenste laadniveau en de eindtijd voordat u het laden naar een goedkoper moment verschuift."],
      ["Houd rekening met netkosten", "In Vlaanderen kan een hoge maandelijkse kwartierpiek uw netkosten beïnvloeden. Let op andere grote verbruikers."],
      ["Automatiseer voorzichtig", "Gebruik live prijsdata met een veilige laadsturing die u ook handmatig kunt overnemen."],
    ],
    compare: "Vergelijk dynamische EV-vriendelijke contracten →",
    haKicker: "Koppel uw eigen tools", haTitle: "Gebruik SmartPrice met Home Assistant",
    haDesc: "Lees Belgische prijzen uit de publieke REST API en maak automatiseringen die passen bij uw lader en huishouden.", haCta: "Bekijk API-voorbeelden →",
    faqTitle: "Vragen over elektrisch laden",
    faq: [
      ["Zijn dit de volledige laadkosten?", "Nee. De calculator toont alleen de EPEX-energiecomponent. Leverancierskosten, netkosten, belastingen, laadverliezen en tarieven van publieke laadstations kunnen het eindbedrag wijzigen."],
      ["Is laden gratis bij een negatieve EPEX-prijs?", "Niet noodzakelijk. Bij een negatieve groothandelsprijs blijven andere contract- en netkosten gelden. Controleer het tarief van uw leverancier."],
      ["Hoe wordt het jaarlijkse verschil berekend?", "De planner vermenigvuldigt het verschil per laadbeurt met het gekozen aantal laadbeurten per jaar. Het is een illustratie, geen garantie op besparing."],
    ],
    footer: "EV-laadplanner", footerData: "Data: Energy-Charts.info (CC BY 4.0)", apiDocs: "API-documentatie", contact: "Contact",
  },
  fr: {
    navStations: "Bornes de recharge", navApi: "Home Assistant & API", navPlan: "Planifier une charge ↓",
    tag: "🚘 Recharge VE · Belgique",
    title: "Choisissez un meilleur moment pour recharger.",
    intro: "Comparez les prix EPEX heure par heure, estimez le coût de l'énergie pour votre batterie et planifiez la recharge selon le niveau souhaité.",
    planCta: "Planifier une charge", stationsCta: "Trouver des bornes publiques",
    nowLabel: "Prix EPEX belge actuel",
    tiers: { negative: "Prix négatif", veryCheap: "Prix très bas", cheap: "Prix bas", moderate: "Prix modéré", expensive: "Prix élevé", peak: "Prix de pointe" },
    wholesaleNote: "Prix de gros EPEX uniquement. Votre prix final peut aussi inclure les frais du fournisseur, les coûts de réseau et les taxes.",
    loading: "Chargement des prix en direct…", unavailable: "Les prix en direct sont indisponibles pour le moment. Réessayez dans quelques minutes.",
    hoursKicker: "Planifiez selon votre départ", hoursTitle: "Prochaines heures moins chères",
    hoursDesc: "Les trois prochaines heures les moins chères, en moyenne des prix EPEX en direct", apiDetails: "Détails de l'API →",
    today: "Aujourd'hui", tomorrow: "Demain",
    calcKicker: "Planificateur de recharge", calcTitle: "Estimez une charge à différentes heures",
    calcDesc: "Réglez la batterie et les niveaux de charge pour estimer l'énergie nécessaire.", basis: "Composante énergie EPEX uniquement",
    vehicle: "Véhicule", custom: "Personnalisé", charger: "Puissance de charge", battery: "Capacité de la batterie", sessions: "Recharges / an",
    from: "Charge actuelle", to: "Charge souhaitée",
    resultKicker: "Coût estimé · prix à venir en direct", atPower: "à", lower: "Heure la moins chère", average: "Moyenne", peak: "Heure de pointe",
    saving: "Différence entre l'heure la moins chère et l'heure de pointe :", perCharge: "par charge", perYear: "/ an pour le nombre de recharges choisi",
    disclaimer: "L'estimation multiplie l'énergie nécessaire par un seul prix de gros EPEX, même si la recharge dure plusieurs heures. Elle exclut les pertes de charge, la marge du fournisseur, les coûts de réseau, les taxes et les tarifs des bornes publiques. Le montant annuel suppose le même écart de prix à chaque recharge. Un prix EPEX négatif ne signifie pas que votre facture totale est gratuite ou négative.",
    nlKicker: "Résumé hebdomadaire gratuit", nlTitle: "Recevez par e-mail les heures les moins chères de la semaine prochaine", nlDesc: "Les chiffres EPEX une fois par semaine. Sans compte.",
    nlPlaceholder: "votre@email.be", nlSubmit: "Recevoir le résumé →", nlDone: "Inscription confirmée. Désinscription en un clic à tout moment.", nlError: "Une erreur est survenue. Veuillez réessayer.",
    tipsKicker: "Conseils pratiques", tipsTitle: "Comparez de façon réaliste",
    tips: [
      ["Vérifiez votre contrat", "Les contrats dynamiques répercutent les prix horaires différemment. Vérifiez les frais et conditions du fournisseur."],
      ["Planifiez votre départ", "Fixez le niveau de charge et l'heure de fin avant de décaler la recharge vers un moment moins cher."],
      ["Tenez compte du réseau", "En Flandre, une pointe mensuelle élevée sur 15 minutes peut influencer les coûts de réseau. Pensez aux autres gros appareils."],
      ["Automatisez avec prudence", "Utilisez les prix en direct avec une commande de charge sûre et une reprise manuelle possible."],
    ],
    compare: "Comparer les contrats dynamiques pour VE →",
    haKicker: "Connectez vos outils", haTitle: "Utilisez SmartPrice avec Home Assistant",
    haDesc: "Lisez les prix belges via l'API REST publique et créez des automatisations adaptées à votre borne et à votre ménage.", haCta: "Voir les exemples d'API →",
    faqTitle: "Questions sur la recharge",
    faq: [
      ["S'agit-il du coût total de la recharge ?", "Non. Le calculateur illustre uniquement la composante énergie EPEX. Les frais du fournisseur, les coûts de réseau, les taxes, les pertes de charge et les tarifs des bornes publiques peuvent modifier le montant final."],
      ["Un prix EPEX négatif signifie-t-il une recharge gratuite ?", "Pas nécessairement. Un prix de gros négatif ne supprime pas les autres frais de contrat et de réseau. Vérifiez le tarif de votre fournisseur."],
      ["Comment la différence annuelle est-elle calculée ?", "Le planificateur multiplie la différence par charge par le nombre annuel de recharges choisi. C'est une illustration, pas une garantie d'économies."],
    ],
    footer: "Planificateur de recharge VE", footerData: "Données : Energy-Charts.info (CC BY 4.0)", apiDocs: "Documentation de l'API", contact: "Contact",
  },
};

function priceTier(mwh) {
  if (mwh < 0)   return "negative";
  if (mwh < 50)  return "veryCheap";
  if (mwh < 90)  return "cheap";
  if (mwh < 130) return "moderate";
  if (mwh < 160) return "expensive";
  return "peak";
}

const HOUR_MS = 3600000;

// The API returns 15-minute slots; the planner compares whole hours that have not started yet.
function upcomingHours(slots) {
  const now = Date.now();
  const byHour = new Map();
  for (const s of slots) {
    const start = Math.floor(new Date(s.timestamp).getTime() / HOUR_MS) * HOUR_MS;
    if (start <= now || s.price_eur_mwh == null) continue;
    const h = byHour.get(start) || { start, label: s.hour_label, day: s.day, prices: [] };
    h.prices.push(s.price_eur_mwh);
    byHour.set(start, h);
  }
  return [...byHour.values()].map(h => ({ ...h, price: h.prices.reduce((a, b) => a + b, 0) / h.prices.length }));
}

function formatDuration(hours) {
  const mins = Math.round(hours * 60);
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, "0")} min` : `${mins} min`;
}

export default function EvChargingPage() {
  const { lang } = useLanguage();
  const T = CONTENT[lang] || CONTENT.en;
  const locale = lang === "fr" ? "fr-BE" : lang === "nl" ? "nl-BE" : "en-IE";

  const [current, setCurrent] = useState(null);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [model, setModel] = useState("0");
  const [battery, setBattery] = useState(EV_MODELS[0].kwh);
  const [charger, setCharger] = useState(EV_MODELS[0].charger);
  const [sessions, setSessions] = useState(150);
  const [from, setFrom] = useState(20);
  const [to, setTo] = useState(80);

  const [email, setEmail] = useState("");
  const [nlState, setNlState] = useState("idle");

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "EV Charging Belgium — Best Hours & Cheapest Times | SmartPrice.be";
    const desc = document.querySelector("meta[name='description']");
    if (desc) desc.setAttribute("content", "When is the cheapest time to charge your electric car in Belgium? Live EPEX prices, EV charge planner, and map of all public charging stations. Free.");
    const canonical = document.getElementById("canonical-tag");
    if (canonical) canonical.setAttribute("href", "https://smartprice.be/ev-charging-belgium");
    return () => { document.title = "SmartPrice.be — Belgium Real-Time Electricity & Gas Prices"; };
  }, []);

  useEffect(() => {
    const get = (path) => fetch(`${API}${path}`, { credentials: "include" }).then(r => r.json()).catch(() => ({}));
    Promise.all([get("/api/current"), get("/api/prices/today")]).then(([cur, prices]) => {
      if (cur.success) setCurrent(cur.current);
      if (prices.success) setSlots(prices.data || []);
      setLoading(false);
    });
  }, []);

  const market = useMemo(() => {
    const hours = upcomingHours(slots).sort((a, b) => a.price - b.price);
    if (!hours.length) return null;
    return {
      cheapest: hours.slice(0, 3),
      low: hours[0].price,
      avg: hours.reduce((sum, h) => sum + h.price, 0) / hours.length,
      peak: hours[hours.length - 1].price,
    };
  }, [slots]);

  const money = (n) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(n);
  const perMwh = (n) => `${new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n)}/MWh`;
  const num = (n) => new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);

  const kwh = battery * Math.max(0, to - from) / 100;
  const cost = (mwhPrice) => kwh * mwhPrice / 1000;
  const delta = market ? cost(market.peak) - cost(market.low) : 0;
  const mwh = current?.price_eur_mwh;
  const placeholder = loading ? T.loading : T.unavailable;

  const changeModel = (value) => {
    setModel(value);
    const m = EV_MODELS[value];
    if (m) { setBattery(m.kwh); setCharger(m.charger); }
  };

  async function subscribe(e) {
    e.preventDefault();
    setNlState("loading");
    try {
      const r = await fetch(`${API}/api/newsletter/subscribe`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, language: lang }),
      });
      setNlState(r.ok ? "done" : "error");
    } catch { setNlState("error"); }
  }

  return (
    <div className="sp-ev">
      <header className="nav"><div className="wrap navin">
        <a className="brand" href="/home">⚡ SmartPrice <i>EV</i></a>
        <nav className="navlinks" aria-label="Main navigation">
          <LangSwitcher />
          <a href="/ev-charging-stations-belgium">{T.navStations}</a>
          <a href="/api-docs">{T.navApi}</a>
          <a className="cta" href="#planner">{T.navPlan}</a>
        </nav>
      </div></header>

      <main>
        <section className="hero"><div className="wrap">
          <span className="tag">{T.tag}</span>
          <h1>{T.title}</h1>
          <p>{T.intro}</p>
          <div className="hero-actions">
            <a className="button primary" href="#planner">{T.planCta}</a>
            <a className="button" href="/ev-charging-stations-belgium">{T.stationsCta}</a>
          </div>
        </div></section>

        <section className="section"><div className="wrap">
          <div className="top-grid">
            <article className="panel">
              <div className="smallcap">{T.nowLabel}</div>
              {mwh != null ? (
                <>
                  <div className="price">€{num(mwh)} <small>/MWh</small></div>
                  <span className={`status ${priceTier(mwh)}`}>{T.tiers[priceTier(mwh)]} · {current.hour_label}</span>
                </>
              ) : <p className="subtle">{placeholder}</p>}
              <p className="subtle">{T.wholesaleNote}</p>
            </article>
            <article className="panel">
              <div className="hours-head">
                <div><div className="smallcap">{T.hoursKicker}</div><h2>{T.hoursTitle}</h2><p className="subtle">{T.hoursDesc}</p></div>
                <a className="tag" href="/api-docs">{T.apiDetails}</a>
              </div>
              {market ? (
                <div className="hours">
                  {market.cheapest.map(h => (
                    <div className="hour" key={h.start}><b>{h.label}</b><span>{h.day === "tomorrow" ? T.tomorrow : T.today}</span><strong>{perMwh(h.price)}</strong></div>
                  ))}
                </div>
              ) : <p className="subtle">{placeholder}</p>}
            </article>
          </div>

          <article className="panel calc" id="planner">
            <div className="calc-head">
              <div><div className="smallcap">{T.calcKicker}</div><h2>{T.calcTitle}</h2><p>{T.calcDesc}</p></div>
              <span className="basis">{T.basis}</span>
            </div>
            <div className="calc-grid">
              <div className="inputs">
                <div className="field">
                  <label htmlFor="vehicle">{T.vehicle}</label>
                  <select id="vehicle" value={model} onChange={e => changeModel(e.target.value)}>
                    {EV_MODELS.map((m, i) => <option key={m.name} value={i}>{m.name}</option>)}
                    <option value="custom">{T.custom}</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="charger">{T.charger} <output>{charger} kW</output></label>
                  <input id="charger" type="range" min="2" max="22" value={charger} onChange={e => setCharger(Number(e.target.value))} />
                </div>
                <div className="field">
                  <label htmlFor="battery">{T.battery} <output>{num(battery)} kWh</output></label>
                  <input id="battery" type="range" min="20" max="120" step="0.5" value={battery} onChange={e => { setBattery(Number(e.target.value)); setModel("custom"); }} />
                </div>
                <div className="field">
                  <label htmlFor="sessions">{T.sessions} <output>{sessions}</output></label>
                  <input id="sessions" type="range" min="20" max="300" step="10" value={sessions} onChange={e => setSessions(Number(e.target.value))} />
                </div>
                <div className="field">
                  <label htmlFor="from">{T.from} <output>{from}%</output></label>
                  <input id="from" type="range" min="0" max="95" step="5" value={from} onChange={e => setFrom(Number(e.target.value))} />
                </div>
                <div className="field">
                  <label htmlFor="to">{T.to} <output>{to}%</output></label>
                  <input id="to" type="range" min="10" max="100" step="5" value={to} onChange={e => setTo(Number(e.target.value))} />
                </div>
              </div>
              <div>
                <div className="smallcap">{T.resultKicker}</div>
                <p className="energy">{num(kwh)} kWh · ~{formatDuration(kwh / charger)} {T.atPower} {charger} kW</p>
                {market ? (
                  <>
                    <div className="results">
                      {[[T.lower, market.low], [T.average, market.avg], [T.peak, market.peak]].map(([label, price]) => (
                        <div className="result" key={label}><span>{label}</span><b>{money(cost(price))}</b><em>{perMwh(price)}</em></div>
                      ))}
                    </div>
                    <div className="saving">{T.saving} <b>{money(delta)}</b> {T.perCharge} · <b>{money(delta * sessions)}</b> {T.perYear}</div>
                  </>
                ) : <p className="subtle">{placeholder}</p>}
                <p className="disclaimer">{T.disclaimer}</p>
              </div>
            </div>
          </article>

          <article className="panel digest">
            <div><div className="smallcap">{T.nlKicker}</div><h2>{T.nlTitle}</h2><p className="subtle">{T.nlDesc}</p></div>
            {nlState === "done" ? <p className="digest-done" role="status">{T.nlDone}</p> : (
              <form onSubmit={subscribe}>
                <input type="email" required aria-label="Email" placeholder={T.nlPlaceholder} value={email} onChange={e => setEmail(e.target.value)} />
                <button type="submit" className="button primary" disabled={nlState === "loading"}>{nlState === "loading" ? "…" : T.nlSubmit}</button>
                {nlState === "error" && <p className="digest-error" role="alert">{T.nlError}</p>}
              </form>
            )}
          </article>

          <div className="under">
            <article className="panel">
              <div className="smallcap">{T.tipsKicker}</div>
              <h2>{T.tipsTitle}</h2>
              <div className="tips">{T.tips.map(([title, body]) => <div className="tip" key={title}><b>{title}</b><span>{body}</span></div>)}</div>
              <a className="compare" href="/calculator/electricity?ev=1">{T.compare}</a>
            </article>
            <article className="panel link-card">
              <div><div className="smallcap">{T.haKicker}</div><h2>{T.haTitle}</h2><p>{T.haDesc}</p></div>
              <a className="button primary" href="/api-docs">{T.haCta}</a>
            </article>
          </div>
        </div></section>

        <section className="section"><div className="wrap faqs">
          <h2>{T.faqTitle}</h2>
          {T.faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div></section>
      </main>

      <footer className="footer"><div className="wrap footerin">
        <span>SmartPrice.be · {T.footer}</span>
        <span>{T.footerData} · <a href="/api-docs">{T.apiDocs}</a> · <a href="mailto:info@smartprice.be">{T.contact}</a></span>
      </div></footer>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebPage",
        "name": "Best Time to Charge Your EV in Belgium",
        "description": "Live EPEX Spot prices and best charging windows for EV owners in Belgium. Free calculator.",
        "url": "https://smartprice.be/ev-charging-belgium",
        "publisher": { "@type": "Organization", "name": "SmartPrice.be", "url": "https://smartprice.be" },
      })}} />

      <style>{`
        .sp-ev{--bg:#07111f;--panel:#0d1a2c;--line:#20334c;--text:#eef5ff;--muted:#9aabc1;--teal:#4ee0c1;--amber:#f6c56a;--red:#ff8585;--green:#80e1a9;min-height:100vh;background:var(--bg);color:var(--text);font:15px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
        .sp-ev,.sp-ev *{box-sizing:border-box}
        .sp-ev a{color:inherit;text-decoration:none}
        .sp-ev input,.sp-ev select{font:inherit}
        .sp-ev .wrap{width:min(1120px,calc(100% - 40px));margin:auto}
        .sp-ev .nav{border-bottom:1px solid var(--line);background:#07111fee;position:sticky;top:0;z-index:5;backdrop-filter:blur(16px)}
        .sp-ev .navin{min-height:66px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .sp-ev .brand{font-weight:900;white-space:nowrap}
        .sp-ev .brand i{font-style:normal;color:var(--teal)}
        .sp-ev .navlinks{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
        .sp-ev .navlinks a{padding:8px 13px;border:1px solid var(--line);border-radius:999px;font-size:13px;font-weight:700;color:#d9e7f8}
        .sp-ev .navlinks .cta{background:var(--teal);color:#082019;border-color:var(--teal)}
        .sp-ev .hero{padding:60px 0 34px;background:radial-gradient(ellipse at 75% 4%,#19396a77,transparent 45%)}
        .sp-ev .hero h1{font-size:clamp(34px,5vw,58px);letter-spacing:-.045em;line-height:1.04;max-width:780px;margin:12px 0}
        .sp-ev .hero p{color:#bdcbe0;font-size:17px;max-width:660px;margin:0 0 20px}
        .sp-ev .tag{display:inline-flex;align-items:center;border:1px solid #214763;background:#10273a;padding:5px 11px;border-radius:999px;font-size:12px;color:#bceee1;font-weight:750;white-space:nowrap}
        .sp-ev .hero-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px}
        .sp-ev .button{display:inline-flex;align-items:center;justify-content:center;padding:11px 17px;border-radius:12px;font:inherit;font-weight:800;border:1px solid #31506e;background:#11243a;color:white;cursor:pointer}
        .sp-ev .button.primary{background:var(--teal);border-color:var(--teal);color:#06241f}
        .sp-ev .section{padding:24px 0 44px}
        .sp-ev .top-grid{display:grid;grid-template-columns:.75fr 1.25fr;gap:16px}
        .sp-ev .panel{background:linear-gradient(145deg,var(--panel),#0b1727);border:1px solid var(--line);border-radius:20px;padding:22px;box-shadow:0 18px 48px #0002;min-width:0}
        .sp-ev .smallcap{color:var(--muted);font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800}
        .sp-ev .price{font-size:clamp(40px,6vw,58px);letter-spacing:-.06em;line-height:1.15;font-weight:900;margin:8px 0 3px}
        .sp-ev .price small{font-size:15px;color:var(--muted);letter-spacing:0;font-weight:700}
        .sp-ev .status{display:inline-flex;color:var(--amber);background:#f6c56a12;border:1px solid #f6c56a45;border-radius:999px;padding:4px 9px;font-size:12px;font-weight:750}
        .sp-ev .status.negative,.sp-ev .status.veryCheap,.sp-ev .status.cheap{color:var(--green);background:#80e1a912;border-color:#80e1a945}
        .sp-ev .status.expensive,.sp-ev .status.peak{color:var(--red);background:#ff858512;border-color:#ff858545}
        .sp-ev .subtle{font-size:12px;color:var(--muted);margin:8px 0 0}
        .sp-ev .hours-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
        .sp-ev .panel h2{font-size:19px;line-height:1.2;margin:4px 0}
        .sp-ev .hours{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px}
        .sp-ev .hour{border:1px solid var(--line);background:#0b1524;border-radius:13px;padding:13px}
        .sp-ev .hour b{display:block;font-size:17px}
        .sp-ev .hour span{font-size:12px;color:var(--muted)}
        .sp-ev .hour strong{display:block;color:var(--teal);font-size:14px;margin-top:7px}
        .sp-ev .calc{margin-top:16px;scroll-margin-top:82px}
        .sp-ev .calc-head{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;flex-wrap:wrap}
        .sp-ev .calc-head p{margin:5px 0 0;color:var(--muted);font-size:13px}
        .sp-ev .basis{color:#9fcaff;font-size:11px;font-weight:750;background:#142b45;border:1px solid #264a70;padding:6px 9px;border-radius:9px}
        .sp-ev .calc-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px;margin-top:24px}
        .sp-ev .inputs{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-content:start}
        .sp-ev .field label{display:flex;justify-content:space-between;gap:8px;color:#dbe8f6;font-weight:700;font-size:12px}
        .sp-ev .field output{white-space:nowrap}
        .sp-ev .field input,.sp-ev .field select{width:100%;margin-top:8px;accent-color:var(--teal)}
        .sp-ev .field select{background:#0a1524;border:1px solid var(--line);border-radius:9px;color:var(--text);padding:9px}
        .sp-ev .energy{margin:6px 0 10px;font-size:13px;color:#dbe8f6;font-weight:700}
        .sp-ev .results{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
        .sp-ev .result{border:1px solid var(--line);border-radius:13px;background:#0a1524;padding:13px}
        .sp-ev .result span{font-size:11px;color:var(--muted);display:block}
        .sp-ev .result b{font-size:23px;display:block;margin:5px 0 0}
        .sp-ev .result em{font-size:11px;font-style:normal;color:var(--muted)}
        .sp-ev .saving{margin-top:12px;padding:13px;border:1px solid #27513d;background:#10271f;border-radius:12px;color:#c9f5d9}
        .sp-ev .saving b{color:var(--green)}
        .sp-ev .disclaimer{font-size:11px;color:#90a4bb;line-height:1.6;margin:11px 0 0}
        .sp-ev .digest{margin-top:16px;display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
        .sp-ev .digest form{display:flex;gap:10px;flex-wrap:wrap;flex:1 1 280px;max-width:480px}
        .sp-ev .digest input{flex:1 1 170px;min-width:0;background:#0a1524;border:1px solid var(--line);border-radius:12px;color:var(--text);padding:11px 14px}
        .sp-ev .digest-done{margin:0;color:var(--green);font-weight:700}
        .sp-ev .digest-error{flex-basis:100%;margin:0;color:var(--red);font-size:12px}
        .sp-ev .under{display:grid;grid-template-columns:1.15fr .85fr;gap:16px;margin-top:16px}
        .sp-ev .tips{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
        .sp-ev .tip{padding:13px;border:1px solid var(--line);border-radius:12px;background:#0a1524}
        .sp-ev .tip b{display:block;font-size:13px;margin-bottom:4px}
        .sp-ev .tip span{display:block;font-size:12px;color:var(--muted)}
        .sp-ev .compare{display:inline-block;margin-top:14px;color:var(--teal);font-size:13px;font-weight:750}
        .sp-ev .link-card{display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(145deg,#10273b,#0d1a2c)}
        .sp-ev .link-card h2{font-size:21px;margin:8px 0}
        .sp-ev .link-card p{color:var(--muted);font-size:13px}
        .sp-ev .faqs{max-width:850px;margin:0 auto}
        .sp-ev .faqs h2{text-align:center;font-size:27px;margin:0 0 15px}
        .sp-ev .faqs details{border-bottom:1px solid var(--line);padding:15px 3px}
        .sp-ev .faqs summary{font-weight:750;cursor:pointer}
        .sp-ev .faqs details p{color:var(--muted);margin:8px 0 0}
        .sp-ev .footer{border-top:1px solid var(--line);padding:20px 0;color:var(--muted);font-size:12px}
        .sp-ev .footerin{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
        @media(max-width:780px){
          .sp-ev .top-grid,.sp-ev .under,.sp-ev .calc-grid{grid-template-columns:minmax(0,1fr)}
          .sp-ev .section{padding-bottom:30px}
        }
        @media(max-width:520px){
          .sp-ev .wrap{width:calc(100% - 28px)}
          .sp-ev .nav{position:static}
          .sp-ev .calc{scroll-margin-top:14px}
          .sp-ev .navin{padding:10px 0}
          .sp-ev .navlinks{width:100%}
          .sp-ev .navlinks a{font-size:12px;padding:7px 10px}
          .sp-ev .hero{padding-top:43px}
          .sp-ev .hero p{font-size:15px}
          .sp-ev .hours-head{flex-direction:column}
          .sp-ev .hours{grid-template-columns:1fr}
          .sp-ev .hour{display:grid;grid-template-columns:1fr auto;align-items:center}
          .sp-ev .hour strong{grid-column:2;grid-row:1/3;margin:0}
          .sp-ev .inputs,.sp-ev .results,.sp-ev .tips{grid-template-columns:1fr}
          .sp-ev .result{display:grid;grid-template-columns:1fr auto;align-items:center}
          .sp-ev .result b{grid-column:2;grid-row:1/3}
          .sp-ev .result em{grid-column:1}
          .sp-ev .panel{padding:17px}
        }
      `}</style>
    </div>
  );
}
