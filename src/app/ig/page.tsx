import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CarCard } from "@/components/car-card";
import { CardGridSkeleton } from "@/components/notice";
import { PageLinks } from "@/components/page-links";
import { getInstagramCars } from "@/lib/api";

export const metadata: Metadata = {
  title: "Колите от Instagram",
  description: "Колите, които публикувахме в Instagram, най-новите първи: отворете колата за снимки, данни и крайна цена.",
  alternates: { canonical: "/ig" },
  robots: { index: false, follow: true },
};

/** The cars' links carry where the visitor came from: the link in the Instagram profile. */
const IG_QUERY = "?utm_source=instagram&utm_medium=social&utm_campaign=bio";
const PAGE_SIZE = 24;

/** The page for the link in the Instagram profile: the cars posted to Instagram, the most recently posted first. */
export default function InstagramPage({ searchParams }: PageProps<"/ig">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Колите от Instagram</h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">
        Най-новите коли от нашия Instagram са първи. Натиснете колата, за да видите всички снимки, данните и крайната
        цена до България.
      </p>
      <div className="mt-8">
        <Suspense fallback={<CardGridSkeleton count={6} />}>
          <InstagramCars searchParams={searchParams} />
        </Suspense>
      </div>
      <div className="mt-12 flex flex-wrap gap-3">
        <Link href={`/cars${IG_QUERY}`} className="btn-accent">
          Всички коли в сайта
        </Link>
        <Link href={`/zapitvane${IG_QUERY}`} className="btn-ghost">
          Изпрати ни запитване
        </Link>
      </div>
    </div>
  );
}

async function InstagramCars({ searchParams }: { searchParams: PageProps<"/ig">["searchParams"] }) {
  const raw = (await searchParams).page;
  const requested = Number(Array.isArray(raw) ? raw[0] : raw);
  const page = Number.isInteger(requested) && requested > 1 ? requested - 1 : 0;
  const result = await getInstagramCars(page, PAGE_SIZE);
  if (result.items.length === 0) {
    return <p className="text-muted">Скоро тук ще са колите от нашия Instagram.</p>;
  }
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {result.items.map((car) => (
          <CarCard key={car.id} car={car} query={IG_QUERY} />
        ))}
      </div>
      <PageLinks page={result.page} totalPages={result.totalPages} href={(p) => (p === 0 ? "/ig" : `/ig?page=${p + 1}`)} />
    </>
  );
}
