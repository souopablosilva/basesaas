"use client";

import { trpc } from "@/lib/trpc";
import { useState } from "react";

export function NotesPanel() {
  const utils = trpc.useUtils();
  const tenant = trpc.tenant.context.useQuery();
  const list = trpc.notes.list.useQuery();
  const create = trpc.notes.create.useMutation({
    onSuccess: async () => {
      await utils.notes.list.invalidate();
    },
  });
  const remove = trpc.notes.delete.useMutation({
    onSuccess: async () => {
      await utils.notes.list.invalidate();
    },
  });
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(formData: FormData) {
    setError(null);
    try {
      await create.mutateAsync({
        title: String(formData.get("title") ?? ""),
        body: String(formData.get("body") ?? ""),
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível salvar.");
    }
  }

  const readOnly = tenant.data?.supportReadOnly;

  return (
    <div className="stack">
      {readOnly ? <p className="muted">Modo acompanhamento: criação e exclusão estão bloqueadas no servidor.</p> : null}
      {readOnly ? null : (
      <form className="stack" action={onSubmit}>
        <label>
          Título
          <input name="title" required maxLength={120} />
        </label>
        <label>
          Texto
          <textarea name="body" rows={3} maxLength={8000} />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button type="submit" disabled={create.isPending}>
          {create.isPending ? "Salvando…" : "Adicionar nota"}
        </button>
      </form>
      )}
      {list.isLoading ? <p className="muted">Carregando…</p> : null}
      {list.data?.length === 0 ? <p className="muted">Nenhuma nota nesta organização.</p> : null}
      {list.data?.map((note) => (
        <article className="note" key={note.id}>
          <strong>{note.title}</strong>
          <p>{note.body}</p>
          {readOnly ? null : (
          <button type="button" className="ghost" onClick={() => remove.mutate({ id: note.id })}>
            Excluir
          </button>
          )}
        </article>
      ))}
    </div>
  );
}
