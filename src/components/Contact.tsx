"use client";

import { useActionState } from "react";
import { sendEnquiry } from "@/app/actions";
import type { Contact as ContactDetails, FormState } from "@/lib/types";
import { Mark } from "./Mark";

export function Contact({ details }: { details: ContactDetails }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendEnquiry, {});
  const links = [
    ["Email", details.email && `mailto:${details.email}`],
    ["YouTube", details.youtube],
    ["LinkedIn", details.linkedin],
    ["X", details.x],
    ["GitHub", details.github],
  ].filter(([, href]) => href);

  return (
    <footer id="contact" className="shell pt-32 pb-10">
      <div className="grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="display heading">Begin a conversation.</h2>
          <p className="mt-6 max-w-[40ch] leading-loose text-muted">
            For learning, collaboration and professional enquiries.
          </p>
          {links.length > 0 && (
            <ul className="mt-12 border-t border-line">
              {links.map(([label, href]) => (
                <li key={label} className="border-b border-line">
                  <a
                    href={href}
                    {...(label !== "Email" && { target: "_blank", rel: "noreferrer" })}
                    className="block py-5 font-serif text-2xl transition-all duration-300 hover:pl-3 hover:text-accent"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form action={action} className="space-y-8 lg:col-span-6 lg:col-start-7">
          <label className="field">Name<input name="name" required maxLength={100} autoComplete="name" /></label>
          <label className="field">Email<input name="email" type="email" required maxLength={200} autoComplete="email" /></label>
          <label className="field">Message<textarea name="message" required minLength={10} maxLength={3000} rows={5} /></label>
          <input name="company" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
          <button className="button button-solid" disabled={pending}>{pending ? "Sending" : "Send enquiry"}</button>
          <p role="status" className={state.error ? "text-accent" : ""}>{state.error ?? state.message}</p>
        </form>
      </div>

      <div className="mt-32 flex flex-col items-center">
        <Mark className="h-40 w-auto" />
      </div>
      <p className="mt-20 border-t border-line pt-8 text-sm leading-relaxed text-muted">
        T publishes educational content. Nothing here is investment advice or a solicitation to buy
        or sell any security. Trading involves risk of loss.
      </p>
    </footer>
  );
}
