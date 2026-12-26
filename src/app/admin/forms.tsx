"use client";

import { startTransition, useActionState } from "react";
import { login, saveContact, saveNote, saveVideo } from "./actions";
import type { Contact, FormState, Note, Video } from "@/lib/types";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

function Form({ action, label, children }: { action: Action; label: string; children: React.ReactNode }) {
  const [state, submit, pending] = useActionState<FormState, FormData>(action, {});
  return (
    // onSubmit instead of action keeps what you typed if validation fails.
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => submit(data));
      }}
    >
      {children}
      <button className="button button-solid" disabled={pending}>{pending ? "Saving" : label}</button>
      <p role="status">{state.error ?? state.message}</p>
    </form>
  );
}

export const LoginForm = () => (
  <Form action={login} label="Sign in">
    <label className="field">Password<input type="password" name="password" required autoComplete="current-password" /></label>
  </Form>
);

export const VideoForm = ({ video }: { video?: Video }) => (
  <Form action={saveVideo} label={video ? "Save changes" : "Add video"}>
    <input type="hidden" name="id" value={video?.id ?? ""} />
    <label className="field">YouTube link or video ID<input name="url" required defaultValue={video?.youtubeId} /></label>
    <label className="field">Title<input name="title" required maxLength={200} defaultValue={video?.title} /></label>
    <label className="field">Description<textarea name="description" rows={4} maxLength={2000} defaultValue={video?.description} /></label>
    <div className="grid gap-6 sm:grid-cols-2">
      <label className="field">Publication date<input type="date" name="date" required defaultValue={video?.date} /></label>
      <label className="field">Category<input name="category" required maxLength={40} placeholder="Market analysis" defaultValue={video?.category} /></label>
    </div>
    <label className="flex gap-3"><input type="checkbox" name="featured" defaultChecked={video?.featured} />Feature this video</label>
  </Form>
);

export const NoteForm = ({ note }: { note?: Note }) => (
  <Form action={saveNote} label={note ? "Save changes" : "Publish note"}>
    <input type="hidden" name="id" value={note?.id ?? ""} />
    <label className="field">Title<input name="title" required maxLength={200} defaultValue={note?.title} /></label>
    <div className="grid gap-6 sm:grid-cols-2">
      <label className="field">Type
        <select name="kind" defaultValue={note?.kind}>
          {["Market observation", "Trading insight", "Market analysis", "Strategy research"].map((k) => <option key={k}>{k}</option>)}
        </select>
      </label>
      <label className="field">Date<input type="date" name="date" required defaultValue={note?.date} /></label>
    </div>
    <label className="field">Text<textarea name="body" rows={8} required maxLength={8000} defaultValue={note?.body} /></label>
  </Form>
);

export const ContactForm = ({ contact }: { contact: Contact }) => (
  <Form action={saveContact} label="Save contact details">
    {([["email", "Email"], ["youtube", "YouTube link"], ["linkedin", "LinkedIn link"], ["x", "X link"], ["github", "GitHub link"]] as const).map(([name, label]) => (
      <label key={name} className="field">{label}<input name={name} type={name === "email" ? "email" : "url"} defaultValue={contact[name]} /></label>
    ))}
  </Form>
);
