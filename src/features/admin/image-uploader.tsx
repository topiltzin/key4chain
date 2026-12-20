"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { confirmImageUpload, deleteImage, requestImageUpload } from "./image-actions";
import { admin as text } from "./messages";
import { resizeToJpegs } from "./resize";

type Owner = { type: "product" | "artisan"; id: string };

async function upload(owner: Owner, file: File, altText: string): Promise<string | null> {
  const images = await resizeToJpegs(file);
  const ticket = await requestImageUpload(owner);
  if (!ticket.ok) return ticket.error;
  const { key, urls } = ticket.data;
  const responses = await Promise.all(
    [...images].map(([width, body]) =>
      fetch(urls[width], { method: "PUT", body, headers: { "Content-Type": "image/jpeg" } }),
    ),
  );
  if (responses.some((response) => !response.ok)) return text.uploadFailed;
  const saved = await confirmImageUpload({ owner, key, altText });
  return saved.ok ? null : saved.error;
}

export function ImageUploader({ owner }: { owner: Owner }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("photo");
    const altText = String(data.get("altText") ?? "").trim();
    if (!(file instanceof File) || !/^image\/(jpeg|png|webp)$/.test(file.type) || !altText) {
      setMessage({ error: true, text: text.badImage });
      return;
    }
    setBusy(true);
    const error = await upload(owner, file, altText).catch(() => text.uploadFailed);
    setBusy(false);
    setMessage({ error: Boolean(error), text: error ?? text.uploaded });
    if (!error) {
      form.reset();
      router.refresh();
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Field label={text.photo} name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
      <Field label={text.altText} name="altText" maxLength={200} />
      <p aria-live="polite" className={message?.error ? "text-danger" : "text-primary"}>
        {message?.text}
      </p>
      <Button type="submit" disabled={busy} className="self-start">
        {busy ? text.uploading : text.upload}
      </Button>
    </form>
  );
}

export function DeleteImageButton({ id }: { id: string }) {
  const router = useRouter();
  const [error, setError] = useState<string>();

  async function remove() {
    const result = await deleteImage(id);
    if (result.ok) router.refresh();
    else setError(result.error);
  }

  return (
    <div>
      <Button variant="danger" onClick={remove}>
        {text.delete}
      </Button>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
