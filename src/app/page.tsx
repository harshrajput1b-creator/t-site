import { Nav } from "@/components/Nav";
import { ScrollAtmosphere } from "@/components/ScrollAtmosphere";
import { About, Hero, Research, Turn } from "@/components/sections";
import { Media } from "@/components/Media";
import { Contact } from "@/components/Contact";
import { getContent, getJournal } from "@/lib/store";
import { Calendar } from "@/components/journal/Calendar";
import { published } from "@/lib/journal/types";
import { todayInIndia } from "@/lib/journal/dates";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [{ videos, notes, contact }, journal] = await Promise.all([getContent(), getJournal()]);
  // Only published summaries are sent to the calendar.
  const entries = published(journal).map(({ date, title, market, session, overview }) => ({
    date, title, market, session, overview: overview.slice(0, 220),
  }));
  return (
    <>
      <ScrollAtmosphere />
      <Nav />
      <main>
        <Hero />
        <About />
        <Turn />
        <Research notes={notes} journal={<Calendar entries={entries} today={todayInIndia()} />} />
        <Media videos={videos} channel={contact.youtube} />
      </main>
      <Contact details={contact} />
    </>
  );
}
