"use client";

import { useState } from "react";

type Labels = Record<string, string>;

export function ContactForm({ labels }: { labels: Labels }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"" | "sending" | "sent" | "error">("");
  const [errors, setErrors] = useState<{ email?: string; message?: string }>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next: { email?: string; message?: string } = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = labels.contactEmailError;
    if (message.trim().length < 5) next.message = labels.contactMessageError;
    else if (message.length > 4000) next.message = labels.contactMessageTooLong;
    setErrors(next);
    if (Object.keys(next).length) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          message: message.trim(),
          path: window.location.pathname,
        }),
      });
      const data = await res.json().catch(() => ({ ok: false }));
      if (res.ok && data && data.ok) {
        setStatus("sent");
        setMessage("");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit} noValidate>
      <h2 className="contact-form-title">{labels.contactFormTitle}</h2>
      <div className="tool-field">
        <label htmlFor="contact-email">{labels.contactEmailLabel}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          placeholder={labels.contactEmailPlaceholder}
          aria-invalid={errors.email ? "true" : undefined}
          aria-describedby={errors.email ? "contact-email-error" : undefined}
          onChange={(e) => setEmail(e.target.value)}
        />
        {errors.email ? (
          <p className="field-error" id="contact-email-error" role="alert">
            {errors.email}
          </p>
        ) : null}
      </div>
      <div className="tool-field">
        <label htmlFor="contact-message">{labels.contactMessageLabel}</label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          value={message}
          maxLength={4000}
          placeholder={labels.contactMessagePlaceholder}
          aria-invalid={errors.message ? "true" : undefined}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          onChange={(e) => setMessage(e.target.value)}
        />
        {errors.message ? (
          <p className="field-error" id="contact-message-error" role="alert">
            {errors.message}
          </p>
        ) : null}
      </div>
      <button
        type="submit"
        className="btn btn-primary contact-submit"
        aria-busy={status === "sending" ? "true" : undefined}
      >
        {status === "sending" ? labels.contactSending : labels.contactSubmit}
      </button>
      <p
        className={`contact-status${status === "error" ? " is-error" : ""}${status === "sent" ? " is-sent" : ""}`}
        data-shipsite-status
        role="status"
        aria-live="polite"
      >
        {status === "sent" ? labels.contactSent : status === "error" ? labels.contactFailed : ""}
      </p>
    </form>
  );
}
