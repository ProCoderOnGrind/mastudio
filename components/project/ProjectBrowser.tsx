"use client";
import { Suspense, useEffect, useState } from "react";
import CategoryParam from "@/components/CategoryParam";
import ProjectList from "@/components/project/ProjectList";
import CategoryBar from "@/components/project/CategoryBar";
import ProjectListEditable from "@/components/tina/ProjectListEditable";
import { PROJECTS, projectsByCategory } from "@/data/projects";
import { isCategoryKey, categoryLabel } from "@/data/categories";
import { fullTitle, HOME_TITLE } from "@/lib/seo";

/**
 * The homepage's filter row and project list. The filter runs in the browser
 * because the site is exported as static files, with no server to read
 * `?category=`.
 */
export default function ProjectBrowser({
  tina,
}: {
  /** Dev only: the Tina query behind click-to-edit. */
  tina?: React.ComponentProps<typeof ProjectListEditable>["tina"];
}) {
  const [category, setCategory] = useState<string | null>(null);
  const active = category && isCategoryKey(category) ? category : null;

  // The exported page has one <title>, so switching filters updates it here. A
  // filter URL opened directly keeps the page's title: Next sets it last.
  useEffect(() => {
    document.title = fullTitle(
      active ? `${categoryLabel(active)} Projects — Architecture Studio in Tirana` : HOME_TITLE,
    );
  }, [active]);

  return (
    <>
      <Suspense fallback={null}>
        <CategoryParam onChange={setCategory} />
      </Suspense>
      {/* The design opens straight on the project grid, so the page's one h1 is
          carried for crawlers and screen readers without altering the layout. */}
      <h1 className="sr-only">
        {active
          ? `${categoryLabel(active)} projects — MA Studio & Partners, architecture studio in Tirana, Albania`
          : "MA Studio & Partners — architecture, urban planning, landscape and interior design studio in Tirana, Albania"}
      </h1>
      <CategoryBar active={active} />
      {tina ? (
        <ProjectListEditable activeCategory={active} tina={tina} />
      ) : (
        <ProjectList projects={active ? projectsByCategory(active) : PROJECTS} />
      )}
    </>
  );
}
