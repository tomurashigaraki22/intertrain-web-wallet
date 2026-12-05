import type { ReactNode } from "react";

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="type-label text-fg-secondary">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="type-body-sm text-error-text">
          {error}
        </span>
      ) : (
        hint && <span className="type-caption text-fg-muted">{hint}</span>
      )}
    </div>
  );
}
