import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BlogCards } from "@/components/blog-cards";
import { InquiryCta, inquiryHref } from "@/components/inquiry-link";
import { CardGridSkeleton, Notice } from "@/components/notice";
import { PageLinks } from "@/components/page-links";
import { getBlogPage } from "@/lib/api";
import { breadcrumbJsonLd, itemListJsonLd, jsonLdScript } from "@/lib/seo";
import { site } from "@/lib/site";

const PAGE_SIZE = 12;
const description =
  "Полезни статии за вноса на автомобили от Южна Корея, Китай и Канада: цени, митница, регистрация, проверка и избор на кола.";

const withPage = (n: number) => (n > 1 ? `/blog?page=${n}` : "/blog");

/** The 1-based page from `?page=`; anything else is page 1. */
function pageNumber(raw: string | string[] | undefined): number {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v && /^\d{1,4}$/.test(v) && Number(v) >= 1 ? Number(v) : 1;
}

export async function generateMetadata({ searchParams }: PageProps<"/blog">): Promise<Metadata> {
  const n = pageNumber((await searchParams).page);
  const title = n > 1 ? `Блог, страница ${n}` : "Блог за внос на автомобили";
  const page = await getBlogPage(n - 1, PAGE_SIZE).catch(() => null);
  return {
    title,
    description,
    alternates: { canonical: withPage(n) },
    // nothing to index until the first article (or on a page after the last)
    ...(page?.items.length === 0 ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "website",
      locale: "bg_BG",
      siteName: site.brandName,
      url: withPage(n),
      title,
      description,
      images: [{ url: "/og", width: 1200, height: 630, alt: site.brandName }],
    },
  };
}

export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Блог</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted">
          Полезно за вноса на автомобили: цени, митница, регистрация, проверка и как да изберете подходящата кола.
        </p>
        <div className="mt-8">
          <Suspense fallback={<CardGridSkeleton count={6} />}>
            <Articles searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
      <InquiryCta
        title="Търсите кола от чужбина?"
        text="Кажете ни марка, модел и година и оставете телефон. Ще намерим подходящи коли и ще ви се обадим с оферти с крайна цена."
        href={inquiryHref()}
      />
    </>
  );
}

async function Articles({ searchParams }: Pick<PageProps<"/blog">, "searchParams">) {
  const n = pageNumber((await searchParams).page);
  const result = await getBlogPage(n - 1, PAGE_SIZE).then(
    (page) => ({ page, error: null }),
    (e: unknown) => ({ page: null, error: e instanceof Error ? e.message : "Грешка" }),
  );
  if (!result.page) return <Notice title="Блогът временно не е достъпен">{result.error}</Notice>;
  const page = result.page;
  if (page.items.length === 0) {
    return page.totalItems === 0 ? (
      <Notice title="Скоро тук ще има статии">
        <Link href="/cars" className="font-semibold text-accent">
          Разгледайте каталога
        </Link>
      </Notice>
    ) : (
      <Notice title="Няма статии на тази страница">
        <Link href="/blog" className="font-semibold text-accent">
          Към първата страница
        </Link>
      </Notice>
    );
  }
  const data = [
    breadcrumbJsonLd([
      ["Начало", "/"],
      ["Блог", "/blog"],
    ]),
    itemListJsonLd(
      page.items.map((a) => ({ name: a.title, path: `/blog/${a.slug}` })),
      page.page * page.size + 1,
    ),
  ];
  return (
    <>
      {data.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(d) }} />
      ))}
      <BlogCards items={page.items} />
      <PageLinks page={page.page} totalPages={page.totalPages} href={(p) => withPage(p + 1)} />
    </>
  );
}
