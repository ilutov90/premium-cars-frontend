import Link from "next/link";
import { CarImage } from "@/components/car-image";
import { formatDateOnly } from "@/lib/format";
import type { BlogCard } from "@/lib/types";

/** Cards of blog articles: photo, date, title and the short text; the whole card is the link. */
export function BlogCards({ items, heading: Heading = "h2" }: { items: BlogCard[]; heading?: "h2" | "h3" }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((a) => (
        <li
          key={a.slug}
          className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-card transition hover:border-ink/30"
        >
          <CarImage src={a.coverUrl} alt="" className="aspect-[16/9] w-full object-cover" />
          <div className="flex flex-1 flex-col p-5">
            <p className="text-xs text-muted">
              <time dateTime={a.publishedAt}>{formatDateOnly(a.publishedAt)}</time> · {a.readingMinutes} мин четене
            </p>
            <Heading className="mt-1.5 text-lg leading-snug font-bold group-hover:text-accent">
              <Link href={`/blog/${a.slug}`} className="after:absolute after:inset-0">
                {a.title}
              </Link>
            </Heading>
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{a.excerpt}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
