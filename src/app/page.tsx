import { Nav } from "@/components/Nav";
import { ScrollAtmosphere } from "@/components/ScrollAtmosphere";
import { About, Hero, Research, Turn } from "@/components/sections";
import { Media } from "@/components/Media";
import { Contact } from "@/components/Contact";
import { getContent } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { videos, notes, contact } = await getContent();
  return (
    <>
      <ScrollAtmosphere />
      <Nav />
      <main>
        <Hero />
        <About />
        <Turn />
        <Research notes={notes} />
        <Media videos={videos} channel={contact.youtube} />
      </main>
      <Contact details={contact} />
    </>
  );
}
