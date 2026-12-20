import Link from "next/link";
import { ButtonLink } from "@/components/button";
import { admin as text } from "./messages";

export function RecordList({
  title,
  create,
  records,
}: {
  title: string;
  create?: { href: string; label: string };
  records: { href: string; name: string; note: string }[];
}) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {create && (
        <ButtonLink href={create.href} className="self-start">
          {create.label}
        </ButtonLink>
      )}
      {records.length === 0 && <p>{text.none}</p>}
      <ul className="divide-y divide-line">
        {records.map((record) => (
          <li key={record.href}>
            <Link
              href={record.href}
              className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-2 hover:text-primary"
            >
              <span className="font-medium">{record.name}</span>
              <span className="text-sm text-muted">{record.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
