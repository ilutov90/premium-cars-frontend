// The blog's small markup (stored by the backend as plain text, `BlogText` there): "## " and "### " headings, "- " and
// "1. " lists, "> " quotes, "**bold**", "*italic*", "[text](address)" links and, on a line of its own,
// "![description](image:12)" photos. HTML in the text is shown as text, never as HTML.

export type Inline =
  | { type: "text"; text: string }
  | { type: "bold"; children: Inline[] }
  | { type: "italic"; children: Inline[] }
  | { type: "link"; href: string; children: Inline[] };

export type Block =
  | { type: "h2" | "h3" | "p" | "quote"; lines: Inline[][] }
  | { type: "ul" | "ol"; items: Inline[][] }
  | { type: "image"; id: number; alt: string };

const imageLine = /^!\[([^\]]*)\]\(image:(\d+)\)$/;
const inline = /!\[[^\]]*\]\([^)\s]*\)|\*\*(.+?)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*|\[([^\]]+)\]\(([^)\s]+)\)/;

/** The address when it is safe to link to: a site page, a section, http(s), mail or phone; else null. */
export function safeHref(address: string): string | null {
  const a = address.trim();
  if (/^(https?:\/\/|mailto:|tel:|#)/i.test(a)) return a;
  return /^\/(?![/\\])/.test(a) ? a : null;
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  for (let m = inline.exec(rest); m; m = inline.exec(rest)) {
    if (m.index > 0) out.push({ type: "text", text: rest.slice(0, m.index) });
    const [all, bold, italic, label, address] = m;
    if (bold !== undefined) out.push({ type: "bold", children: parseInline(bold) });
    else if (italic !== undefined) out.push({ type: "italic", children: parseInline(italic) });
    else if (label !== undefined) {
      const href = safeHref(address);
      if (href) out.push({ type: "link", href, children: parseInline(label) });
      else out.push({ type: "text", text: label });
    } // a photo inside a sentence is left out: photos stand on their own line
    rest = rest.slice(m.index + all.length);
  }
  if (rest) out.push({ type: "text", text: rest });
  return out;
}

/** The text as blocks; a blank line ends a paragraph, a single new line stays a new line. */
export function parseBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  let open = false; // the last block still takes lines of its kind
  for (const raw of body.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      open = false;
      continue;
    }
    const image = imageLine.exec(line);
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (image) {
      blocks.push({ type: "image", id: Number(image[2]), alt: image[1].trim() });
      open = false;
      continue;
    }
    if (heading) {
      blocks.push({ type: heading[1].length === 2 ? "h2" : "h3", lines: [parseInline(heading[2])] });
      open = false;
      continue;
    }
    const mark = /^(-|>|\d+\.)\s+(.+)$/.exec(line);
    const type = !mark ? "p" : mark[1] === "-" ? "ul" : mark[1] === ">" ? "quote" : "ol";
    const content = parseInline(mark ? mark[2] : line);
    const last = blocks[blocks.length - 1];
    if (open && last?.type === type) {
      if ("items" in last) last.items.push(content);
      else if ("lines" in last) last.lines.push(content);
    } else if (type === "ul" || type === "ol") {
      blocks.push({ type, items: [content] });
    } else {
      blocks.push({ type, lines: [content] });
    }
    open = true;
  }
  return blocks;
}

/** The ids of the photos the text shows. */
export const usedImageIds = (body: string): number[] =>
  parseBlocks(body).flatMap((b) => (b.type === "image" ? [b.id] : []));

const imageLines = (id: number) => new RegExp(`^([ \\t]*!\\[)([^\\]\\n]*)(\\]\\(image:${id}\\))`, "gm");

/** What the text says under a photo, as typed; "" when it says nothing or does not show the photo. */
export const imageAlt = (body: string, id: number): string => imageLines(id).exec(body)?.[2] ?? "";

/** The text with another description under the photo, wherever the photo is shown. */
export function withImageAlt(body: string, id: number, alt: string): string {
  const clean = cleanAlt(alt);
  return body.replace(imageLines(id), (_, start: string, __, end: string) => start + clean + end);
}

/** A description without the characters that would break its line of markup. */
export const cleanAlt = (alt: string): string => alt.replace(/[[\]\n]/g, " ");
