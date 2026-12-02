import type { ReactNode } from "react";

/** Small JSON pretty-printer with colour for keys, strings, numbers and literals. */
function render(value: unknown, indent: number, key: string): ReactNode {
  const pad = "  ".repeat(indent);
  if (value === null || value === undefined) return <span className="text-[var(--json-literal)]">null</span>;
  if (typeof value === "string") return <span className="text-[var(--json-string)]">{JSON.stringify(value)}</span>;
  if (typeof value === "number") return <span className="text-[var(--json-number)]">{value}</span>;
  if (typeof value === "boolean") return <span className="text-[var(--json-literal)]">{String(value)}</span>;
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return (
      <>
        {"[\n"}
        {value.map((v, i) => (
          <span key={`${key}.${i}`}>
            {pad}
            {"  "}
            {render(v, indent + 1, `${key}.${i}`)}
            {i < value.length - 1 ? ",\n" : "\n"}
          </span>
        ))}
        {pad}]
      </>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return "{}";
    return (
      <>
        {"{\n"}
        {entries.map(([k, v], i) => (
          <span key={`${key}.${k}`}>
            {pad}
            {"  "}
            <span className="text-[var(--json-key)]">{JSON.stringify(k)}</span>: {render(v, indent + 1, `${key}.${k}`)}
            {i < entries.length - 1 ? ",\n" : "\n"}
          </span>
        ))}
        {pad}
        {"}"}
      </>
    );
  }
  return String(value);
}

export function JsonView({ value, label }: { value: unknown; label: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-xs font-semibold text-ink-2">{label}</p>
      <pre
        tabIndex={0}
        aria-label={`${label} JSON`}
        className="max-h-80 overflow-auto rounded-md border border-line bg-surface-2 p-3 font-mono whitespace-pre-wrap break-words text-[12.5px] leading-relaxed text-ink"
      >
        {render(value, 0, "root")}
      </pre>
    </div>
  );
}
