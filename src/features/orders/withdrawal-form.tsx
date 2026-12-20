"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { Select, TextArea } from "@/components/field";
import { withdrawal as text } from "./messages";
import { submitWithdrawal } from "./withdrawal-actions";

type Item = { id: string; name: string; left: number };
type Draft = { items: { orderItemId: string; quantity: number }[]; reason: string };

function Choose({ items, draft, next }: { items: Item[]; draft: Draft; next: (d: Draft) => void }) {
  const [empty, setEmpty] = useState(false);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const chosen = items
      .map((item) => ({ orderItemId: item.id, quantity: Number(data.get(item.id)) }))
      .filter((line) => line.quantity > 0);
    setEmpty(chosen.length === 0);
    if (chosen.length > 0) next({ items: chosen, reason: String(data.get("reason") ?? "") });
  }

  return (
    <form onSubmit={review} className="flex flex-col gap-3">
      <p>{text.help}</p>
      {items.map((item) => (
        <Select
          key={item.id}
          name={item.id}
          label={text.quantity(item.name)}
          defaultValue={draft.items.find((line) => line.orderItemId === item.id)?.quantity ?? 0}
        >
          {Array.from({ length: item.left + 1 }, (_, count) => (
            <option key={count} value={count}>
              {count}
            </option>
          ))}
        </Select>
      ))}
      <TextArea label={text.reason} name="reason" defaultValue={draft.reason} maxLength={1000} />
      {empty && (
        <p role="alert" className="text-danger">
          {text.nothing}
        </p>
      )}
      <Button type="submit" variant="secondary" className="self-start">
        {text.review}
      </Button>
    </form>
  );
}

export function WithdrawalForm({
  orderId,
  token,
  items,
}: {
  orderId: string;
  token?: string;
  items: Item[];
}) {
  const [draft, setDraft] = useState<Draft>({ items: [], reason: "" });
  const [step, setStep] = useState<"choose" | "confirm" | "sending">("choose");
  const [outcome, setOutcome] = useState<string>();

  async function send() {
    setStep("sending");
    const result = await submitWithdrawal({ orderId, token, ...draft, confirmed: true }).catch(
      () => ({ ok: false as const }),
    );
    if (!result.ok) return setOutcome(text.failed);
    setOutcome(result.acknowledged ? text.done : text.doneNoEmail);
  }

  if (outcome) return <p role="status">{outcome}</p>;
  if (step === "choose") {
    return (
      <Choose
        items={items}
        draft={draft}
        next={(chosen) => {
          setDraft(chosen);
          setStep("confirm");
        }}
      />
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-semibold">{text.confirmTitle}</h3>
      <ul>
        {draft.items.map((line) => (
          <li key={line.orderItemId}>
            {line.quantity} x {items.find((item) => item.id === line.orderItemId)?.name}
          </li>
        ))}
      </ul>
      <div className="flex gap-3">
        <Button onClick={send} disabled={step === "sending"}>
          {step === "sending" ? text.sending : text.confirm}
        </Button>
        <Button variant="secondary" onClick={() => setStep("choose")}>
          {text.back}
        </Button>
      </div>
    </div>
  );
}
