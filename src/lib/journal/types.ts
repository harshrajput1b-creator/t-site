export type Picture = { url: string; caption: string; note: string };

export type JournalData = {
  date: string; // YYYY-MM-DD
  title: string;
  market: string;
  session: string;
  overview: string;
  observations: string;
  analysis: string;
  takeaways: string; // one per line
  images: Picture[];
  related: string[]; // entry IDs
};

/** The draft is what Pushpender edits; `live` is the copy visitors see. */
export type Entry = { id: string; draft: JournalData; live: JournalData | null; createdAt: string; updatedAt: string };

export type Published = JournalData & { id: string };

export const published = (entries: Entry[]): Published[] =>
  entries
    .flatMap((e) => (e.live ? [{ ...e.live, id: e.id }] : []))
    .sort((a, b) => a.date.localeCompare(b.date));

export const state = (e: Entry) =>
  !e.live ? "Draft" : JSON.stringify(e.live) === JSON.stringify(e.draft) ? "Published" : "Unpublished changes";
