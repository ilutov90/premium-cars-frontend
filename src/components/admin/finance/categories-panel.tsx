"use client";

import { useState } from "react";
import { useAdmin } from "../admin-context";
import { channelLabels } from "@/lib/finance";
import type { FinanceCategory, FinanceCategoryRequest, FinanceChannel, FinanceKind } from "@/lib/types";

const kindLabels: Record<FinanceKind, string> = { INCOME: "Приходи", EXPENSE: "Разходи" };

export function CategoriesPanel({ categories, onChanged }: { categories: FinanceCategory[]; onChanged: () => void }) {
  const { adminFetch } = useAdmin();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<FinanceKind>("EXPENSE");
  const [channel, setChannel] = useState<FinanceChannel | "">("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState("");

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Грешка");
    }
  };

  const toRequest = (c: FinanceCategory, patch: Partial<FinanceCategoryRequest>): FinanceCategoryRequest => ({
    kind: c.kind,
    name: c.name,
    channel: c.channel,
    sortOrder: c.sortOrder,
    archived: c.archived,
    ...patch,
  });

  const update = (c: FinanceCategory, patch: Partial<FinanceCategoryRequest>) =>
    run(() => adminFetch(`/api/admin/finance/categories/${c.id}`, { method: "PUT", body: JSON.stringify(toRequest(c, patch)) }));

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const sortOrder = Math.max(0, ...categories.filter((c) => c.kind === kind).map((c) => c.sortOrder)) + 10;
    void run(async () => {
      await adminFetch("/api/admin/finance/categories", {
        method: "POST",
        body: JSON.stringify({ kind, name: trimmed, channel: kind === "EXPENSE" && channel ? channel : null, sortOrder, archived: false }),
      });
      setName("");
      setChannel("");
    });
  };

  const remove = (c: FinanceCategory) => {
    if (!window.confirm(`Да изтрия ли категория „${c.name}“?`)) return;
    void run(() => adminFetch(`/api/admin/finance/categories/${c.id}`, { method: "DELETE" }));
  };

  return (
    <div>
      <form onSubmit={add} className="mb-4 flex flex-wrap items-end gap-2">
        <div>
          <label className="label" htmlFor="c-kind">
            Вид
          </label>
          <select id="c-kind" value={kind} onChange={(e) => setKind(e.target.value as FinanceKind)} className="field">
            <option value="EXPENSE">Разход</option>
            <option value="INCOME">Приход</option>
          </select>
        </div>
        <div className="min-w-48 flex-1">
          <label className="label" htmlFor="c-name">
            Нова категория
          </label>
          <input id="c-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className="field" />
        </div>
        {kind === "EXPENSE" && (
          <div>
            <label className="label" htmlFor="c-channel">
              Реклама в
            </label>
            <select id="c-channel" value={channel} onChange={(e) => setChannel(e.target.value as FinanceChannel | "")} className="field">
              <option value="">Не е реклама</option>
              <option value="FACEBOOK">{channelLabels.FACEBOOK}</option>
              <option value="GOOGLE">{channelLabels.GOOGLE}</option>
            </select>
          </div>
        )}
        <button type="submit" className="btn-primary">
          Добави
        </button>
      </form>
      {error && <p className="mb-3 text-sm font-semibold text-danger">{error}</p>}
      {(["INCOME", "EXPENSE"] as const).map((k) => (
        <div key={k} className="mb-4">
          <h3 className="mb-1 text-sm font-bold">{kindLabels[k]}</h3>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {categories
              .filter((c) => c.kind === k)
              .map((c) => (
                <li key={c.id} className={`flex flex-wrap items-center gap-3 px-3 py-2 text-sm ${c.archived ? "text-muted" : ""}`}>
                  {editing === c.id ? (
                    <form
                      className="flex flex-1 gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editName.trim()) void update(c, { name: editName.trim() }).then(() => setEditing(null));
                      }}
                    >
                      <input value={editName} onChange={(e) => setEditName(e.target.value)} className="field py-1!" aria-label="Име" autoFocus />
                      <button type="submit" className="btn-primary px-4! py-1.5!">
                        Запази
                      </button>
                      <button type="button" onClick={() => setEditing(null)} className="btn-ghost px-4! py-1.5!">
                        Отказ
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="min-w-40 flex-1 font-semibold">
                        {c.name}
                        {c.archived && " (архивирана)"}
                      </span>
                      {k === "EXPENSE" && (
                        <select
                          value={c.channel ?? ""}
                          onChange={(e) => update(c, { channel: (e.target.value || null) as FinanceChannel | null })}
                          className="field w-auto! py-1! text-xs!"
                          aria-label="Канал на рекламата"
                        >
                          <option value="">Не е реклама</option>
                          <option value="FACEBOOK">{channelLabels.FACEBOOK}</option>
                          <option value="GOOGLE">{channelLabels.GOOGLE}</option>
                        </select>
                      )}
                      <button
                        type="button"
                        className="font-semibold underline"
                        onClick={() => {
                          setEditing(c.id);
                          setEditName(c.name);
                        }}
                      >
                        Преименувай
                      </button>
                      <button type="button" className="font-semibold underline" onClick={() => update(c, { archived: !c.archived })}>
                        {c.archived ? "Върни" : "Архивирай"}
                      </button>
                      {!c.used && (
                        <button type="button" className="font-semibold text-danger underline" onClick={() => remove(c)}>
                          Изтрий
                        </button>
                      )}
                    </>
                  )}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
