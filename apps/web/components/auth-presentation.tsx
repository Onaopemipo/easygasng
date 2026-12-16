"use client";
import React, { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { ArrowLeft, LockKeyhole, Mail, UserRound } from "lucide-react";
import Link from "./workspace-link";
import { ThemeToggle } from "./theme-provider";
import { FormInput } from "./password-input";
import "../app/auth-access.css";

/** Account mode changes are local history updates, never analytics-driven document navigation. */
export function AuthModeLink({ href, busy = false, children, ...props }: {
  href: string; busy?: boolean; children: ReactNode;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return <a {...props} href={href} aria-disabled={busy || undefined} onClick={(event) => {
    props.onClick?.(event);
    if (busy) { event.preventDefault(); return; }
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target === "_blank") return;
    const next = new URL(href, window.location.href);
    if (next.origin !== window.location.origin || !["/login", "/register"].includes(next.pathname)) return;
    event.preventDefault();
    if (next.href === window.location.href) return;
    window.history.pushState(null, "", next.pathname + next.search + next.hash);
  }}>{children}</a>;
}

export function AuthShell({ mode, title, description, back = "/", onBack, children }: {
  mode: "signin" | "register" | "recovery" | "link";
  title: string; description?: string; back?: string; onBack?: () => void; children: ReactNode;
}) {
  return <section className={`eg-auth eg-auth-access eg-auth-${mode}`} data-auth-design="compact-brand" aria-label={title}>
    <aside className="eg-auth-hero" aria-label="Your EasyGas account">
      <div className="eg-auth-brand-copy">
        <span className="eg-auth-kicker"><span /> YOUR EVERYDAY, MADE EASIER</span>
        <h2>More cooking.<br /><span>Less worry.</span></h2>
        <p>Gas deliveries, services and everyday essentials. All in one place.</p>
      </div>
      <div className="eg-auth-product-art" aria-hidden="true">
        <div className="eg-auth-art-orbit" />
        <img src="/assets/cylinder-illustration.png" alt="" width="220" height="330" />
        <span className="eg-auth-art-note"><span /> A little more peace of mind.</span>
      </div>
      <div className="eg-auth-brand-footer"><span>Order with ease</span><i /><span>Stay in control</span></div>
    </aside>
    <div className="eg-auth-panel">
      <div className="eg-auth-toolbar">
        {onBack ? <button type="button" onClick={onBack} className="eg-auth-back" aria-label="Go back"><ArrowLeft size={17}/><span>Back</span></button> : (/^\/(login|register)(\?|$)/.test(back) ? <AuthModeLink href={back} className="eg-auth-back" aria-label="Go back"><ArrowLeft size={17}/><span>Back</span></AuthModeLink> : <Link href={back} className="eg-auth-back" aria-label="Go back"><ArrowLeft size={17}/><span>Back</span></Link>)}
        <div className="eg-auth-logo"><img src="/assets/easygas-logo-hd.png" alt="EasyGas Energy Solutions" width="150" height="50" /></div>
        <ThemeToggle />
      </div>
      <header className="eg-auth-heading"><h1>{title}</h1>{description && <p>{description}</p>}</header>
      {children}
    </div>
  </section>;
}

export function AuthField({
  label,
  icon = "mail",
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: "mail" | "person" | "lock";
}) {
  const id = useId(),
    Icon = icon === "lock" ? LockKeyhole : icon === "person" ? UserRound : Mail;
  return (
    <div className="eg-auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="eg-auth-input">
        <Icon size={21} aria-hidden="true" />
        <FormInput {...props} id={id} />
      </div>
    </div>
  );
}
