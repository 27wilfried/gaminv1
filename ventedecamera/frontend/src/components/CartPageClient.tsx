"use client";

import { containerDemo } from "@/lib/demo";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  API_URL,
  ApiError,
  createOrder,
  fetchBankTransferSettings,
  fetchShippingSettings,
  type BankTransferSettings,
  type OrderResponse,
} from "@/lib/api";
import { useCart } from "@/lib/cart";
import { useCurrency, useFormatPrice } from "@/lib/currency";
import { formatPrice as formatAmount, pluralize } from "@/lib/format";
import { ArrowRightIcon, BagIcon, GamepadIcon, CheckIcon, MinusIcon, PlusIcon } from "./Icons";

type FormState = {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_postal_code: string;
  shipping_city: string;
  notes: string;
};

const emptyForm: FormState = {
  customer_name: "",
  customer_email: "",
  customer_phone: "",
  shipping_address: "",
  shipping_postal_code: "",
  shipping_city: "",
  notes: "",
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

function fieldErrorsFrom(err: unknown): FieldErrors {
  if (!(err instanceof ApiError) || typeof err.body !== "object" || err.body === null) return {};
  const errors: FieldErrors = {};
  for (const [key, value] of Object.entries(err.body as Record<string, unknown>)) {
    if (key in emptyForm) {
      errors[key as keyof FormState] = Array.isArray(value) ? String(value[0]) : String(value);
    }
  }
  return errors;
}

export default function CartPageClient() {
  const { lines, removeItem, setQuantity, subtotal, clear, itemCount, hydrated } = useCart();
  const formatPrice = useFormatPrice();
  const currency = useCurrency();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [order, setOrder] = useState<{ response: OrderResponse; email: string } | null>(null);
  const [shipping, setShipping] = useState<{ threshold: number; fee: number } | null>(null);
  const [shippingFailed, setShippingFailed] = useState(false);
  const [payment, setPayment] = useState<BankTransferSettings | null>(null);

  useEffect(() => {
    if (containerDemo) return;
    fetchShippingSettings()
      .then((s) => setShipping({ threshold: Number(s.free_shipping_threshold), fee: Number(s.shipping_fee) }))
      .catch(() => setShippingFailed(true));
    fetchBankTransferSettings()
      .then(setPayment)
      .catch(() => setPayment(null));
  }, []);

  const shippingFee = shipping ? (subtotal >= shipping.threshold ? 0 : shipping.fee) : null;
  const total = subtotal + (shippingFee ?? 0);
  const paymentDisabled = payment?.is_enabled === false;

  function updateField(field: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((f) => ({ ...f, [field]: e.target.value }));
      if (fieldErrors[field]) setFieldErrors((errs) => ({ ...errs, [field]: undefined }));
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (containerDemo || paymentDisabled || lines.length === 0) return;
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const response = await createOrder({
        customer_name: form.customer_name.trim(),
        customer_email: form.customer_email.trim(),
        customer_phone: form.customer_phone.trim(),
        shipping_address: form.shipping_address.trim(),
        shipping_postal_code: form.shipping_postal_code.trim(),
        shipping_city: form.shipping_city.trim(),
        notes: form.notes.trim(),
        items: lines.map((l) => ({
          product_name: l.brand ? `${l.brand} ${l.name}` : l.name,
          variant_label: l.variantLabel,
          unit_price: l.unitPrice,
          quantity: l.quantity,
        })),
      });
      setOrder({ response, email: form.customer_email.trim() });
      clear();
      window.scrollTo({ top: 0 });
    } catch (err) {
      const errors = fieldErrorsFrom(err);
      setFieldErrors(errors);
      setError(
        Object.keys(errors).length > 0
          ? "Bitte prüfe die markierten Felder."
          : "Die Bestellung konnte nicht gespeichert werden. Versuch es gleich nochmal oder kontaktiere uns."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (order) return <OrderConfirmation order={order.response} email={order.email} />;

  if (!hydrated) {
    return <div className="shell min-h-[50vh] py-20" aria-busy="true" />;
  }

  if (lines.length === 0) {
    return (
      <div className="shell flex min-h-[60vh] flex-col items-start justify-center py-20">
        <p className="eyebrow flex items-center gap-3 text-muted">
          <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
          Warenkorb
        </p>
        <h1 className="display-xl mt-5">Dein Warenkorb ist leer.</h1>
        <p className="lead mt-5 max-w-lg text-muted">
          Stöber im Shop und find das Equipment, das zu deinem Setup passt.
        </p>
        <Link href="/boutique" className="btn btn-primary mt-10">
          Shop entdecken
          <ArrowRightIcon className="btn-arrow h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="shell pb-24 pt-12 lg:pb-32 lg:pt-16">
      <header className="border-b border-line pb-8">
        <p className="eyebrow flex items-center gap-3 text-muted">
          <span className="inline-block h-2 w-2 bg-accent" aria-hidden="true" />
          Warenkorb · Bestellung
        </p>
        <h1 className="display-lg mt-5">
          Dein Warenkorb <span className="text-muted">({itemCount})</span>
        </h1>
      </header>

      <div className="grid gap-14 pt-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16 xl:grid-cols-[minmax(0,1fr)_440px]">
        <div className="space-y-16">
          {/* 1. Articles */}
          <section aria-labelledby="etape-articles">
            <StepTitle id="etape-articles" step={1}>
              Artikel
            </StepTitle>
            <ul className="mt-6 border-t border-line">
              {lines.map((line) => (
                <li key={`${line.slug}-${line.variantLabel}`} className="flex gap-4 border-b border-line py-5 sm:gap-6">
                  <Link
                    href={`/produit/${line.slug}`}
                    className="relative h-28 w-24 shrink-0 overflow-hidden bg-cream sm:h-32 sm:w-28"
                  >
                    {line.image ? (
                      <Image src={line.image} alt={line.name} fill sizes="112px" className="object-cover" />
                    ) : (
                      <span className="flex h-full items-center justify-center text-[#c9c3b7]">
                        <GamepadIcon className="h-8 w-8" strokeWidth={1} />
                      </span>
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        {line.brand && (
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                            {line.brand}
                          </p>
                        )}
                        <Link href={`/produit/${line.slug}`} className="font-medium hover:underline">
                          {line.name}
                        </Link>
                        {line.variantLabel && <p className="mt-0.5 text-sm text-muted">{line.variantLabel}</p>}
                        <p className="mt-1 text-sm text-muted">{formatPrice(line.unitPrice)} / Stück</p>
                      </div>
                      <p className="shrink-0 font-semibold tabular-nums">{formatPrice(line.unitPrice * line.quantity)}</p>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex h-10 items-center border border-line" role="group" aria-label={`Menge — ${line.name}`}>
                        <button
                          type="button"
                          onClick={() => setQuantity(line.slug, line.variantLabel, line.quantity - 1)}
                          disabled={line.quantity <= 1}
                          className="inline-flex h-full w-10 items-center justify-center disabled:opacity-30"
                          aria-label="Menge verringern"
                        >
                          <MinusIcon className="h-4 w-4" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold tabular-nums">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => setQuantity(line.slug, line.variantLabel, line.quantity + 1)}
                          className="inline-flex h-full w-10 items-center justify-center"
                          aria-label="Menge erhöhen"
                        >
                          <PlusIcon className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(line.slug, line.variantLabel)}
                        className="text-sm text-muted underline underline-offset-4 transition-colors hover:text-danger"
                      >
                        Entfernen<span className="sr-only"> {line.name}</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Link href="/boutique" className="nav-link mt-6 inline-flex items-center gap-2 text-[13px]">
              <span className="link-underline">Weiter einkaufen</span>
            </Link>
          </section>

          <form id="checkout" onSubmit={handleSubmit} className="space-y-16">
            {/* 2. Coordonnées */}
            <section aria-labelledby="etape-coordonnees">
              <StepTitle id="etape-coordonnees" step={2}>
                Kontaktdaten
              </StepTitle>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field id="customer_name" label="Vollständiger Name" error={fieldErrors.customer_name} className="sm:col-span-2">
                  <input id="customer_name" required autoComplete="name" value={form.customer_name} onChange={updateField("customer_name")} className="field" aria-invalid={!!fieldErrors.customer_name} />
                </Field>
                <Field id="customer_email" label="E-Mail" error={fieldErrors.customer_email}>
                  <input id="customer_email" type="email" required autoComplete="email" value={form.customer_email} onChange={updateField("customer_email")} className="field" aria-invalid={!!fieldErrors.customer_email} />
                </Field>
                <Field id="customer_phone" label="Telefon" optional error={fieldErrors.customer_phone}>
                  <input id="customer_phone" type="tel" autoComplete="tel" value={form.customer_phone} onChange={updateField("customer_phone")} className="field" aria-invalid={!!fieldErrors.customer_phone} />
                </Field>
              </div>
            </section>

            {/* 3. Livraison */}
            <section aria-labelledby="etape-livraison">
              <StepTitle id="etape-livraison" step={3}>
                Lieferadresse
              </StepTitle>
              <div className="mt-6 grid gap-5 sm:grid-cols-[160px_1fr]">
                <Field id="shipping_address" label="Strasse und Nummer" error={fieldErrors.shipping_address} className="sm:col-span-2">
                  <input id="shipping_address" required autoComplete="street-address" value={form.shipping_address} onChange={updateField("shipping_address")} className="field" aria-invalid={!!fieldErrors.shipping_address} />
                </Field>
                <Field id="shipping_postal_code" label="PLZ" error={fieldErrors.shipping_postal_code}>
                  <input id="shipping_postal_code" required inputMode="numeric" autoComplete="postal-code" value={form.shipping_postal_code} onChange={updateField("shipping_postal_code")} className="field" aria-invalid={!!fieldErrors.shipping_postal_code} />
                </Field>
                <Field id="shipping_city" label="Ort" error={fieldErrors.shipping_city}>
                  <input id="shipping_city" required autoComplete="address-level2" value={form.shipping_city} onChange={updateField("shipping_city")} className="field" aria-invalid={!!fieldErrors.shipping_city} />
                </Field>
                <Field id="notes" label="Bemerkung zur Bestellung" optional error={fieldErrors.notes} className="sm:col-span-2">
                  <textarea id="notes" rows={3} value={form.notes} onChange={updateField("notes")} className="field resize-y" />
                </Field>
              </div>
            </section>

            {/* 4. Paiement */}
            <section aria-labelledby="etape-paiement">
              <StepTitle id="etape-paiement" step={4}>
                Zahlung
              </StepTitle>
              <div className="mt-6 flex gap-4 border border-ink p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-ink text-accent">
                  <CheckIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold">Zahlung nach der Bestellung</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    Nach dem Abschluss erhältst du per E-Mail die Übersicht deiner Bestellung mit den Zahlungsinformationen
                    und der Referenz, die du angeben musst. Deine Bestellung wird vorbereitet, sobald deine Zahlung
                    eingegangen ist.
                  </p>
                </div>
              </div>
              {paymentDisabled && (
                <p className="mt-4 border-l-2 border-danger pl-4 text-sm" role="alert">
                  Online-Bestellungen sind momentan ausgesetzt.{" "}
                  <Link href="/contact" className="underline underline-offset-4">
                    Kontaktiere uns
                  </Link>{" "}
                  für deine Bestellung.
                </p>
              )}
              <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                <input
                  type="checkbox"
                  required
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-ink"
                />
                <span>
                  Ich habe die{" "}
                  <Link href="/cgv" target="_blank" className="underline underline-offset-4">
                    AGB
                  </Link>{" "}
                  und die{" "}
                  <Link href="/confidentialite" target="_blank" className="underline underline-offset-4">
                    Datenschutzerklärung
                  </Link>{" "}
                  gelesen und akzeptiere sie.
                </span>
              </label>
            </section>
          </form>
        </div>

        {/* Summary */}
        <aside aria-label="Zusammenfassung" className="lg:sticky lg:top-28 lg:self-start">
          <div className="bg-cream p-6 sm:p-8">
            <h2 className="eyebrow">Zusammenfassung</h2>
            <dl className="mt-6 space-y-3 text-[15px]">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Zwischensumme ({pluralize(itemCount, "Artikel", "Artikel")})</dt>
                <dd className="tabular-nums">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Versandkosten</dt>
                <dd className="tabular-nums">
                  {containerDemo ? "Auf Anfrage (Vorschau)" : shippingFee === null ? (shippingFailed ? "Wird bei der Bestellung berechnet" : "…") : shippingFee === 0 ? "Kostenlos" : formatPrice(shippingFee)}
                </dd>
              </div>
              {shipping && shippingFee !== null && shippingFee > 0 && (
                <p className="text-xs leading-relaxed text-muted">
                  Nur noch {formatPrice(shipping.threshold - subtotal)} bis zur kostenlosen Lieferung.
                </p>
              )}
              <div className="flex items-baseline justify-between gap-4 border-t border-ink/15 pt-4">
                <dt className="font-semibold">Gesamt</dt>
                <dd className="text-2xl font-semibold tabular-nums tracking-tight">{formatPrice(total)}</dd>
              </div>
              <p className="text-xs text-muted">Preise in {currency}.</p>
            </dl>

            {error && (
              <p className="mt-6 border-l-2 border-danger bg-[#2a1a1c] px-4 py-3 text-sm" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              form="checkout"
              disabled={containerDemo || submitting || paymentDisabled}
              className="btn btn-primary mt-8 w-full min-h-[54px]"
            >
              {containerDemo ? "Vorschau · Bestellung deaktiviert" : submitting ? "Wird abgeschickt…" : "Bestellung abschliessen"}
              {!submitting && <ArrowRightIcon className="btn-arrow h-4 w-4" />}
            </button>
            <ul className="mt-6 space-y-2 text-sm text-muted">
              <li className="flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-ink" /> {containerDemo ? "Demo ohne echte Bestellung" : "Sofortige Bestätigung per E-Mail"}
              </li>
              <li className="flex items-center gap-2">
                <CheckIcon className="h-4 w-4 text-ink" /> {containerDemo ? "Fiktive Preise und Verfügbarkeiten" : "PDF-Bestellübersicht dabei"}
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StepTitle({ id, step, children }: { id: string; step: number; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-4 text-xl font-semibold tracking-tight">
      <span className="flex h-8 w-8 items-center justify-center bg-ink text-xs font-semibold text-accent">
        {String(step).padStart(2, "0")}
      </span>
      {children}
    </h2>
  );
}

function Field({
  id,
  label,
  optional = false,
  error,
  className = "",
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {optional ? (
          <span className="ml-1 font-normal normal-case tracking-normal text-muted">(optional)</span>
        ) : (
          <span aria-hidden="true"> *</span>
        )}
      </label>
      {children}
      {error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function OrderConfirmation({ order, email }: { order: OrderResponse; email: string }) {
  const payment = order.payment_instructions;
  const [copied, setCopied] = useState<string | null>(null);
  const [qrFailed, setQrFailed] = useState(false);

  function copy(value: string, key: string) {
    navigator.clipboard?.writeText(key === "iban" ? value.replace(/\s/g, "") : value).then(
      () => {
        setCopied(key);
        setTimeout(() => setCopied(null), 1800);
      },
      () => {}
    );
  }

  const rows = [
    { key: "holder", label: "Kontoinhaber", value: payment?.account_holder },
    { key: "iban", label: "IBAN", value: payment?.iban, mono: true, copy: true },
    { key: "bic", label: "BIC", value: payment?.bic, mono: true },
    { key: "bank", label: "Bank", value: payment?.bank_name },
  ].filter((r) => r.value);

  return (
    <div className="shell grid gap-14 pb-24 pt-14 lg:grid-cols-[1fr_480px] lg:gap-20 lg:pb-32 lg:pt-20">
      <div>
        <span className="flex h-12 w-12 items-center justify-center bg-accent">
          <CheckIcon className="h-6 w-6" strokeWidth={2} />
        </span>
        <p className="eyebrow mt-8 text-muted">Bestellung eingegangen</p>
        <h1 className="display-xl mt-4">Danke für deine Bestellung.</h1>
        <p className="lead mt-6 max-w-xl text-muted">
          Deine Bestellung <strong className="text-ink">{order.reference}</strong> ist eingegangen. Eine
          Bestätigungs-E-Mail mit der PDF-Übersicht ist gerade an{" "}
          <strong className="text-ink">{email}</strong> unterwegs. Deine Bestellung wird vorbereitet, sobald deine
          Zahlung von{" "}
          <strong className="text-ink">{formatAmount(Number(order.total), order.currency)}</strong> eingegangen ist.
        </p>
        <p className="mt-3 text-sm text-muted">
          Zwischensumme {formatAmount(Number(order.subtotal), order.currency)} ·{" "}
          {Number(order.shipping_fee) > 0 ? `Lieferung ${formatAmount(Number(order.shipping_fee), order.currency)}` : "Lieferung kostenlos"}
        </p>
        <Link href="/boutique" className="btn btn-outline mt-10">
          <BagIcon className="h-4 w-4" />
          Weiter einkaufen
        </Link>
      </div>

      <section aria-labelledby="titre-paiement" className="on-dark self-start bg-ink p-6 sm:p-8">
        <p className="eyebrow text-accent">Zahlung</p>
        <h2 id="titre-paiement" className="mt-3 text-2xl font-semibold tracking-tight">
          Zahlungsinformationen
        </h2>
        {payment?.instructions && <p className="mt-4 text-sm leading-relaxed text-white/70">{payment.instructions}</p>}

        {rows.length > 0 ? (
          <dl className="mt-6 divide-y divide-white/10 border-y border-white/10 text-sm">
            {rows.map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-4 py-3.5">
                <dt className="text-white/60">{row.label}</dt>
                <dd className={`flex items-center gap-3 text-right font-medium ${row.mono ? "font-mono" : ""}`}>
                  {row.value}
                  {row.copy && (
                    <button
                      type="button"
                      onClick={() => copy(row.value!, row.key)}
                      className="font-sans text-xs font-semibold uppercase tracking-wider text-accent underline underline-offset-4"
                    >
                      {copied === row.key ? "Kopiert" : "Kopieren"}
                    </button>
                  )}
                </dd>
              </div>
            ))}
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="text-white/60">Zweck / Referenz</dt>
              <dd className="flex items-center gap-3 font-semibold text-accent">
                {order.reference}
                <button
                  type="button"
                  onClick={() => copy(order.reference, "ref")}
                  className="text-xs font-semibold uppercase tracking-wider underline underline-offset-4"
                >
                  {copied === "ref" ? "Kopiert" : "Kopieren"}
                </button>
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-6 text-sm text-white/70">
            Die Zahlungsinformationen findest du in der Bestätigungs-E-Mail.
          </p>
        )}

        {!qrFailed && (
          <div className="mt-6 border-t border-white/10 pt-6">
            <p className="eyebrow text-accent">QR-Rechnung</p>
            <div className="mt-4 flex items-center gap-5">
              {/* QR served by the API with the right bytes; next/image would add
                  nothing here (images.unoptimized) and needs remotePatterns. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`${API_URL}/orders/${order.reference}/qrbill.png`}
                alt={`QR-Rechnung für Bestellung ${order.reference}`}
                width={140}
                height={140}
                loading="eager"
                className="h-[140px] w-[140px] shrink-0 bg-white p-2"
                onError={() => setQrFailed(true)}
              />
              <p className="text-sm leading-relaxed text-white/70">
                Scanne den QR-Code mit deiner Banking-App, um Zahlungsempfänger, Betrag und Referenz automatisch
                vorzufüllen. Er steht auch in der Bestätigungs-E-Mail und im PDF.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
