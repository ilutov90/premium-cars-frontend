import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BlogBody } from "@/components/blog-body";
import { BlogCards } from "@/components/blog-cards";
import { InquiryCta, inquiryHref } from "@/components/inquiry-link";
import { Notice } from "@/components/notice";
import { ShareButtons } from "@/components/share-buttons";
import { getBlogArticle, getBlogPage } from "@/lib/api";
import { formatDateOnly } from "@/lib/format";
import { blogPostingJsonLd, breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const canonical = `/blog/${slug}`;
  const a = await getBlogArticle(slug).catch(() => undefined);
  if (a === null) return { title: "Статията не е намерена", robots: { index: false } };
  // backend down: the page shows a notice; no noindex (it is not gone)
  if (!a) return { alternates: { canonical } };
  return {
    title: a.seoTitle,
    description: a.seoDescription,
    alternates: { canonical },
    openGraph: {
      type: "article",
      locale: "bg_BG",
      siteName: site.brandName,
      url: canonical,
      title: a.seoTitle,
      description: a.seoDescription,
      publishedTime: a.publishedAt,
      modifiedTime: a.updatedAt,
      images: a.coverUrl
        ? [{ url: a.coverUrl, alt: a.title }]
        : [{ url: "/og", width: 1200, height: 630, alt: site.brandName }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function BlogArticlePage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <>
      <Suspense fallback={<ArticleSkeleton />}>
        <Article params={params} />
      </Suspense>
      <InquiryCta
        title="Искате да внесем кола за вас?"
        text="Кажете ни марка, модел и година и оставете телефон. Ще намерим подходящи коли и ще ви се обадим с оферти с крайна цена."
        href={inquiryHref()}
      >
        <Link href="/cars" className="btn-ghost justify-center px-6! py-3! text-base!">
          Виж каталога
        </Link>
      </InquiryCta>
      <Suspense fallback={null}>
        <MoreArticles params={params} />
      </Suspense>
    </>
  );
}

async function Article({ params }: Pick<PageProps<"/blog/[slug]">, "params">) {
  const { slug } = await params;
  const result = await getBlogArticle(slug).then(
    (article) => ({ article, error: null }),
    (e: unknown) => ({ article: undefined, error: e instanceof Error ? e.message : "Грешка" }),
  );
  if (result.article === null) notFound();
  const a = result.article;
  if (!a) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <Notice title="Статията временно не е достъпна">{result.error}</Notice>
      </div>
    );
  }
  const data = [
    blogPostingJsonLd(a),
    breadcrumbJsonLd([
      ["Начало", "/"],
      ["Блог", "/blog"],
      [a.title, `/blog/${a.slug}`],
    ]),
  ];
  return (
    <article className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
      {data.map((d, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(d) }} />
      ))}
      <Link href="/blog" className="text-sm font-semibold text-muted hover:text-ink">
        ← Към блога
      </Link>
      <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight break-words sm:text-4xl">{a.title}</h1>
      <p className="mt-3 text-sm text-muted">
        <time dateTime={a.publishedAt}>{formatDateOnly(a.publishedAt)}</time> · {a.readingMinutes} мин четене
      </p>
      {a.coverUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- served by our backend / its storage
        <img
          src={a.coverUrl}
          alt={a.title}
          fetchPriority="high"
          className="mt-6 aspect-[16/9] w-full rounded-2xl bg-line/50 object-cover"
        />
      )}
      <div className="mt-8">
        <BlogBody body={a.body} images={a.images} />
      </div>
      <div className="mt-10 border-t border-line pt-6">
        <ShareButtons title={a.title} />
      </div>
    </article>
  );
}

async function MoreArticles({ params }: Pick<PageProps<"/blog/[slug]">, "params">) {
  const { slug } = await params;
  const page = await getBlogPage(0, 4).catch(() => null);
  const items = (page?.items ?? []).filter((a) => a.slug !== slug).slice(0, 3);
  if (items.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
      <h2 className="mb-6 text-2xl font-extrabold tracking-tight">Още от блога</h2>
      <BlogCards items={items} heading="h3" />
    </section>
  );
}

function ArticleSkeleton() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
      <div className="h-4 w-28 animate-pulse rounded bg-line/60" />
      <div className="mt-5 h-10 w-5/6 animate-pulse rounded bg-line/70" />
      <div className="mt-6 aspect-[16/9] animate-pulse rounded-2xl bg-line/50" />
      <div className="mt-8 h-60 animate-pulse rounded bg-line/40" />
    </div>
  );
}
