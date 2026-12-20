import { useId, type ComponentProps, type ReactNode } from "react";

type Extra = { label: string; error?: string; hint?: string };

const control =
  "min-h-12 w-full rounded-card border border-line bg-surface px-4 py-2 transition-[border-color] " +
  "duration-150 hover:border-primary aria-invalid:border-danger";

function Frame({ id, label, error, hint, children }: Extra & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function aria(id: string, error?: string) {
  return {
    id,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}

// Forms pass the submitted value back as `defaultValue`, so typing is never lost on an error.
export function Field({ label, error, hint, ...props }: Extra & ComponentProps<"input">) {
  const id = useId();
  return (
    <Frame id={id} label={label} error={error} hint={hint}>
      <input {...props} {...aria(id, error)} className={control} />
    </Frame>
  );
}

export function TextArea({ label, error, hint, ...props }: Extra & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <Frame id={id} label={label} error={error} hint={hint}>
      <textarea rows={4} {...props} {...aria(id, error)} className={control} />
    </Frame>
  );
}

export function Select({ label, error, hint, ...props }: Extra & ComponentProps<"select">) {
  const id = useId();
  return (
    <Frame id={id} label={label} error={error} hint={hint}>
      <select {...props} {...aria(id, error)} className={control} />
    </Frame>
  );
}
