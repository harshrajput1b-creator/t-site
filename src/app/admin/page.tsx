import type { Metadata } from "next";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { getContent, getEnquiries } from "@/lib/store";
import { formatDate } from "@/lib/format";
import { Mark } from "@/components/Mark";
import { logout, remove } from "./actions";
import { ContactForm, LoginForm, NoteForm, VideoForm } from "./forms";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function Delete({ type, id }: { type: string; id: string }) {
  return (
    <details>
      <summary className="cursor-pointer text-sm text-muted">Delete</summary>
      <form action={remove} className="mt-3">
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="id" value={id} />
        <button className="button">Delete permanently</button>
      </form>
    </details>
  );
}

function Item({ title, meta, type, id, children }: { title: string; meta: string; type: string; id: string; children: React.ReactNode }) {
  return (
    <li className="space-y-3 border-t border-line py-5">
      <p className="font-serif text-xl">{title}</p>
      <p className="text-sm text-muted">{meta}</p>
      <details>
        <summary className="cursor-pointer text-sm">Edit</summary>
        <div className="mt-6">{children}</div>
      </details>
      <Delete type={type} id={id} />
    </li>
  );
}

export default async function Admin() {
  if (!(await isAdmin()))
    return (
      <main className="mx-auto max-w-sm px-6 py-24">
        <Mark className="h-16 w-auto" />
        <h1 className="display mt-10 mb-10 text-4xl">Content admin</h1>
        {adminConfigured() ? (
          <LoginForm />
        ) : (
          <p className="leading-loose">
            Admin is switched off. Set ADMIN_PASSWORD (12 or more characters) and ADMIN_SECRET (32 or more) in
            .env.local, then restart the site.
          </p>
        )}
      </main>
    );

  const [{ videos, notes, contact }, enquiries] = await Promise.all([getContent(), getEnquiries()]);

  return (
    <main className="shell py-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-4xl">Content admin</h1>
        <div className="flex gap-4">
          <a href="/admin/journal" className="button button-solid">Market Journal studio</a>
          <a href="/admin/atlas" className="button button-solid">Market Atlas studio</a>
          <a href="/" className="button">View site</a>
          <form action={logout}><button className="button">Sign out</button></form>
        </div>
      </div>
      <div className="mt-16 grid gap-20 lg:grid-cols-2">
        <section>
          <h2 className="mb-8 font-serif text-3xl">Add a video</h2>
          <VideoForm />
          <ul className="mt-10">
            {videos.map((v) => (
              <Item key={v.id} type="video" id={v.id} title={v.title} meta={`${v.category}, ${formatDate(v.date)}${v.featured ? ", featured" : ""}`}>
                <VideoForm video={v} />
              </Item>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-8 font-serif text-3xl">Write a note</h2>
          <NoteForm />
          <ul className="mt-10">
            {notes.map((n) => (
              <Item key={n.id} type="note" id={n.id} title={n.title} meta={`${n.kind}, ${formatDate(n.date)}`}>
                <NoteForm note={n} />
              </Item>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-8 font-serif text-3xl">Contact details</h2>
          <ContactForm contact={contact} />
        </section>
        <section>
          <h2 className="mb-8 font-serif text-3xl">Enquiries</h2>
          {enquiries.length === 0 && <p className="text-muted">No enquiries yet. Messages from the contact form appear here.</p>}
          <ul>
            {enquiries.map((e) => (
              <li key={e.id} className="space-y-3 border-t border-line py-5">
                <p>{e.name}, <a className="underline" href={`mailto:${e.email}`}>{e.email}</a></p>
                <p className="text-sm text-muted">{formatDate(e.at)}</p>
                <p className="whitespace-pre-line">{e.message}</p>
                <Delete type="enquiry" id={e.id} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
