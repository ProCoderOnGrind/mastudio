"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getImageProps } from "next/image";
import { motion } from "framer-motion";
import { tinaField } from "tinacms/dist/react";
import { nextProject, type Project } from "@/data/projects";
import { hasDescription } from "@/lib/projectDescription";
import { VIEWER_QUALITY } from "@/lib/photoVariants.mjs";
import { projectImageAlt } from "@/lib/projectSeo";
import ProjectDetails from "./ProjectDetails";

/**
 * Project image viewer.
 *  - MOBILE: swipeable photo cards (whole photo, never cropped).
 *  - DESKTOP: one full photo per screen; each wheel step (or arrow key) slides
 *    exactly one photo left/right. The final step lands on the Next project.
 *
 * `onNext`, when provided (viewer), makes the Next panel a button (in-place
 * crossfade). Without it (standalone page) the Next panel is a link.
 */
export default function ProjectStrip({
  project,
  onNext,
  editTarget,
}: {
  project: Project;
  onNext?: () => void;
  /** Raw Tina list item for click-to-edit (dev only); undefined in production. */
  editTarget?: any;
}) {
  return (
    <div className="flex h-full flex-col">
      {/* MOBILE */}
      <div className="min-h-0 flex-1 md:hidden">
        <MobileCover project={project} onNext={onNext} editTarget={editTarget} />
      </div>
      {/* DESKTOP */}
      <div className="hidden min-h-0 flex-1 md:block">
        <DesktopSlides project={project} onNext={onNext} editTarget={editTarget} />
      </div>
    </div>
  );
}

function DesktopSlides({
  project,
  onNext,
  editTarget,
}: {
  project: Project;
  onNext?: () => void;
  editTarget?: any;
}) {
  const images = project.images;
  const next = nextProject(project.slug);
  // The written record rides in the strip as one more panel, so it counts
  // towards the step total and the progress bar.
  const details = hasDescription(project.description);
  const total = images.length + (details ? 1 : 0) + (next ? 1 : 0);
  const scroller = useRef<HTMLDivElement>(null);
  const idx = useRef(0);
  const locked = useRef(false);
  const [progress, setProgress] = useState(0);

  const goTo = useCallback(
    (i: number) => {
      const el = scroller.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(total - 1, i));
      idx.current = clamped;
      el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
      setProgress(total > 1 ? clamped / (total - 1) : 0);
    },
    [total],
  );

  // Reset to the first photo when the project changes in-place (Next project).
  useEffect(() => {
    idx.current = 0;
    const el = scroller.current;
    if (el) el.scrollLeft = 0;
    // Intentional synchronous reset on project change (single render, no cascade).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(0);
  }, [project.slug]);

  // One wheel "tick" = exactly one photo. A short lock absorbs trackpad
  // momentum / repeated wheel events so a single gesture only steps once.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (locked.current) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 6) return;
      locked.current = true;
      goTo(idx.current + (delta > 0 ? 1 : -1));
      window.setTimeout(() => {
        locked.current = false;
      }, 700);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        goTo(idx.current + 1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        goTo(idx.current - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [goTo]);

  return (
    <div className="flex h-full flex-col">
      <div
        ref={scroller}
        className="no-scrollbar flex min-h-0 flex-1 snap-x snap-mandatory overflow-hidden"
      >
        {images.map((src, i) => (
          <section
            key={src}
            className="relative flex h-full w-full shrink-0 snap-center items-center justify-center bg-[#f4f4f3] p-3"
          >
            <ViewerPhoto
              src={src}
              alt={projectImageAlt(project, i)}
              first={i === 0}
              className="h-full w-full object-contain"
              tinaTarget={editTarget ? tinaField(editTarget, "images") : undefined}
            />
            {/* Name + meta overlaid on the first photo */}
            {i === 0 && (
              <div className="pointer-events-none absolute bottom-0 left-0 p-8">
                <h1
                  className="text-[clamp(28px,4vw,56px)] uppercase leading-none text-white mix-blend-difference"
                  data-tina-field={editTarget ? tinaField(editTarget, "name") : undefined}
                >
                  {project.name}
                </h1>
                <div
                  className="label mt-2 text-white mix-blend-difference"
                  data-tina-field={editTarget ? tinaField(editTarget, "location") : undefined}
                >
                  {project.location}
                </div>
                <div
                  className="label mt-1 text-white mix-blend-difference"
                  data-tina-field={editTarget ? tinaField(editTarget, "type") : undefined}
                >
                  {project.type} · {project.year}
                </div>
              </div>
            )}
          </section>
        ))}

        {details && (
          <section className="flex h-full w-full shrink-0 snap-center items-center overflow-y-auto px-16 py-12">
            <ProjectDetails project={project} editTarget={editTarget} />
          </section>
        )}

        {next && (
          <section className="flex h-full w-full shrink-0 snap-center flex-col justify-center px-16">
            {onNext ? (
              <button type="button" onClick={onNext} className="group/next text-left" aria-label={`Next project: ${next.name}`}>
                <div className="label meta mb-3">Next project</div>
                <div className="text-[clamp(28px,4vw,56px)] uppercase leading-none transition-colors group-hover/next:text-accent">
                  {next.name} →
                </div>
                <div className="label meta mt-2">{next.location}</div>
              </button>
            ) : (
              <Link href={`/projects/${next.slug}`} className="group/next" aria-label={`Next project: ${next.name}`}>
                <div className="label meta mb-3">Next project</div>
                <div className="text-[clamp(28px,4vw,56px)] uppercase leading-none transition-colors group-hover/next:text-accent">
                  {next.name} →
                </div>
                <div className="label meta mt-2">{next.location}</div>
              </Link>
            )}
          </section>
        )}
      </div>

      {/* progress bar */}
      <div className="h-[3px] w-full bg-hairline">
        <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}

function MobileCover({
  project,
  onNext,
  editTarget,
}: {
  project: Project;
  onNext?: () => void;
  editTarget?: any;
}) {
  const images = project.images;
  const next = nextProject(project.slug);
  const details = hasDescription(project.description);
  const ref = useRef<HTMLDivElement>(null);
  // Reset to the first photo when the project changes in-place (Next project).
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = 0;
  }, [project.slug]);

  const EASE = [0.22, 1, 0.36, 1] as const;

  return (
    <div ref={ref} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden bg-[#f0f0f0]">
      {images.map((src, i) => (
        <section key={src} className="flex h-full w-screen shrink-0 snap-center items-center justify-center px-5">
          {/* Full photo in a clean card — never cropped; whole image always shown. */}
          <motion.figure
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE, delay: i === 0 ? 0.12 : 0 }}
            className="w-full overflow-hidden rounded-md bg-white shadow-[0_18px_42px_-18px_rgba(0,0,0,0.45)]"
          >
            <ViewerPhoto
              src={src}
              alt={projectImageAlt(project, i)}
              first={i === 0}
              className="w-full"
              tinaTarget={editTarget ? tinaField(editTarget, "images") : undefined}
            />
            <figcaption className="px-4 py-3.5">
              <div className="text-[16px] font-semibold uppercase tracking-tight" data-tina-field={editTarget ? tinaField(editTarget, "name") : undefined}>
                {project.name}
              </div>
              <div className="meta mt-0.5 text-[12.5px]" data-tina-field={editTarget ? tinaField(editTarget, "location") : undefined}>
                {project.location}
              </div>
              <div className="mt-1 text-[13px] text-neutral-400" data-tina-field={editTarget ? tinaField(editTarget, "type") : undefined}>
                {project.type} · {project.year}
              </div>
            </figcaption>
          </motion.figure>
        </section>
      ))}
      {details && (
        <section className="h-full w-screen shrink-0 snap-center overflow-y-auto px-5 py-8">
          <div className="rounded-md bg-white p-5 shadow-[0_18px_42px_-18px_rgba(0,0,0,0.45)]">
            <ProjectDetails project={project} variant="mobile" editTarget={editTarget} />
          </div>
        </section>
      )}

      {next && (
        <section className="flex h-full w-screen shrink-0 snap-center flex-col justify-center px-6">
          {onNext ? (
            <button type="button" onClick={onNext} className="text-left" aria-label={`Next project: ${next.name}`}>
              <div className="label meta mb-3">Next project</div>
              <div className="text-[clamp(28px,8vw,44px)] uppercase leading-none transition-colors hover:text-accent">{next.name} →</div>
              <div className="label meta mt-2">{next.location}</div>
            </button>
          ) : (
            <Link href={`/projects/${next.slug}`} aria-label={`Next project: ${next.name}`}>
              <div className="label meta mb-3">Next project</div>
              <div className="text-[clamp(28px,8vw,44px)] uppercase leading-none transition-colors hover:text-accent">{next.name} →</div>
              <div className="label meta mt-2">{next.location}</div>
            </Link>
          )}
        </section>
      )}
    </div>
  );
}

/**
 * A project photo, served as one of the resized copies
 * scripts/build-photos.mjs makes.
 *
 * The originals are up to 16 MB / 4961px; the viewer used to load them as-is,
 * all at once, so a phone pulled tens of megabytes before the first photo
 * settled. This asks for the width the screen will actually show (up to
 * 3840px for 4K / retina) as WebP at quality 90 — visually the original, at a
 * fraction of the bytes — and only the first photo loads up front. The rest
 * are lazy, which in a horizontal strip means each one starts loading just
 * before it is swiped into view.
 *
 * `getImageProps` rather than <Image>: the photos' dimensions aren't known
 * ahead of time, and a plain <img> keeps their natural aspect ratio in the
 * mobile cards without a fixed-ratio box cropping or letterboxing them.
 */
function ViewerPhoto({
  src,
  alt,
  first,
  className,
  tinaTarget,
}: {
  src: string;
  alt: string;
  /** The photo the viewer opens on: fetched immediately, at high priority. */
  first: boolean;
  className: string;
  tinaTarget?: string;
}) {
  const img = {
    ...getImageProps({ src, alt, fill: true, sizes: "100vw", quality: VIEWER_QUALITY }).props,
    // `fill` positions the image absolutely; these layouts size it themselves.
    style: undefined,
  };
  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img
      {...img}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : "auto"}
      className={className}
      draggable={false}
      data-tina-field={tinaTarget}
    />
  );
}
