"use client";

import { useState } from "react";
import { subscribeNewsletter } from "@/lib/api";
import { ArrowRightIcon } from "./Icons";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      await subscribeNewsletter(email.trim(), website);
      setStatus("done");
      setEmail("");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <p className="border-l-2 border-accent pl-4 text-sm leading-relaxed text-white/80" role="status">
        Merci ! Votre adresse est bien enregistrée.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="newsletter-email" className="sr-only">
        Votre adresse e-mail
      </label>
      <div className="flex border-b border-white/30 transition-colors focus-within:border-accent">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Votre adresse e-mail"
          autoComplete="email"
          className="min-w-0 flex-1 bg-transparent py-3 text-[15px] text-white outline-none placeholder:text-white/45 focus-visible:outline-none"
        />
      </div>
      {/* Honeypot — invisible for humans. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />
      <button type="submit" disabled={status === "sending"} className="btn btn-primary mt-5 w-full sm:w-auto">
        {status === "sending" ? "Inscription…" : "S'inscrire"}
        <ArrowRightIcon className="btn-arrow h-4 w-4" />
      </button>
      {status === "error" && (
        <p className="mt-3 text-sm text-[#ff9b8f]" role="alert">
          L&apos;inscription n&apos;a pas pu aboutir. Vérifiez l&apos;adresse et réessayez.
        </p>
      )}
      <p className="mt-4 text-xs leading-relaxed text-white/45">
        Nouveautés et sélections, sans excès. Désinscription sur simple demande.
      </p>
    </form>
  );
}
