import { useEffect, useRef, useState } from "react";
import "./FleetOffers.css";
import { sendBusinessLead, isValidEmail, EnquiryStatus, ENQUIRY_COPY } from "./BusinessEnquiry";

const copy = {
  en: {
    label: "Business services", title: "EV fleet charging reports", intro: "Use the free estimate for a first look. For a closer review of your company's charging records, request a one-time or monthly report.",
    free: "Free estimate", freeScope: "Self service", freeItems: ["Initial cost comparison", "Fleet inputs and assumptions", "Free printable audit"], freeAction: "Use free estimate",
    report: "Reviewed fleet report", reportScope: "One time · up to 25 vehicles", reportItems: ["Review of supplied charging records", "Cost breakdown and assumptions", "Written findings and recommendations"],
    monthly: "Monthly fleet reporting", monthlyScope: "Per month · up to 25 vehicles", monthlyItems: ["Monthly review of supplied data", "Cost trends and session comparisons", "Summary and follow-up on findings"],
    reportAction: "Request report", monthlyAction: "Request monthly service", pilot: "Pilot pricing. Scope, delivery, applicable VAT and payment terms are confirmed in the quote. Larger fleets receive a custom quote.",
    formTitle: "Request a quote", service: "Service", vehicles: "Number of vehicles", company: "Company name", prepare: "Send quote request", emailNote: "No payment is taken here. Please leave employee records out of this request.",
    custom: "Custom quote required", subject: "SmartPrice fleet quote request", message: "I would like a quote for", fleet: "Fleet size",
  },
  nl: {
    label: "Zakelijke diensten", title: "Laadrapporten voor EV-vloten", intro: "Begin met de gratis schatting. Vraag voor een grondigere beoordeling van uw laadgegevens een eenmalig of maandelijks rapport aan.",
    free: "Gratis schatting", freeScope: "Zelf aan de slag", freeItems: ["Eerste kostenvergelijking", "Vlootgegevens en aannames", "Gratis afdrukbare audit"], freeAction: "Gebruik gratis schatting",
    report: "Nagekeken vlootrapport", reportScope: "Eenmalig · tot 25 voertuigen", reportItems: ["Beoordeling van aangeleverde laadsessies", "Kostenoverzicht en aannames", "Bevindingen en aanbevelingen"],
    monthly: "Maandelijkse vlootrapportage", monthlyScope: "Per maand · tot 25 voertuigen", monthlyItems: ["Maandelijkse beoordeling van gegevens", "Kostentrends en sessievergelijkingen", "Samenvatting en opvolging"],
    reportAction: "Vraag rapport aan", monthlyAction: "Vraag maanddienst aan", pilot: "Pilotprijzen. Omvang, levering, eventuele btw en betalingsvoorwaarden worden in de offerte bevestigd. Grotere vloten krijgen een offerte op maat.",
    formTitle: "Vraag een offerte aan", service: "Dienst", vehicles: "Aantal voertuigen", company: "Bedrijfsnaam", prepare: "Verstuur offerteaanvraag", emailNote: "Hier wordt niets betaald. Voeg nog geen werknemersgegevens toe.",
    custom: "Offerte op maat nodig", subject: "SmartPrice vlootofferte", message: "Ik wil een offerte aanvragen voor", fleet: "Aantal voertuigen",
  },
  fr: {
    label: "Services aux entreprises", title: "Rapports de recharge des flottes VE", intro: "Commencez par l’estimation gratuite. Pour une analyse plus détaillée de vos données de recharge, demandez un rapport ponctuel ou mensuel.",
    free: "Estimation gratuite", freeScope: "En autonomie", freeItems: ["Première comparaison des coûts", "Données et hypothèses de flotte", "Audit gratuit imprimable"], freeAction: "Utiliser l’estimation gratuite",
    report: "Rapport de flotte vérifié", reportScope: "Une fois · jusqu’à 25 véhicules", reportItems: ["Analyse des sessions fournies", "Détail des coûts et hypothèses", "Conclusions et recommandations écrites"],
    monthly: "Rapport de flotte mensuel", monthlyScope: "Par mois · jusqu’à 25 véhicules", monthlyItems: ["Analyse mensuelle des données fournies", "Tendances et comparaisons des coûts", "Synthèse et suivi des conclusions"],
    reportAction: "Demander un rapport", monthlyAction: "Demander le service mensuel", pilot: "Tarifs pilotes. Le périmètre, la livraison, la TVA applicable et les conditions de paiement seront confirmés dans le devis. Devis sur mesure pour les grandes flottes.",
    formTitle: "Demander un devis", service: "Service", vehicles: "Nombre de véhicules", company: "Nom de l’entreprise", prepare: "Envoyer la demande de devis", emailNote: "Aucun paiement ici. N’ajoutez pas encore de données des employés.",
    custom: "Devis sur mesure nécessaire", subject: "Demande de devis SmartPrice Fleet", message: "Je souhaite un devis pour", fleet: "Taille de la flotte",
  },
};

export default function FleetOffers({ lang = "en", initialFleetSize = "", compact = false }) {
  const L = copy[lang] || copy.en;
  const [selected, setSelected] = useState("");
  const [vehicles, setVehicles] = useState(initialFleetSize || 25);
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [sendState, setSendState] = useState("idle"); // idle | sending | done | error
  const [emailError, setEmailError] = useState("");
  const E = ENQUIRY_COPY[lang] || ENQUIRY_COPY.en;
  const formRef = useRef(null);
  const companyRef = useRef(null);

  useEffect(() => {
    if (selected) {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      companyRef.current?.focus({ preventScroll: true });
    }
  }, [selected]);

  async function prepareRequest(event) {
    event.preventDefault();
    if (!selected || !company.trim() || sendState === "sending") return;
    if (!isValidEmail(email)) { setEmailError(E.invalidEmail); return; }
    setEmailError("");
    if (website) { setSendState("done"); return; } // bot
    setSendState("sending");
    const ok = await sendBusinessLead({
      email, company, fleetSize: vehicles, lang,
      requestType: "quote", service: selected === "report" ? "Reviewed fleet report (€49)" : "Monthly fleet reporting (€99/month)",
    });
    setSendState(ok ? "done" : "error");
  }

  const plans = [
    { id: "report", title: L.report, price: "€49", scope: L.reportScope, items: L.reportItems, action: L.reportAction },
    { id: "monthly", title: L.monthly, price: "€99", scope: L.monthlyScope, items: L.monthlyItems, action: L.monthlyAction },
  ];

  return (
    <section className="sp-fleet-offers" aria-label={L.label}>
      <div className="sp-offers-heading">
        <span>{L.label}</span>
        <h2>{L.title}</h2>
        <p>{L.intro}</p>
      </div>
      <div className={"sp-offers-grid" + (compact ? " sp-offers-compact" : "")}>
        {!compact && (
          <article className="sp-offer-card">
            <h3>{L.free}</h3><div className="sp-offer-price">€0</div><p>{L.freeScope}</p>
            <ul>{L.freeItems.map(item => <li key={item}>{item}</li>)}</ul>
            <a className="sp-offer-action" href="#fleet-estimate">{L.freeAction}</a>
          </article>
        )}
        {plans.map(p => (
          <article className={"sp-offer-card" + (p.id === "report" ? " sp-offer-featured" : "")} key={p.id}>
            <h3>{p.title}</h3><div className="sp-offer-price">{p.price}</div><p>{p.scope}</p>
            <ul>{p.items.map(item => <li key={item}>{item}</li>)}</ul>
            <button type="button" className={"sp-offer-action" + (p.id === "report" ? " sp-offer-primary" : "")} onClick={() => { setSelected(p.id); if (sendState !== "sending") setSendState("idle"); }}>{p.action}</button>
          </article>
        ))}
      </div>
      <p className="sp-offer-note">{L.pilot}</p>
      {selected && sendState === "done" && (
        <div className="sp-offer-form" ref={formRef}><EnquiryStatus state="done" email={email} lang={lang} /></div>
      )}
      {selected && sendState !== "done" && (
        <form className="sp-offer-form" ref={formRef} onSubmit={prepareRequest}>
          <h3>{L.formTitle}</h3>
          <label>{L.service}
            <select value={selected} onChange={e => setSelected(e.target.value)}>
              <option value="report">{L.report}</option><option value="monthly">{L.monthly}</option>
            </select>
          </label>
          <label>{L.vehicles}<input type="number" min="1" max="100000" required value={vehicles} onChange={e => setVehicles(e.target.value)} /></label>
          <label>{L.company}<input ref={companyRef} required maxLength={120} autoComplete="organization" value={company} onChange={e => setCompany(e.target.value)} /></label>
          <label>{E.email}<input type="email" required maxLength={160} autoComplete="email" value={email} aria-invalid={emailError ? "true" : undefined} onChange={e => { setEmail(e.target.value); if (emailError) setEmailError(""); }} /></label>
          {emailError && <p className="sp-enq-status sp-enq-error" role="alert">{emailError}</p>}
          <input className="sp-enq-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={website} onChange={e => setWebsite(e.target.value)} />
          {Number(vehicles) > 25 && <p className="sp-offer-note">{L.custom}</p>}
          <button type="submit" className="sp-offer-action sp-offer-primary" disabled={sendState === "sending"}>{sendState === "sending" ? E.sending : L.prepare}</button>
          <EnquiryStatus state={sendState} email={email} lang={lang} />
          <p className="sp-offer-note">{L.emailNote}</p>
        </form>
      )}
    </section>
  );
}
