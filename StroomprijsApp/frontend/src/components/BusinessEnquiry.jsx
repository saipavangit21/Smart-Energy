/**
 * components/BusinessEnquiry.jsx
 * Sends business requests (quotes, charger, API, contact) to the backend,
 * so they work without an email app. Falls back to showing the address.
 */
import { useState, useEffect, useRef } from "react";

const API = import.meta.env.VITE_API_URL || "https://api.smartprice.be";
export const CONTACT_EMAIL = "info@smartprice.be";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ENQUIRY_COPY = {
  en: {
    email: "Work email", company: "Company name", message: "Your question (optional)",
    send: "Send request", sending: "Sending…", cancel: "Cancel",
    done: (e) => `Thanks — your request is in. We'll reply to ${e} within one business day.`,
    error: "Sending failed. Please email us at", invalidEmail: "Please enter a valid email address.",
    privacy: "We only use these details to answer your request.",
  },
  nl: {
    email: "Zakelijk e-mailadres", company: "Bedrijfsnaam", message: "Uw vraag (optioneel)",
    send: "Verstuur aanvraag", sending: "Bezig met versturen…", cancel: "Annuleren",
    done: (e) => `Bedankt — uw aanvraag is ontvangen. We antwoorden binnen één werkdag op ${e}.`,
    error: "Versturen mislukt. Mail ons op", invalidEmail: "Vul een geldig e-mailadres in.",
    privacy: "We gebruiken deze gegevens alleen om uw aanvraag te beantwoorden.",
  },
  fr: {
    email: "E-mail professionnel", company: "Nom de l’entreprise", message: "Votre question (facultatif)",
    send: "Envoyer la demande", sending: "Envoi…", cancel: "Annuler",
    done: (e) => `Merci — votre demande est bien reçue. Nous répondrons à ${e} sous un jour ouvrable.`,
    error: "L’envoi a échoué. Écrivez-nous à", invalidEmail: "Veuillez saisir une adresse e-mail valide.",
    privacy: "Nous utilisons ces données uniquement pour répondre à votre demande.",
  },
};

export function isValidEmail(email) { return EMAIL_RE.test(String(email).trim()); }

/** POST a business request. Resolves true on success, false on failure. */
export async function sendBusinessLead({ email, company, fleetSize, requestType, service, message, lang, page }) {
  try {
    const res = await fetch(`${API}/api/business-leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: String(email).trim(),
        company: company ? String(company).trim() : undefined,
        fleet_size: fleetSize ? Number(fleetSize) : undefined,
        metadata: {
          request_type: requestType, service, message: message ? String(message).trim().slice(0, 2000) : undefined,
          lang, page: page || window.location.pathname,
        },
      }),
    });
    const json = await res.json().catch(() => ({}));
    return res.ok && json.success !== false;
  } catch {
    return false;
  }
}

/** Status line shown under a form after sending. */
export function EnquiryStatus({ state, email, lang, className = "" }) {
  const T = ENQUIRY_COPY[lang] || ENQUIRY_COPY.en;
  if (state === "done") return <p className={"sp-enq-status sp-enq-done " + className} role="status">✓ {T.done(email.trim())}</p>;
  if (state === "error") return <p className={"sp-enq-status sp-enq-error " + className} role="alert">{T.error} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>;
  return null;
}

/** Small inline form used by the enquiry cards (charger, API, contact). */
export default function EnquiryForm({ lang = "en", requestType, service, onCancel, autoFocus = true }) {
  const T = ENQUIRY_COPY[lang] || ENQUIRY_COPY.en;
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState("idle"); // idle | sending | done | error
  const [emailError, setEmailError] = useState("");
  const emailRef = useRef(null);

  useEffect(() => { if (autoFocus) emailRef.current?.focus({ preventScroll: true }); }, [autoFocus]);

  async function submit(e) {
    e.preventDefault();
    if (state === "sending") return;
    if (!isValidEmail(email)) { setEmailError(T.invalidEmail); emailRef.current?.focus(); return; }
    setEmailError("");
    if (website) { setState("done"); return; } // bot
    setState("sending");
    const ok = await sendBusinessLead({ email, company, requestType, service, message, lang });
    setState(ok ? "done" : "error");
  }

  if (state === "done") return <EnquiryStatus state="done" email={email} lang={lang} />;

  return (
    <form className="sp-enq-form" onSubmit={submit} noValidate>
      <label>{T.email}
        <input ref={emailRef} type="email" autoComplete="email" required maxLength={160} value={email}
          onChange={e => { setEmail(e.target.value); if (emailError) setEmailError(""); }}
          aria-invalid={emailError ? "true" : undefined} />
      </label>
      {emailError && <p className="sp-enq-status sp-enq-error" role="alert">{emailError}</p>}
      <label>{T.company}<input autoComplete="organization" maxLength={120} value={company} onChange={e => setCompany(e.target.value)} /></label>
      <label>{T.message}<textarea rows={3} maxLength={2000} value={message} onChange={e => setMessage(e.target.value)} /></label>
      <input className="sp-enq-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={e => setWebsite(e.target.value)} name="website" />
      <div className="sp-enq-actions">
        <button type="submit" className="sp-enq-send" disabled={state === "sending"}>{state === "sending" ? T.sending : T.send}</button>
        {onCancel && <button type="button" className="sp-enq-cancel" onClick={onCancel}>{T.cancel}</button>}
      </div>
      <EnquiryStatus state={state} email={email} lang={lang} />
      <p className="sp-enq-note">{T.privacy}</p>
    </form>
  );
}
