import type { Metadata } from "next";
import ProjectBrowser from "@/components/project/ProjectBrowser";
import IntroOverlay from "@/components/intro/IntroOverlay";
import { HOME_TITLE, pageMetadata } from "@/lib/seo";

// Kept under ~155 characters so Google shows it whole instead of writing its own.
const HOME_DESCRIPTION =
  "MA Studio & Partners is an architecture studio in Tirana, Albania: architecture, urban planning, landscape and interior design, continuing DEA Studio since 2000.";

/**
 * The homepage carried no metadata of its own, so it fell back to the bare
 * studio name — a title with no service or location terms at all, which is
 * exactly what non-brand searches ("architecture studio in Tirana") match on.
 *
 * The ?category= grid is a filtered view of the same collection, so it
 * canonicalises onto "/" (the dedicated /projects/<category> pages are the
 * indexable versions).
 */
export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: "/",
});

export default async function Home() {
  let tina;
  if (process.env.NODE_ENV === "development") {
    const { client } = await import("@/tina/__generated__/client");
    const res = await client.queries.projects({ relativePath: "projects.json" });
    tina = { query: res.query, variables: res.variables, data: res.data };
  }

  return (
    <div>
      <IntroOverlay />
      <ProjectBrowser tina={tina} />
    </div>
  );
}
