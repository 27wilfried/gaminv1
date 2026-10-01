"use client";

import { useState } from "react";
import { ApiError, sendContactMessage } from "@/lib/api";
import { ArrowRightIcon, CheckIcon } from "./Icons";

const subjects = ["Conseil avant achat", "Suivi de commande", "Retour ou produit défectueux", "Autre demande"];

type Form = { name: string; email: string; subject: string; message: string; website: string };
const empty: Form = { name: "", email: "", subject: subjects[0], message: "", website: "" };

export default function ContactForm() {
  const [form, setForm] = useState<Form>(empty);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [errorText, setErrorText] = useState("");

  function update(field: keyof Form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      await sendContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject,
        message: form.message.trim(),
        website: form.website,
      });
      setStatus("sent");
      setForm(empty);
    } catch (err) {
      setErrorText(
        err instanceof ApiError && err.status === 429
          ? "Vous avez envoyé plusieurs messages récemment. Merci de réessayer un peu plus tard."
          : err instanceof ApiError && err.status === 400
            ? "Vérifiez votre adresse e-mail et votre message, puis réessayez."
            : "Le message n'a pas pu être envoyé. Réessayez dans un instant."
      );
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div className="border border-line p-8 sm:p-10" role="status">
        <span className="flex h-12 w-12 items-center justify-center bg-accent">
          <CheckIcon className="h-6 w-6" strokeWidth={2} />
        </span>
        <p className="mt-6 text-2xl font-semibold tracking-tight">Message envoyé.</p>
        <p className="mt-3 max-w-md text-muted">
          Merci, nous avons bien reçu votre message et vous répondrons par e-mail dans les meilleurs délais.
        </p>
        <button type="button" onClick={() => setStatus("idle")} className="btn btn-outline mt-8">
          Envoyer un autre message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 sm:grid-cols-2">
      <div>
        <label htmlFor="contact-name" className="field-label">
          Nom <span aria-hidden="true">*</span>
        </label>
        <input id="contact-name" required autoComplete="name" maxLength={150} value={form.name} onChange={update("name")} className="field" />
      </div>
      <div>
        <label htmlFor="contact-email" className="field-label">
          E-mail <span aria-hidden="true">*</span>
        </label>
        <input id="contact-email" type="email" required autoComplete="email" value={form.email} onChange={update("email")} className="field" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contact-subject" className="field-label">
          Sujet
        </label>
        <div className="relative">
          <select id="contact-subject" value={form.subject} onChange={update("subject")} className="field appearance-none pr-10">
            {subjects.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="contact-message" className="field-label">
          Message <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="contact-message"
          required
          rows={7}
          maxLength={5000}
          value={form.message}
          onChange={update("message")}
          placeholder="Votre question, le modèle qui vous intéresse, votre référence de commande…"
          className="field resize-y"
        />
      </div>
      {/* Honeypot — invisible for humans. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={update("website")} className="hidden" aria-hidden="true" />

      <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          Vos données servent uniquement à répondre à votre demande.
        </p>
        <button type="submit" disabled={status === "sending"} className="btn btn-primary">
          {status === "sending" ? "Envoi…" : "Envoyer le message"}
          {status !== "sending" && <ArrowRightIcon className="btn-arrow h-4 w-4" />}
        </button>
      </div>
      {status === "error" && (
        <p className="border-l-2 border-danger pl-4 text-sm sm:col-span-2" role="alert">
          {errorText}
        </p>
      )}
    </form>
  );
}
