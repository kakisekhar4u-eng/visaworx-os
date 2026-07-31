"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, PencilLine } from "lucide-react";
import { Container } from "../../common/components/Container";
import { routes } from "../../common/config/routes";
import { site } from "../../common/config/site";
import {
  contexts,
  destinations,
  findOption,
  guides,
  services,
  SUMMARY_MAX,
  SUMMARY_MIN,
  type ConsultationOption,
} from "../../common/content/consultation";
import { consultationRequestSchema } from "../../common/validation/consultation";

const STEPS = ["Destination", "Service", "Your situation", "Contact details", "Review & consent"];

type ConsultationPageProps = {
  initialCountry?: string;
  initialService?: string;
  context?: string;
  guide?: string;
};

type FieldErrors = Partial<
  Record<"country" | "service" | "summary" | "name" | "email" | "phone" | "consent", string>
>;

type Status = "idle" | "submitting" | "success" | "error";

export function ConsultationPage({
  initialCountry,
  initialService,
  context,
  guide,
}: ConsultationPageProps) {
  const contextEntry = contexts.find((entry) => entry.slug === context);
  const guideEntry = guides.find((entry) => entry.slug === guide);

  const [step, setStep] = useState(0);
  const [country, setCountry] = useState(initialCountry ?? "");
  const [service, setService] = useState(initialService ?? contextEntry?.service ?? "");
  const [summary, setSummary] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [reference, setReference] = useState<string | null>(null);

  const requestIdRef = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const visitedRef = useRef(false);

  useEffect(() => {
    // Move focus to the step heading on every step change (not initial load)
    // so keyboard and screen-reader users always land on the new step.
    if (visitedRef.current) {
      headingRef.current?.focus();
    }
    visitedRef.current = true;
  }, [step]);

  function fieldError(field: keyof typeof consultationRequestSchema.shape, value: string) {
    const result = consultationRequestSchema.shape[field].safeParse(value);
    if (result.success) return undefined;
    return result.error.issues[0]?.message;
  }

  function validateStep(current: number): FieldErrors {
    const stepErrors: FieldErrors = {};
    if (current === 0 && !country) {
      stepErrors.country = "Please choose a destination to continue.";
    }
    if (current === 1 && !service) {
      stepErrors.service = "Please choose the support you are looking for.";
    }
    if (current === 2) {
      const message = fieldError("summary", summary);
      if (message) stepErrors.summary = message;
    }
    if (current === 3) {
      const nameMessage = fieldError("name", name);
      if (nameMessage) stepErrors.name = nameMessage;
      const emailMessage = fieldError("email", email);
      if (emailMessage) stepErrors.email = emailMessage;
      const phoneMessage = fieldError("phone", phone);
      if (phoneMessage) stepErrors.phone = phoneMessage;
    }
    return stepErrors;
  }

  function goToStep(next: number) {
    setErrors({});
    setStep(next);
  }

  function handleContinue() {
    const stepErrors = validateStep(step);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    goToStep(step + 1);
  }

  async function handleSubmit() {
    if (!consent) {
      setErrors({
        consent: "Please confirm you understand this is a consultation request.",
      });
      return;
    }
    setErrors({});
    setStatus("submitting");
    // One id per request so retries can be de-duplicated downstream.
    requestIdRef.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/consultation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId: requestIdRef.current,
          country,
          service,
          summary: summary.trim(),
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          consent,
          ...(contextEntry ? { context: contextEntry.slug } : {}),
          ...(guideEntry ? { guide: guideEntry.slug } : {}),
        }),
      });
      const data = await response.json().catch(() => null);
      if (response.ok && data?.ok) {
        setReference(typeof data.reference === "string" ? data.reference : null);
        setStatus("success");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <section className="bg-[#f4f7fb] py-16 sm:py-24">
        <Container>
          <div
            role="status"
            className="mx-auto max-w-2xl rounded-[2rem] border border-[#0b3478]/10 bg-white p-8 text-center shadow-[0_25px_70px_rgba(7,31,74,.10)] sm:p-12"
          >
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#0b3478]" />
            <h1 className="mt-6 text-3xl font-black text-[#071f4a]">
              Your consultation request has been received.
            </h1>
            {reference && (
              <p className="mt-4 font-semibold text-slate-700">
                Reference: <span className="font-mono">{reference}</span>
              </p>
            )}
            <p className="mt-5 leading-7 text-slate-600">
              A Visaworx consultant will contact you using the details you shared. This was a
              consultation request — not a visa application — and it does not guarantee any
              visa outcome.
            </p>
            <div className="mt-8">
              <Link
                href={routes.home}
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#c92027] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#a81a20]"
              >
                Back to Visaworx
              </Link>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="bg-[#f4f7fb] py-14 sm:py-20">
      <Container>
        <div className="mx-auto max-w-3xl">
          <p className="text-sm font-extrabold uppercase tracking-[0.2em] text-[#c92027]">
            Book a consultation
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-[#071f4a] sm:text-4xl">
            Speak to a Visaworx expert
          </h1>
          <p className="mt-4 leading-7 text-slate-600">
            This is a consultation request — not a visa application. Visa decisions are made
            solely by the relevant authority, and Visaworx does not guarantee approval.
          </p>
          {(contextEntry || guideEntry) && (
            <p className="mt-4 inline-flex items-center rounded-full bg-[#071f4a] px-4 py-2 text-sm font-semibold text-white">
              {contextEntry ? contextEntry.label : `Coming from: ${guideEntry!.label}`}
            </p>
          )}

          <nav aria-label="Consultation steps" className="mt-8">
            <p className="text-sm font-bold text-slate-600">
              Step {step + 1} of {STEPS.length}
            </p>
            <ol className="mt-3 flex flex-wrap gap-2">
              {STEPS.map((label, index) => (
                <li
                  key={label}
                  aria-current={index === step ? "step" : undefined}
                  className={`rounded-full px-4 py-2 text-xs font-bold ${
                    index === step
                      ? "bg-[#0b3478] text-white"
                      : index < step
                        ? "bg-white text-[#0b3478]"
                        : "bg-white text-slate-500"
                  }`}
                >
                  {label}
                </li>
              ))}
            </ol>
          </nav>

          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (step < STEPS.length - 1) handleContinue();
              else void handleSubmit();
            }}
            className="mt-6 rounded-[2rem] border border-[#0b3478]/10 bg-white p-6 shadow-[0_25px_70px_rgba(7,31,74,.08)] sm:p-10"
          >
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl font-extrabold text-[#071f4a] outline-none"
            >
              {STEPS[step]}
            </h2>

            {step === 0 && (
              <OptionList
                name="country"
                legend="Where do you want to go?"
                options={destinations}
                value={country}
                onChange={setCountry}
                error={errors.country}
              />
            )}

            {step === 1 && (
              <OptionList
                name="service"
                legend="What support are you looking for?"
                options={services}
                value={service}
                onChange={setService}
                error={errors.service}
              />
            )}

            {step === 2 && (
              <div className="mt-6">
                <label htmlFor="summary" className="font-bold text-[#071f4a]">
                  Tell us about your situation
                </label>
                <p className="mt-1 text-sm text-slate-600">
                  Purpose of travel, rough timeline, and anything you are unsure about.
                </p>
                <textarea
                  id="summary"
                  name="summary"
                  rows={6}
                  maxLength={SUMMARY_MAX}
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  aria-invalid={Boolean(errors.summary)}
                  aria-describedby="summary-hint summary-error"
                  className="mt-3 w-full rounded-2xl border border-slate-300 p-4 leading-7 text-slate-800"
                />
                <p id="summary-hint" className="mt-2 text-sm text-slate-600">
                  {summary.length}/{SUMMARY_MAX} characters (minimum {SUMMARY_MIN})
                </p>
                {errors.summary && <FieldError id="summary-error" message={errors.summary} />}
              </div>
            )}

            {step === 3 && (
              <div className="mt-6 grid gap-5">
                <Field
                  id="name"
                  label="Full name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={setName}
                  error={errors.name}
                />
                <Field
                  id="email"
                  label="Email address"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={setEmail}
                  error={errors.email}
                />
                <Field
                  id="phone"
                  label="Phone number"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={setPhone}
                  error={errors.phone}
                />
                <p className="text-sm leading-6 text-slate-600">
                  We use these details only to arrange your consultation. They are never shown
                  in the page address or stored in your browser.
                </p>
              </div>
            )}

            {step === 4 && (
              <div className="mt-6">
                <dl className="divide-y divide-slate-200 rounded-2xl border border-slate-200">
                  <ReviewRow
                    label="Destination"
                    value={findOption(destinations, country)?.label ?? ""}
                    onEdit={() => goToStep(0)}
                  />
                  <ReviewRow
                    label="Service"
                    value={findOption(services, service)?.label ?? ""}
                    onEdit={() => goToStep(1)}
                  />
                  <ReviewRow label="Your situation" value={summary} onEdit={() => goToStep(2)} />
                  <ReviewRow
                    label="Contact details"
                    value={`${name} · ${email} · ${phone}`}
                    onEdit={() => goToStep(3)}
                  />
                </dl>

                <label className="mt-6 flex cursor-pointer gap-3 rounded-2xl bg-[#f4f7fb] p-4">
                  <input
                    type="checkbox"
                    name="consent"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    aria-describedby="consent-error"
                    className="mt-1 h-5 w-5 shrink-0 accent-[#0b3478]"
                  />
                  <span className="text-sm leading-6 text-slate-700">
                    I understand this is a request for a consultation with Klar Travels, not a
                    visa application, and that no visa outcome is guaranteed. I agree to be
                    contacted about my request using the details above.
                  </span>
                </label>
                {errors.consent && <FieldError id="consent-error" message={errors.consent} />}

                {status === "error" && (
                  <div
                    role="alert"
                    className="mt-6 rounded-2xl border border-[#c92027]/30 bg-[#fdf2f2] p-4 text-sm leading-6 text-[#8f1216]"
                  >
                    We could not send your request. Nothing has been lost — please try again,
                    or email us directly at{" "}
                    <a className="font-bold underline" href={`mailto:${site.supportEmail}`}>
                      {site.supportEmail}
                    </a>
                    .
                  </div>
                )}
              </div>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step - 1)}
                  disabled={status === "submitting"}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#0b3478]/20 bg-white px-6 py-3 text-sm font-semibold text-[#0b3478] transition hover:bg-[#f4f7fb] disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={status === "submitting"}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#c92027] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#a81a20] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {step < STEPS.length - 1 ? (
                  <>
                    Continue <ArrowRight className="h-4 w-4" />
                  </>
                ) : status === "submitting" ? (
                  "Sending…"
                ) : (
                  "Send consultation request"
                )}
              </button>
            </div>
          </form>
        </div>
      </Container>
    </section>
  );
}

function OptionList({
  name,
  legend,
  options,
  value,
  onChange,
  error,
}: {
  name: string;
  legend: string;
  options: ConsultationOption[];
  value: string;
  onChange: (slug: string) => void;
  error?: string;
}) {
  return (
    <fieldset className="mt-6">
      <legend className="font-bold text-[#071f4a]">{legend}</legend>
      {error && <FieldError id={`${name}-error`} message={error} />}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {options.map((option) => (
        <label
          key={option.slug}
          className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm font-semibold transition ${
            value === option.slug
              ? "border-[#0b3478] bg-[#f4f7fb] text-[#071f4a]"
              : "border-slate-200 bg-white text-slate-700 hover:border-[#0b3478]/40"
          }`}
        >
          <input
            type="radio"
            name={name}
            value={option.slug}
            checked={value === option.slug}
            onChange={() => onChange(option.slug)}
            className="h-5 w-5 shrink-0 accent-[#0b3478]"
          />
          {option.label}
        </label>
      ))}
      </div>
    </fieldset>
  );
}

function Field({
  id,
  label,
  type,
  autoComplete,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  type: string;
  autoComplete: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-bold text-[#071f4a]">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-error`}
        className="mt-2 min-h-12 w-full rounded-2xl border border-slate-300 px-4 text-slate-800"
      />
      {error && <FieldError id={`${id}-error`} message={error} />}
    </div>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-2 text-sm font-semibold text-[#c92027]">
      {message}
    </p>
  );
}

function ReviewRow({
  label,
  value,
  onEdit,
}: {
  label: string;
  value: string;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 p-4">
      <div className="min-w-0">
        <dt className="text-sm font-bold text-[#071f4a]">{label}</dt>
        <dd className="mt-1 break-words text-sm leading-6 text-slate-600">{value}</dd>
      </div>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${label.toLowerCase()}`}
        className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold text-[#0b3478] hover:bg-[#f4f7fb]"
      >
        <PencilLine className="h-4 w-4" /> Edit
      </button>
    </div>
  );
}
