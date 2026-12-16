"use client";

import { useEffect, useState } from "react";
import { useAdmin } from "./admin-context";
import type { FbGroup, FbGroupRequest } from "@/lib/types";

const empty: FbGroupRequest = { name: "", url: "", note: "", active: true, sortOrder: 0 };

const requestOf = (g: FbGroup, patch: Partial<FbGroupRequest> = {}): FbGroupRequest => ({
  name: g.name,
  url: g.url,
  note: g.note ?? "",
  active: g.active,
  sortOrder: g.sortOrder,
  ...patch,
});

/** The Facebook groups the cars are shared to by hand ("Facebook групи" on the templates page). */
export function FbGroupsSettings() {
  const { adminFetch } = useAdmin();
  const [groups, setGroups] = useState<FbGroup[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editId, setEditId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<FbGroupRequest>(empty);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    adminFetch<FbGroup[]>("/api/admin/fb-groups")
      .then(setGroups)
      .catch(() => setFailed(true));
  }, [adminFetch]);

  if (failed) return null;

  const error = (e: unknown) => setMessage({ ok: false, text: e instanceof Error ? e.message : "Грешка" });

  async function save(id: number | "new", body: FbGroupRequest): Promise<boolean> {
    setBusy(true);
    setMessage(null);
    try {
      const saved = await adminFetch<FbGroup>(id === "new" ? "/api/admin/fb-groups" : `/api/admin/fb-groups/${id}`, {
        method: id === "new" ? "POST" : "PUT",
        body: JSON.stringify(body),
      });
      setGroups((list) => {
        const next = id === "new" ? [...(list ?? []), saved] : (list ?? []).map((g) => (g.id === id ? saved : g));
        return next.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "bg"));
      });
      return true;
    } catch (e) {
      error(e);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (editId === null) return;
    if (await save(editId, { ...form, name: form.name.trim(), url: form.url.trim(), note: form.note.trim() })) {
      setEditId(null);
      setMessage({ ok: true, text: "Запазено ✓" });
    }
  }

  async function remove(g: FbGroup) {
    if (!confirm(`Да изтрия ли групата „${g.name}“? Отметките къде е споделена коя кола също се изтриват.`)) return;
    setBusy(true);
    setMessage(null);
    try {
      await adminFetch<void>(`/api/admin/fb-groups/${g.id}`, { method: "DELETE" });
      setGroups((list) => (list ?? []).filter((x) => x.id !== g.id));
    } catch (e) {
      error(e);
    } finally {
      setBusy(false);
    }
  }

  const edit = (g: FbGroup) => {
    setForm(requestOf(g));
    setEditId(g.id);
    setMessage(null);
  };

  return (
    <section id="fb-groups" className="mt-5 scroll-mt-24 rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Facebook групи</h2>
        <button
          type="button"
          className="btn-ghost px-3! py-1.5! text-xs!"
          disabled={busy}
          onClick={() => {
            setForm({ ...empty, sortOrder: (groups?.length ?? 0) + 1 });
            setEditId("new");
            setMessage(null);
          }}
        >
          Добави група
        </button>
      </div>
      <p className="mt-1 max-w-3xl text-sm text-muted">
        Групите, в които споделяте колите на ръка (от колата: „Сподели в Facebook групи“). Страницата трябва да е член на
        групата и групата трябва да позволява публикации от страници. Facebook няма API за групи, затова публикуването
        е ръчно: приложението само копира текста и отваря групата.
      </p>

      {editId !== null && (
        <div className="mt-3 grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            Име
            <input className="field mt-1" value={form.name} maxLength={150} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            Линк към групата
            <input
              className="field mt-1"
              value={form.url}
              maxLength={500}
              placeholder="https://www.facebook.com/groups/…"
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Бележка
            <input className="field mt-1" value={form.note} maxLength={500} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <label className="text-sm font-semibold">
            Ред
            <input
              type="number"
              className="field mt-1"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
            />
          </label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Активна
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="button" className="btn-primary px-3! py-1.5! text-sm!" disabled={busy || !form.name.trim() || !form.url.trim()} onClick={submit}>
              {busy ? "Запазване…" : "Запази"}
            </button>
            <button type="button" className="btn-ghost px-3! py-1.5! text-sm!" disabled={busy} onClick={() => setEditId(null)}>
              Отказ
            </button>
          </div>
        </div>
      )}

      {message && (
        <p className={`mt-3 text-sm font-semibold break-words ${message.ok ? "text-ok" : "text-warn"}`}>{message.text}</p>
      )}

      {groups === null ? (
        <p className="mt-3 text-sm text-muted">Зареждане…</p>
      ) : groups.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Още няма групи.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {groups.map((g) => (
            <li key={g.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${g.active ? "" : "opacity-60"}`}>
              <div className="min-w-0">
                <p className="text-sm font-semibold break-words">
                  <span className="mr-2 text-xs text-muted">#{g.sortOrder}</span>
                  {g.name}
                </p>
                <a href={g.url} target="_blank" rel="noopener noreferrer" className="text-xs break-all text-accent hover:underline">
                  {g.url}
                </a>
                {g.note && <p className="text-xs break-words text-muted">{g.note}</p>}
                <p className="text-xs text-muted">Споделени коли: {g.shares}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                <label className="flex items-center gap-1">
                  <input type="checkbox" checked={g.active} disabled={busy} onChange={() => save(g.id, requestOf(g, { active: !g.active }))} />
                  Активна
                </label>
                <button type="button" className="text-accent hover:underline" disabled={busy} onClick={() => edit(g)}>
                  Редактирай
                </button>
                <button type="button" className="text-warn hover:underline" disabled={busy} onClick={() => remove(g)}>
                  Изтрий
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
