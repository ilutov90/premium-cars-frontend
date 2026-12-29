"use client";
/* eslint-disable @next/next/no-img-element -- the photos are served by our backend / its storage */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAdmin } from "@/components/admin/admin-context";
import { PhotoEditor } from "@/components/admin/photo-editor";
import { BlogBody } from "@/components/blog-body";
import { cleanAlt, imageAlt, safeHref, usedImageIds, withImageAlt } from "@/lib/blog-markup";
import { shrinkPhoto } from "@/lib/shrink-photo";
import type { AdminBlogPost, BlogImage, BlogPostRequest } from "@/lib/types";

type Form = Omit<BlogPostRequest, "published">;

const empty: Form = { title: "", excerpt: "", body: "", seoTitle: "", seoDescription: "" };

const toForm = (p: AdminBlogPost): Form => ({
  title: p.title,
  excerpt: p.excerpt ?? "",
  body: p.body,
  seoTitle: p.seoTitle ?? "",
  seoDescription: p.seoDescription ?? "",
});

const same = (a: Form, b: Form) => (Object.keys(a) as (keyof Form)[]).every((k) => a[k] === b[k]);

/** The admin's typed address made linkable: "premiumcars.bg" gets https://; null when it cannot be a link. */
function linkAddress(typed: string): string | null {
  const t = typed.trim();
  if (!t || /[\s()]/.test(t)) return null;
  return safeHref(t) ?? (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(t) ? `https://${t}` : null);
}

/** Write a blog article: text with formatting buttons and photos, preview, texts for Google, draft / publish. */
export function BlogEditor({ postId }: { postId: number | null }) {
  const { adminFetch } = useAdmin();
  const router = useRouter();
  const [post, setPost] = useState<AdminBlogPost | null>(null);
  const [loading, setLoading] = useState(postId != null);
  const [form, setForm] = useState<Form>(empty);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  /** the photo open in the photo editor */
  const [editing, setEditing] = useState<"cover" | BlogImage | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const caret = useRef<[number, number] | null>(null);

  const dirty = !same(form, post ? toForm(post) : empty);
  const set = (key: keyof Form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (postId == null) return;
    adminFetch<AdminBlogPost>(`/api/admin/blog/${postId}`)
      .then((p) => {
        setPost(p);
        setForm(toForm(p));
      })
      .catch((e: Error) => setMessage({ ok: false, text: e.message }))
      .finally(() => setLoading(false));
  }, [adminFetch, postId]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // after a formatting button changed the text: the cursor (or selection) goes where it belongs
  useEffect(() => {
    if (!caret.current || !area.current) return;
    area.current.focus();
    area.current.setSelectionRange(...caret.current);
    caret.current = null;
  }, [form.body]);

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage({ ok: true, text: await action() });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof Error ? e.message : "Грешка" });
    } finally {
      setBusy(false);
    }
  }

  async function store(published: boolean): Promise<AdminBlogPost> {
    if (!form.title.trim()) throw new Error("Първо напишете заглавие.");
    if (published && !form.body.trim()) throw new Error("Първо напишете текста на статията.");
    const saved = await adminFetch<AdminBlogPost>(post ? `/api/admin/blog/${post.id}` : "/api/admin/blog", {
      method: post ? "PUT" : "POST",
      body: JSON.stringify({ ...form, published }),
    });
    setPost(saved);
    setForm(toForm(saved));
    // the same editor goes on at the article's own address
    if (!post) window.history.replaceState(null, "", `/admin/blog/${saved.id}`);
    return saved;
  }

  /** The article a photo belongs to; a new one is first saved as a draft. */
  const saved = async () => post ?? (await store(false));

  const save = (published: boolean, done: string) =>
    run(async () => {
      await store(published);
      return done;
    });

  const send = <T,>(path: string, method: string, body: Blob) =>
    adminFetch<T>(path, { method, body, headers: { "Content-Type": "image/jpeg" } });

  const upload = async <T,>(path: string, method: string, file: File) => send<T>(path, method, await shrinkPhoto(file));

  const setCover = (file: File) =>
    run(async () => {
      const { id } = await saved();
      const p = await upload<AdminBlogPost>(`/api/admin/blog/${id}/cover`, "PUT", file);
      setPost(p);
      return "Главната снимка е качена ✓";
    });

  const removeCover = () =>
    run(async () => {
      setPost(await adminFetch<AdminBlogPost>(`/api/admin/blog/${post!.id}/cover`, { method: "DELETE" }));
      return "Главната снимка е махната";
    });

  const addImage = (file: File) =>
    run(async () => {
      const { id } = await saved();
      const image = await upload<BlogImage>(`/api/admin/blog/${id}/images`, "POST", file);
      setPost((p) => p && { ...p, images: [...p.images, image] });
      insertImage(image.id);
      return "Снимката е добавена в текста. Запазете статията.";
    });

  /** Another file for the same photo: it stays where it is in the text, so there is nothing to save. */
  const replaceImage = (image: BlogImage, file: File) =>
    run(async () => {
      showImage(await upload<BlogImage>(`/api/admin/blog/${post!.id}/images/${image.id}`, "PUT", file));
      return "Снимката е сменена ✓";
    });

  const showImage = (image: BlogImage) =>
    setPost((p) => p && { ...p, images: p.images.map((i) => (i.id === image.id ? image : i)) });

  /** The photo editor's result; a failure is shown there, so the crop is not lost. */
  async function saveEdited(photo: Blob) {
    if (editing === "cover") setPost(await send<AdminBlogPost>(`/api/admin/blog/${post!.id}/cover`, "PUT", photo));
    else showImage(await send<BlogImage>(`/api/admin/blog/${post!.id}/images/${editing!.id}`, "PUT", photo));
    setEditing(null);
    setMessage({ ok: true, text: "Снимката е редактирана ✓" });
  }

  async function removeImage(image: BlogImage) {
    if (!window.confirm("Да изтрия ли снимката? Ако е в текста, ще изчезне и оттам.")) return;
    await run(async () => {
      await adminFetch<void>(`/api/admin/blog/${post!.id}/images/${image.id}`, { method: "DELETE" });
      setPost((p) => p && { ...p, images: p.images.filter((i) => i.id !== image.id) });
      const line = new RegExp(`^!\\[[^\\]\\n]*\\]\\(image:${image.id}\\)[ \\t]*\\n?`, "gm");
      setForm((f) => ({ ...f, body: f.body.replace(line, "") }));
      return "Снимката е изтрита";
    });
  }

  async function removePost() {
    if (!post || !window.confirm(`Да изтрия ли „${post.title}“ заедно със снимките? Не може да се върне.`)) return;
    await run(async () => {
      await adminFetch<void>(`/api/admin/blog/${post.id}`, { method: "DELETE" });
      router.push("/admin/blog");
      return "Изтрита";
    });
  }

  /** Changes the text around the selection; `change` gets the selected text and gives the new one and what to select. */
  function edit(change: (selected: string) => { text: string; from: number; to: number }) {
    const el = area.current;
    if (!el) return;
    const [start, end] = [el.selectionStart, el.selectionEnd];
    const { text, from, to } = change(el.value.slice(start, end));
    caret.current = [start + from, start + to];
    set("body", el.value.slice(0, start) + text + el.value.slice(end));
  }

  const wrap = (mark: string, sample: string) =>
    edit((selected) => {
      const word = selected.trim() || sample;
      return { text: mark + word + mark, from: mark.length, to: mark.length + word.length };
    });

  /** Marks every selected line (or the cursor's one) as a heading, list item or quote. */
  function mark(prefix: (n: number) => string) {
    const el = area.current;
    if (!el) return;
    const start = el.value.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const next = el.value.indexOf("\n", el.selectionEnd);
    const end = next < 0 ? el.value.length : next;
    let n = 0;
    const text = el.value
      .slice(start, end)
      .split("\n")
      .map((line, _, all) => (line.trim() || all.length === 1 ? prefix(++n) + line.replace(/^(#{2,3}|-|>|\d+\.)\s+/, "") : line))
      .join("\n");
    caret.current = [start + text.length, start + text.length];
    set("body", el.value.slice(0, start) + text + el.value.slice(end));
  }

  function link() {
    const typed = window.prompt("Адрес на връзката (напр. /cars за каталога или https://…)");
    if (typed == null) return;
    const href = linkAddress(typed);
    if (!href) {
      setMessage({ ok: false, text: "Това не е адрес, към който може да се сложи връзка." });
      return;
    }
    edit((selected) => {
      const word = selected.trim() || "текст на връзката";
      return { text: `[${word}](${href})`, from: 1, to: 1 + word.length };
    });
  }

  function insertImage(id: number) {
    const alt = cleanAlt(
      window.prompt("Какво има на снимката? Показва се под нея и помага за Google. Може и празно.") ?? "",
    ).trim();
    const at = area.current?.selectionEnd ?? null;
    setForm((f) => {
      const end = at ?? f.body.length;
      const before = f.body.slice(0, end).trimEnd();
      const after = f.body.slice(end).trimStart();
      return { ...f, body: `${before}${before ? "\n\n" : ""}![${alt}](image:${id})\n\n${after}` };
    });
  }

  if (loading) return <p className="text-sm text-muted">Зареждане…</p>;
  if (postId != null && !post) return <p className="text-sm text-accent-dark">{message?.text ?? "Няма такава статия."}</p>;

  const images = post?.images ?? [];
  const used = new Set(usedImageIds(form.body));
  const tool = "rounded-lg px-2.5 py-1.5 text-sm font-semibold hover:bg-ink/5 disabled:opacity-40";
  const tools: [label: string, title: string, action: () => void][] = [
    ["Заглавие", "Подзаглавие на раздел", () => mark(() => "## ")],
    ["Подзаглавие", "По-малко подзаглавие", () => mark(() => "### ")],
    ["Удебелен", "Удебелен текст", () => wrap("**", "удебелен текст")],
    ["Курсив", "Наклонен текст", () => wrap("*", "наклонен текст")],
    ["• Списък", "Списък с точки", () => mark(() => "- ")],
    ["1. Списък", "Номериран списък", () => mark((n) => `${n}. `)],
    ["Цитат", "Цитат", () => mark(() => "> ")],
    ["Връзка", "Връзка към страница", link],
  ];

  return (
    <div className="pb-10">
      <Link href="/admin/blog" className="text-sm font-semibold text-muted hover:text-ink">
        ← Всички статии
      </Link>
      <div className="mt-2 mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-extrabold">{post ? "Статия" : "Нова статия"}</h1>
        <span className={`text-sm font-semibold ${post?.published ? "text-ok" : "text-warn"}`}>
          {post?.published ? "На сайта" : post?.publishedAt ? "Скрита" : "Чернова"}
        </span>
        {post?.published && (
          <Link href={`/blog/${post.slug}`} target="_blank" className="text-sm font-semibold text-accent hover:underline">
            Виж на сайта ↗
          </Link>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <div>
            <label className="label" htmlFor="blog-title">
              Заглавие
            </label>
            <input
              id="blog-title"
              className="field text-lg! font-bold"
              maxLength={200}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="Колко струва внос на кола от Корея?"
            />
            {post && <p className="mt-1 text-xs break-all text-muted">Адрес: /blog/{post.slug}</p>}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="label mb-0!" htmlFor="blog-body">
                Текст
              </label>
              <button
                type="button"
                className="text-sm font-semibold text-accent hover:underline"
                onClick={() => setPreview((p) => !p)}
              >
                {preview ? "← Обратно към писането" : "Преглед"}
              </button>
            </div>
            {preview ? (
              <div className="min-h-80 rounded-xl border border-line bg-paper p-5">
                {form.body.trim() ? (
                  <BlogBody body={form.body} images={images} />
                ) : (
                  <p className="text-sm text-muted">Още няма текст.</p>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-0.5 rounded-t-xl border border-b-0 border-line bg-card p-1.5">
                  {tools.map(([label, title, action]) => (
                    <button key={label} type="button" title={title} className={tool} disabled={busy} onClick={action}>
                      {label}
                    </button>
                  ))}
                  <PhotoButton className={`${tool} cursor-pointer text-accent`} disabled={busy} onPick={addImage}>
                    + Снимка
                  </PhotoButton>
                </div>
                <textarea
                  id="blog-body"
                  ref={area}
                  className="field min-h-[28rem] resize-y rounded-t-none! leading-relaxed"
                  maxLength={100000}
                  value={form.body}
                  onChange={(e) => set("body", e.target.value)}
                  placeholder="Пишете тук. Празен ред започва нов абзац."
                />
              </>
            )}
          </div>

          {images.length > 0 && (
            <div>
              <p className="label">Снимки в статията</p>
              <ul className="flex flex-wrap gap-3">
                {images.map((i) => (
                  <li key={i.id} className="w-52 rounded-xl border border-line bg-card p-2 text-xs">
                    <img src={i.url} alt="" className="h-28 w-full rounded-lg bg-paper object-cover" />
                    {used.has(i.id) && (
                      <input
                        className="field mt-2 px-2! py-1.5! text-xs!"
                        aria-label="Надпис под снимката"
                        placeholder="Надпис под снимката"
                        maxLength={300}
                        disabled={busy}
                        value={imageAlt(form.body, i.id)}
                        onChange={(e) => {
                          const alt = e.target.value;
                          setForm((f) => ({ ...f, body: withImageAlt(f.body, i.id, alt) }));
                        }}
                      />
                    )}
                    <div className="mt-2 flex flex-wrap justify-between gap-x-2 gap-y-1">
                      {!used.has(i.id) && (
                        <button
                          type="button"
                          className="font-semibold text-accent hover:underline disabled:opacity-40"
                          disabled={busy || preview}
                          onClick={() => insertImage(i.id)}
                        >
                          Вмъкни
                        </button>
                      )}
                      <PhotoButton
                        className="cursor-pointer font-semibold text-accent hover:underline"
                        disabled={busy}
                        onPick={(file) => replaceImage(i, file)}
                      >
                        Смени
                      </PhotoButton>
                      <button
                        type="button"
                        className="font-semibold text-accent hover:underline disabled:opacity-40"
                        disabled={busy}
                        onClick={() => setEditing(i)}
                      >
                        Редактирай
                      </button>
                      <button
                        type="button"
                        className="font-semibold text-muted hover:text-ink"
                        disabled={busy}
                        onClick={() => removeImage(i)}
                      >
                        Изтрий
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="label">Главна снимка</p>
            {post?.coverUrl ? (
              <img src={post.coverUrl} alt="" className="aspect-[16/9] w-full rounded-xl object-cover" />
            ) : (
              <p className="text-sm text-muted">Показва се в списъка, над статията и при споделяне. Най-добре хоризонтална.</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <PhotoButton className="btn-ghost cursor-pointer px-4! py-1.5! text-sm!" disabled={busy} onPick={setCover}>
                {post?.coverUrl ? "Смени" : "Качи снимка"}
              </PhotoButton>
              {post?.coverUrl && (
                <>
                  <button
                    type="button"
                    className="btn-ghost px-4! py-1.5! text-sm!"
                    disabled={busy}
                    onClick={() => setEditing("cover")}
                  >
                    Редактирай
                  </button>
                  <button
                    type="button"
                    className="text-sm font-semibold text-muted hover:text-ink"
                    disabled={busy}
                    onClick={removeCover}
                  >
                    Махни
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-line bg-card p-4">
            <p className="text-sm text-muted">По желание. Празните полета се попълват от статията.</p>
            <TextField
              id="blog-excerpt"
              label="Кратко описание (в списъка)"
              max={400}
              rows={3}
              value={form.excerpt}
              onChange={(v) => set("excerpt", v)}
            />
            <TextField
              id="blog-seo-title"
              label="Заглавие за Google"
              hint="до ~60 знака"
              max={160}
              rows={2}
              placeholder={form.title}
              value={form.seoTitle}
              onChange={(v) => set("seoTitle", v.replace(/\n/g, " "))}
            />
            <TextField
              id="blog-seo-description"
              label="Описание за Google"
              hint="до ~155 знака"
              max={320}
              rows={3}
              placeholder={form.excerpt}
              value={form.seoDescription}
              onChange={(v) => set("seoDescription", v.replace(/\n/g, " "))}
            />
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 mt-5 flex flex-wrap items-center gap-2 border-t border-line bg-paper py-3">
        {post?.published ? (
          <>
            <button
              type="button"
              className="btn-primary px-4! py-2! text-sm!"
              disabled={busy || !dirty}
              onClick={() => save(true, "Промените са на сайта ✓")}
            >
              Запази промените
            </button>
            <button
              type="button"
              className="btn-ghost px-4! py-2! text-sm!"
              disabled={busy}
              onClick={() => save(false, "Статията е скрита от сайта")}
            >
              Скрий от сайта
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn-accent px-4! py-2! text-sm!"
              disabled={busy}
              onClick={() => save(true, "Публикувана ✓")}
            >
              Публикувай
            </button>
            <button
              type="button"
              className="btn-ghost px-4! py-2! text-sm!"
              disabled={busy || !dirty}
              onClick={() => save(false, "Черновата е запазена ✓")}
            >
              Запази чернова
            </button>
          </>
        )}
        <span role="status" className={`text-sm font-semibold ${message ? (message.ok ? "text-ok" : "text-warn") : "text-muted"}`}>
          {busy ? "Момент…" : (message?.text ?? (dirty ? "Има незапазени промени" : ""))}
        </span>
        {post && (
          <button
            type="button"
            className="ml-auto text-sm font-semibold text-accent-dark hover:underline"
            disabled={busy}
            onClick={removePost}
          >
            Изтрий статията
          </button>
        )}
      </div>

      {post && editing && (
        <PhotoEditor
          src={`/api/admin/blog/${post.id}/${editing === "cover" ? "cover" : `images/${editing.id}`}/file`}
          aspect={editing === "cover" ? 16 / 9 : null}
          onSave={saveEdited}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function PhotoButton({
  className,
  disabled,
  onPick,
  children,
}: {
  className: string;
  disabled: boolean;
  onPick: (file: File) => void;
  children: React.ReactNode;
}) {
  return (
    <label className={`${className} ${disabled ? "pointer-events-none opacity-40" : ""}`}>
      {children}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
    </label>
  );
}

function TextField({
  id,
  label,
  hint,
  max,
  rows,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  max: number;
  rows: number;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className="field resize-y"
        rows={rows}
        maxLength={max}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="mt-1 text-xs text-muted">
        {value.length} знака{hint ? ` (${hint})` : ""}
      </p>
    </div>
  );
}
