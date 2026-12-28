import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { Atlas } from "@/components/atlas/Atlas";
import { getAtlas } from "@/lib/store";
import { visibleNodes } from "@/lib/atlas/types";
import "./atlas.css";

export const metadata: Metadata = {
  title: "Market Atlas",
  description: "An interactive map of trading concepts: liquidity, structure, price action, risk and psychology.",
};
export const dynamic = "force-dynamic";

export default async function AtlasPage() {
  // Only published fields ever reach the browser.
  const nodes = visibleNodes(await getAtlas());
  return (
    <>
      <div aria-hidden className="atmosphere">
        <div className="light light-red" />
        <div className="light light-green" />
      </div>
      <Nav />
      <main><Atlas nodes={nodes} /></main>
    </>
  );
}
