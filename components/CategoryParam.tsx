"use client";
import { useLayoutEffect } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Reports the `?category=` filter to its parent. A component of its own because
 * `useSearchParams` leaves whatever Suspense boundary it sits in out of the
 * exported HTML; wrapping just this keeps the full list in the page for
 * crawlers and for the first paint.
 */
export default function CategoryParam({ onChange }: { onChange: (category: string | null) => void }) {
  const category = useSearchParams().get("category");
  useLayoutEffect(() => onChange(category), [category, onChange]);
  return null;
}
