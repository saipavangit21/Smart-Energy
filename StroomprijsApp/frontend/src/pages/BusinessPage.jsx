/**
 * BusinessPage — /business
 * SmartPrice for Business — simple EV fleet charging cost page.
 */
import { useState, useEffect } from "react";
import { useLanguage } from "../context/LanguageContext";
import BusinessNav from "../components/BusinessNav";
import FleetOffers from "../components/FleetOffers";
import EnquiryForm from "../components/BusinessEnquiry";

const ENQUIRIES = {
  en: {
    charger: ["Charger installation", "Ask about options for a home or workplace charger.", "Request options", "EV charger installation enquiry"],
    api: ["Commercial API", "Discuss data usage, pricing and support for your product.", "Enquire about API", "Commercial API enquiry"],
    contact: ["Talk to our team", "Questions about fleet charging costs or reimbursements? Send us a short message.", "Send a message", "General business question"],
  },
  nl: {
    charger: ["Laadpunt installeren", "Vraag naar opties voor een laadpunt thuis of op het werk.", "Vraag opties aan", "Aanvraag laadpunt installatie"],
    api: ["Commerciële API", "Bespreek datagebruik, prijzen en ondersteuning voor uw product.", "Vraag over de API", "Commerciële API aanvraag"],
    contact: ["Praat met ons team", "Vragen over laadkosten of vergoedingen voor uw vloot? Stuur ons een kort bericht.", "Stuur een bericht", "Algemene zakelijke vraag"],
  },
  fr: {
    charger: ["Installation de borne", "Demandez les options pour une borne à domicile ou au travail.", "Demander les options", "Demande installation borne"],
    api: ["API commerciale", "Parlons de l'utilisation des données, des tarifs et du support.", "Contacter pour l’API", "Demande API commerciale"],
    contact: ["Parler à notre équipe", "Des questions sur les coûts de recharge ou les remboursements de votre flotte ? Envoyez-nous un court message.", "Envoyer un message", "Question professionnelle générale"],
  },
};

const CONTENT = {
  en: {
    metaTitle: "SmartPrice for Business — EV Fleet Charging",
    metaDesc: "For Belgian companies with electric vehicles. Estimate fleet charging costs and request a reviewed report from SmartPrice.",
    pill: "SmartPrice for Business",
    title: "Understand your company's EV charging costs.",
    intro: "For fleet managers and finance teams in Belgium. Estimate your fleet's charging costs for free, then request a review of your charging records if you need more detail.",
    startAudit: "Start the free fleet audit →", contactCta: "Talk to our team",
    contactSubject: "SmartPrice fleet inquiry",
    calcTag: "Fleet calculator", calcTitle: "Compare charging costs",
    calcIntro: "Adjust your fleet size and average monthly distance.",
    fleetLabel: "Number of EVs", kmLabel: "Monthly km per EV",
    resultLabel: "Illustrative annual cost difference", perVehicle: (v) => `About ${v} per EV / year`,
    note: "Example rates of €0.2833 and €0.1920 per kWh, assuming 20 kWh per 100 km. Actual costs depend on contracts, charging times, taxes and network fees. This is not a savings guarantee or tax advice.",
    getAudit: "Get a free fleet audit →",
    exploreTitle: "Explore SmartPrice",
    cards: [
      ["Session calculator", "Check a single charging session against the hourly EPEX price.", "Open calculator →", "/session-calc"],
      ["EV charging", "Explore electricity prices and compare charging times in Belgium.", "Explore EV charging →", "/ev-charging-belgium"],
      ["Energy API", "Use Belgian energy data in your own applications and dashboards.", "View API documentation →", "/api-docs"],
    ],
    personal: "Personal electricity prices",
  },
  nl: {
    metaTitle: "SmartPrice for Business — Laden van EV-vloten",
    metaDesc: "Voor Belgische bedrijven met elektrische voertuigen. Schat de laadkosten van uw vloot en vraag een nagekeken rapport aan.",
    pill: "SmartPrice for Business",
    title: "Begrijp de EV-laadkosten van uw bedrijf.",
    intro: "Voor vlootbeheerders en financiële teams in België. Schat gratis de laadkosten van uw vloot en vraag een beoordeling van uw laadgegevens aan voor meer detail.",
    startAudit: "Start de gratis vlootaudit →", contactCta: "Praat met ons team",
    contactSubject: "SmartPrice vlootvraag",
    calcTag: "Vlootcalculator", calcTitle: "Vergelijk laadkosten",
    calcIntro: "Pas de grootte van uw vloot en de gemiddelde maandelijkse afstand aan.",
    fleetLabel: "Aantal EV's", kmLabel: "Km per EV per maand",
    resultLabel: "Illustratief jaarlijks kostenverschil", perVehicle: (v) => `Ongeveer ${v} per EV / jaar`,
    note: "Voorbeeldtarieven van € 0,2833 en € 0,1920 per kWh, uitgaande van 20 kWh per 100 km. De werkelijke kosten hangen af van contracten, laadmomenten, belastingen en netkosten. Dit is geen besparingsgarantie of fiscaal advies.",
    getAudit: "Vraag een gratis vlootaudit aan →",
    exploreTitle: "Ontdek SmartPrice",
    cards: [
      ["Sessiecalculator", "Vergelijk één laadsessie met de uurlijkse EPEX-prijs.", "Open de calculator →", "/session-calc"],
      ["EV laden", "Bekijk elektriciteitsprijzen en vergelijk laadmomenten in België.", "Ontdek EV laden →", "/ev-charging-belgium"],
      ["Energie-API", "Gebruik Belgische energiedata in uw eigen applicaties en dashboards.", "Bekijk de API-documentatie →", "/api-docs"],
    ],
    personal: "Elektriciteitsprijzen voor particulieren",
  },
  fr: {
    metaTitle: "SmartPrice for Business — Recharge des flottes VE",
    metaDesc: "Pour les entreprises belges avec des véhicules électriques. Estimez les coûts de recharge et demandez un rapport analysé.",
    pill: "SmartPrice for Business",
    title: "Comprenez les coûts de recharge des VE de votre entreprise.",
    intro: "Pour les gestionnaires de flotte et les équipes financières en Belgique. Estimez gratuitement les coûts de recharge, puis demandez une analyse de vos données pour aller plus loin.",
    startAudit: "Lancer l'audit de flotte gratuit →", contactCta: "Parler à notre équipe",
    contactSubject: "Demande flotte SmartPrice",
    calcTag: "Calculateur de flotte", calcTitle: "Comparez les coûts de recharge",
    calcIntro: "Ajustez la taille de votre flotte et la distance mensuelle moyenne.",
    fleetLabel: "Nombre de VE", kmLabel: "Km mensuels par VE",
    resultLabel: "Écart de coût annuel indicatif", perVehicle: (v) => `Environ ${v} par VE / an`,
    note: "Tarifs d'exemple de 0,2833 € et 0,1920 € par kWh, avec 20 kWh aux 100 km. Les coûts réels dépendent des contrats, des heures de recharge, des taxes et des frais de réseau. Ceci n'est ni une garantie d'économies ni un conseil fiscal.",
    getAudit: "Obtenir un audit de flotte gratuit →",
    exploreTitle: "Découvrir SmartPrice",
    cards: [
      ["Calculateur de session", "Comparez une session de recharge au prix EPEX horaire.", "Ouvrir le calculateur →", "/session-calc"],
      ["Recharge VE", "Explorez les prix de l'électricité et comparez les heures de recharge en Belgique.", "Explorer la recharge VE →", "/ev-charging-belgium"],
      ["API énergie", "Utilisez les données énergétiques belges dans vos applications et tableaux de bord.", "Voir la documentation API →", "/api-docs"],
    ],
    personal: "Prix de l'électricité pour particuliers",
  },
};

export default function BusinessPage() {
  const { lang } = useLanguage();
  const T = CONTENT[lang] || CONTENT.en;
  const locale = lang === "fr" ? "fr-BE" : lang === "nl" ? "nl-BE" : "en-GB";

  const [fleet, setFleet] = useState(20);
  const [km, setKm] = useState(1500);
  const [openEnq, setOpenEnq] = useState(null); // charger | api | contact
  const openEnquiry = (key) => {
    setOpenEnq(key);
    requestAnimationFrame(() => document.getElementById("enq-" + key)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  useEffect(() => {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    document.title = T.metaTitle;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement("meta"); meta.setAttribute("name", "description"); document.head.appendChild(meta); }
    meta.setAttribute("content", T.metaDesc);
  }, [T]);

  const currency = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  const intFmt = new Intl.NumberFormat(locale);
  const perCar = Math.round(km * 0.2 * (0.2833 - 0.192) * 12);
  const saving = fleet * perCar;

  return (
    <div className="sp-biz">
      <BusinessNav current="business" />

      <main>
        <section className="hero"><div className="wrap hero-in">
          <span className="pill">{T.pill}</span>
          <h1>{T.title}</h1>
          <p>{T.intro}</p>
          <div className="actions">
            <a className="btn btn-light" href="/fleet-audit">{T.startAudit}</a>
            <a className="btn btn-outline" href="#enq-contact" onClick={e => { e.preventDefault(); openEnquiry("contact"); }}>{T.contactCta}</a>
          </div>
        </div></section>

        <section className="section soft" id="calculator"><div className="wrap">
          <div className="calc">
            <div>
              <span className="tag">{T.calcTag}</span>
              <h2>{T.calcTitle}</h2>
              <p>{T.calcIntro}</p>
              <div className="field">
                <label htmlFor="fleet">{T.fleetLabel} <output id="fleetOut">{fleet}</output></label>
                <input id="fleet" type="range" min="1" max="150" value={fleet} onChange={e => setFleet(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="km">{T.kmLabel} <output id="kmOut">{intFmt.format(km)} km</output></label>
                <input id="km" type="range" min="300" max="4000" step="100" value={km} onChange={e => setKm(Number(e.target.value))} />
              </div>
            </div>
            <div className="result" aria-live="polite">
              <small>{T.resultLabel}</small>
              <div className="amount">{currency.format(saving)}</div>
              <div>{T.perVehicle(currency.format(perCar))}</div>
              <p className="note">{T.note}</p>
              <a className="btn btn-green" href="/fleet-audit">{T.getAudit}</a>
            </div>
          </div>
        </div></section>

        <section className="section" id="fleet-services"><div className="wrap">
          <FleetOffers lang={lang} initialFleetSize={fleet} compact />
          <div className="grid service-grid">
            {Object.entries(ENQUIRIES[lang] || ENQUIRIES.en).map(([key, [title, body, action, subject]]) => (
              <article className="card" key={key} id={"enq-" + key}>
                <h3>{title}</h3><p>{body}</p>
                {openEnq === key
                  ? <EnquiryForm lang={lang} requestType={key} service={subject} onCancel={() => setOpenEnq(null)} />
                  : <button type="button" className="card-link link-btn" aria-expanded="false" onClick={() => openEnquiry(key)}>{action} →</button>}
              </article>
            ))}
          </div>
        </div></section>

        <section className="section" id="explore"><div className="wrap">
          <h2 className="explore-title">{T.exploreTitle}</h2>
          <div className="grid three">
            {T.cards.map(([title, body, cta, href]) => (
              <article className="card" key={href}><h3>{title}</h3><p>{body}</p><a className="card-link" href={href}>{cta}</a></article>
            ))}
          </div>
        </div></section>
      </main>

      <footer className="footer"><div className="wrap footerin">
        <span>© SmartPrice.be · Business</span>
        <span><a href="/">{T.personal}</a> · <a href="mailto:info@smartprice.be">info@smartprice.be</a></span>
      </div></footer>

      <style>{`
        .sp-biz{--ink:#0f172a;--muted:#526176;--blue:#1d4ed8;--green:#15803d;--line:#dce4ee;--wash:#f5f8fc;--white:#fff}
        .sp-biz,.sp-biz *{box-sizing:border-box}
        .sp-biz{margin:0;background:var(--white);color:var(--ink);font:16px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
        .sp-biz a{color:inherit}.sp-biz input{font:inherit}
        .sp-biz .wrap{width:min(1120px,calc(100% - 40px));margin:auto}
        .sp-biz .hero{position:relative;overflow:hidden;background:radial-gradient(ellipse at 85% 15%,#2563eb 0,transparent 42%),linear-gradient(125deg,#0f172a,#172554 68%,#1e3a8a);color:white;padding:84px 0 74px}
        .sp-biz .hero:after{content:"";position:absolute;width:380px;height:380px;border:1px solid #ffffff20;border-radius:50%;right:-120px;bottom:-260px;box-shadow:0 0 0 45px #ffffff08,0 0 0 90px #ffffff06}
        .sp-biz .hero-in{position:relative;z-index:1;max-width:780px}
        .sp-biz .pill{display:inline-flex;border:1px solid #ffffff45;border-radius:99px;background:#ffffff12;padding:5px 13px;color:#e2e8f0;font-size:13px;font-weight:700}
        .sp-biz .hero h1{max-width:760px;margin:20px 0 14px;font-size:clamp(34px,6vw,64px);line-height:1.04;letter-spacing:-.045em;overflow-wrap:break-word}
        .sp-biz .hero p{max-width:630px;color:#dbeafe;font-size:18px;margin:0 0 28px}
        .sp-biz .actions{display:flex;gap:12px;flex-wrap:wrap}
        .sp-biz .btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 20px;border:1px solid transparent;border-radius:999px;text-decoration:none;font-weight:800;cursor:pointer}
        .sp-biz .btn-light{background:white;color:#1e3a8a}
        .sp-biz .btn-outline{background:#ffffff12;color:white;border-color:#ffffff55}
        .sp-biz .btn-green{background:var(--green);color:white}
        .sp-biz .section{padding:72px 0}
        .sp-biz .section.soft{background:var(--wash)}
        .sp-biz .explore-title{font-size:clamp(27px,4vw,40px);line-height:1.12;letter-spacing:-.03em;margin:0 0 22px}
        .sp-biz .grid{display:grid;gap:18px}
        .sp-biz .three{grid-template-columns:repeat(3,minmax(0,1fr))}
        .sp-biz .service-grid{grid-template-columns:repeat(auto-fit,minmax(260px,1fr));align-items:start;margin-top:18px}
        .sp-biz .service-grid .card{scroll-margin-top:90px}
        .sp-biz .link-btn{align-self:flex-start;padding:0;border:0;background:none;font:inherit;font-weight:800;cursor:pointer;text-align:left}
        .sp-biz #fleet-services{scroll-margin-top:70px}
        .sp-biz .card{display:flex;flex-direction:column;background:white;border:1px solid var(--line);border-radius:20px;padding:24px;box-shadow:0 8px 28px #0f172a0a}
        .sp-biz .card h3{margin:0 0 8px;font-size:20px}
        .sp-biz .card p{color:var(--muted);margin:0 0 16px;flex:1}
        .sp-biz .card-link{color:var(--blue);font-weight:800;text-decoration:none}
        .sp-biz .card-link:hover{text-decoration:underline}
        .sp-biz .tag{display:inline-block;color:var(--blue);font-size:11px;font-weight:850;text-transform:uppercase;letter-spacing:.12em}
        .sp-biz .calc{display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:center;background:linear-gradient(135deg,#f0fdf4,#eff6ff);border:1px solid #cfe7d4;border-radius:24px;padding:clamp(22px,5vw,44px)}
        .sp-biz #calculator{scroll-margin-top:70px}
        .sp-biz .calc h2{font-size:clamp(26px,4vw,38px);line-height:1.12;letter-spacing:-.03em;margin:9px 0 12px}
        .sp-biz .calc p{color:var(--muted)}
        .sp-biz .field{margin:20px 0}
        .sp-biz .field label{display:flex;justify-content:space-between;gap:12px;font-size:14px;font-weight:750}
        .sp-biz .field input{width:100%;margin-top:10px;accent-color:var(--green)}
        .sp-biz .result{padding:24px;border-radius:18px;background:white;border:1px solid #d5e8d8}
        .sp-biz .result small{display:block;color:var(--muted);font-weight:750;text-transform:uppercase;letter-spacing:.08em}
        .sp-biz .amount{font-size:clamp(42px,8vw,64px);font-weight:900;letter-spacing:-.06em;color:var(--green);line-height:1.2}
        .sp-biz .note{font-size:12px;color:#64748b!important;margin:12px 0 16px}
        .sp-biz .footer{border-top:1px solid var(--line);padding:24px 0;color:#64748b;font-size:13px}
        .sp-biz .footerin{display:flex;gap:15px;justify-content:space-between;flex-wrap:wrap}
        .sp-biz .footer a{color:#334155}
        @media(max-width:760px){
          .sp-biz .hero{padding:56px 0 48px}
          .sp-biz .section{padding:52px 0}
          .sp-biz .three,.sp-biz .service-grid,.sp-biz .calc{grid-template-columns:1fr}
          .sp-biz .calc{gap:16px}
        }
        @media(max-width:420px){
          .sp-biz .wrap{width:min(100% - 28px,1120px)}
          .sp-biz .card{padding:20px}
          .sp-biz .hero p{font-size:16px}
        }
      `}</style>
    </div>
  );
}
