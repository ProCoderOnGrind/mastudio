"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import CategoryParam from "@/components/CategoryParam";
import BlogList from "@/components/blog/BlogList";
import { ArticleProvider } from "@/components/blog/ArticleContext";
import ArticleModal from "@/components/blog/ArticleModal";
import BlogListEditable from "@/components/tina/BlogListEditable";
import {
  POSTS,
  POST_CATEGORIES,
  postsByCategory,
  isPostCategory,
  postCategoryLabel,
} from "@/data/posts";
import { BLOG_TITLE, fullTitle } from "@/lib/seo";

/** The blog's filter row and entries; filters in the browser, like ProjectBrowser. */
export default function BlogBrowser({
  tina,
}: {
  /** Dev only: the Tina query behind click-to-edit. */
  tina?: React.ComponentProps<typeof BlogListEditable>["tina"];
}) {
  const [category, setCategory] = useState<string | null>(null);
  const active = category && isPostCategory(category) ? category : null;

  // The exported page has one <title>, so switching filters updates it here. A
  // filter URL opened directly keeps the page's title: Next sets it last.
  useEffect(() => {
    document.title = fullTitle(
      active ? `${postCategoryLabel(active)} — Blog` : BLOG_TITLE,
    );
  }, [active]);

  const chipBase =
    "label inline-flex items-center border border-hairline px-3 py-2.5 transition-colors md:py-1.5";

  return (
    <>
      <Suspense fallback={null}>
        <CategoryParam onChange={setCategory} />
      </Suspense>

      {/* The design opens straight on the filter row and the hero photo, so the
          page's one h1 is carried for crawlers and screen readers without
          altering that layout. */}
      <h1 className="sr-only">
        {active ? `${postCategoryLabel(active)} — MA Studio & Partners blog` : "MA Studio & Partners blog — news, awards, lectures and events"}
      </h1>

      <nav className="no-scrollbar flex gap-2 overflow-x-auto px-5 pt-8 pb-5 md:pt-10" aria-label="Filter posts by category">
        <Link
          href="/blog"
          aria-current={!active ? "true" : undefined}
          className={`${chipBase} ${!active ? "border-black bg-black text-white" : "hover:bg-black hover:text-white"}`}
        >
          All
        </Link>
        {POST_CATEGORIES.map((c) => {
          const isActive = active === c.key;
          return (
            <Link
              key={c.key}
              href={`/blog?category=${c.key}`}
              aria-current={isActive ? "true" : undefined}
              className={`${chipBase} ${isActive ? "border-black bg-black text-white" : "hover:bg-black hover:text-white"}`}
            >
              {c.label}
            </Link>
          );
        })}
      </nav>

      {/* The provider wraps the rows so a click opens the article over the
          listing; the standalone /blog/<slug> page stays the crawlable copy. */}
      <ArticleProvider>
        <div className="mt-2">
          {tina ? (
            <BlogListEditable activeCategory={active} tina={tina} />
          ) : (
            <BlogList posts={active ? postsByCategory(active) : POSTS} />
          )}
        </div>
        <ArticleModal />
      </ArticleProvider>
    </>
  );
}
