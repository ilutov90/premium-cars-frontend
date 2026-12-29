/* eslint-disable @next/next/no-img-element -- the photos are served by our backend / its storage */
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { parseBlocks, type Inline } from "@/lib/blog-markup";
import type { BlogImage } from "@/lib/types";

function Text({ parts }: { parts: Inline[] }): ReactNode {
  return parts.map((p, i) => {
    if (p.type === "text") return <Fragment key={i}>{p.text}</Fragment>;
    const children = <Text parts={p.children} />;
    if (p.type === "bold") return <strong key={i}>{children}</strong>;
    if (p.type === "italic") return <em key={i}>{children}</em>;
    if (p.href.startsWith("/")) {
      return (
        <Link key={i} href={p.href}>
          {children}
        </Link>
      );
    }
    const outside = /^https?:/i.test(p.href);
    return (
      <a key={i} href={p.href} {...(outside ? { target: "_blank", rel: "noopener" } : {})}>
        {children}
      </a>
    );
  });
}

function Lines({ lines }: { lines: Inline[][] }) {
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      <Text parts={line} />
    </Fragment>
  ));
}

/** An article's text (see `blog-markup.ts`); a photo that was deleted is left out. Also the admin panel's preview. */
export function BlogBody({ body, images }: { body: string; images: BlogImage[] }) {
  const urls = new Map(images.map((i) => [i.id, i.url]));
  return (
    <div className="space-y-5 text-lg leading-relaxed break-words text-ink-soft [&_a]:font-semibold [&_a]:text-accent-dark [&_a]:underline [&_a]:underline-offset-2 [&_strong]:text-ink">
      {parseBlocks(body).map((b, i) => {
        switch (b.type) {
          case "h2":
            return (
              <h2 key={i} className="pt-5 text-2xl leading-tight font-extrabold tracking-tight text-ink">
                <Lines lines={b.lines} />
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} className="pt-2 text-xl leading-tight font-bold text-ink">
                <Lines lines={b.lines} />
              </h3>
            );
          case "quote":
            return (
              <blockquote key={i} className="border-l-4 border-accent pl-5 text-ink italic">
                <Lines lines={b.lines} />
              </blockquote>
            );
          case "ul":
          case "ol": {
            const List = b.type;
            return (
              <List key={i} className={`space-y-2 pl-6 ${b.type === "ul" ? "list-disc" : "list-decimal"} marker:text-accent`}>
                {b.items.map((item, n) => (
                  <li key={n} className="pl-1">
                    <Text parts={item} />
                  </li>
                ))}
              </List>
            );
          }
          case "image": {
            const url = urls.get(b.id);
            if (!url) return null;
            return (
              <figure key={i} className="py-2">
                <img src={url} alt={b.alt} loading="lazy" decoding="async" className="mx-auto max-h-[80vh] rounded-2xl" />
                {b.alt && <figcaption className="mt-2 text-center text-sm text-muted">{b.alt}</figcaption>}
              </figure>
            );
          }
          default:
            return (
              <p key={i}>
                <Lines lines={b.lines} />
              </p>
            );
        }
      })}
    </div>
  );
}
