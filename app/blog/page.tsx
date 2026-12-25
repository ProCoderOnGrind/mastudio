import type { Metadata } from "next";
import BlogBrowser from "@/components/blog/BlogBrowser";
import { POSTS, postCategoryLabel, hasPostPage } from "@/data/posts";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import { BLOG_TITLE, pageMetadata } from "@/lib/seo";
import { youtubeEmbedUrl, youtubeThumbnail, youtubeWatchUrl } from "@/lib/youtube";

const BLOG_DESCRIPTION =
  "News, awards, lectures and events from MA Studio & Partners — architecture, urban planning, landscape and interior design based in Tirana, Albania.";

// Every filter view collapses onto /blog: same document, subset of rows.
// Without this the four category URLs compete with the index for the same
// terms and split its ranking signals.
export const metadata: Metadata = pageMetadata({
  title: BLOG_TITLE,
  description: BLOG_DESCRIPTION,
  path: "/blog",
});

/**
 * Structured data for the listing. Each entry becomes a BlogPosting, and a post
 * carrying a YouTube link also gets VideoObject markup so the video is eligible
 * for video rich results and the Google video tab.
 */
function blogSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": absoluteUrl("/blog#blog"),
    name: `Blog | ${SITE_NAME}`,
    description: BLOG_DESCRIPTION,
    url: absoluteUrl("/blog"),
    publisher: { "@id": absoluteUrl("/#organization") },
    blogPost: POSTS.map((post) => {
      const watch = youtubeWatchUrl(post.video);
      // Posts with their own page point at it; the rest resolve to the listing.
      const page = hasPostPage(post) ? absoluteUrl(`/blog/${post.slug}`) : absoluteUrl("/blog");
      return {
        "@type": "BlogPosting",
        "@id": hasPostPage(post) ? `${page}#post` : absoluteUrl(`/blog#${post.slug}`),
        headline: post.title,
        description: post.excerpt,
        datePublished: post.date,
        articleSection: postCategoryLabel(post.category),
        author: { "@id": absoluteUrl("/#organization") },
        publisher: { "@id": absoluteUrl("/#organization") },
        mainEntityOfPage: page,
        url: page,
        ...(post.image ? { image: absoluteUrl(post.image) } : {}),
        ...(watch
          ? {
              video: {
                "@type": "VideoObject",
                name: post.title,
                description: post.excerpt,
                uploadDate: post.date,
                contentUrl: watch,
                embedUrl: youtubeEmbedUrl(post.video),
                thumbnailUrl: youtubeThumbnail(post.video),
              },
            }
          : {}),
      };
    }),
  };
}

export default async function BlogPage() {
  let tina;
  if (process.env.NODE_ENV === "development") {
    const { client } = await import("@/tina/__generated__/client");
    const res = await client.queries.posts({ relativePath: "posts.json" });
    tina = { query: res.query, variables: res.variables, data: res.data };
  }

  return (
    <div>
      <script
        type="application/ld+json"
        // Static, author-controlled content — no user input reaches this string.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema()) }}
      />
      <BlogBrowser tina={tina} />
    </div>
  );
}
