import { formatTime } from "./Badges";
import type { NotificationEntry } from "@/lib/types";

/** Renders Slack mrkdwn well enough for a preview: *bold*, > quotes, <!here>, <mailto:x|label>. */
function Mrkdwn({ text }: { text: string }) {
  const quote = text.startsWith("> ");
  const body = quote ? text.slice(2) : text;
  const parts = body.split(/(\*[^*]+\*|<!here>|<mailto:[^|>]+\|[^>]+>)/g).filter(Boolean);
  const nodes = parts.map((p, i) => {
    if (p === "<!here>") return <span key={i} className="rounded-sm bg-amber-tint px-1 font-semibold text-amber-ink">@here</span>;
    if (p.startsWith("<mailto:")) {
      const label = p.slice(p.indexOf("|") + 1, -1);
      return <span key={i} className="text-brand">{label}</span>;
    }
    if (p.startsWith("*") && p.endsWith("*")) return <strong key={i}>{p.slice(1, -1)}</strong>;
    return p.split("\n").map((line, j) => (j ? [<br key={`${i}-${j}`} />, line] : line));
  });
  return quote ? <blockquote className="border-l-4 border-line-strong pl-3 text-ink-2">{nodes}</blockquote> : <p>{nodes}</p>;
}

type Block = { type: string; text?: { text: string }; fields?: Array<{ text: string }>; elements?: Array<{ text: string }> };

export function SlackPreview({ n }: { n: NotificationEntry }) {
  const blocks = n.payload.blocks as Block[];
  return (
    <div className="flex gap-3">
      <span aria-hidden className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand font-display text-lg font-bold text-white">L</span>
      <div className="min-w-0 flex-1 space-y-2 text-sm text-ink">
        <p className="text-xs"><span className="font-semibold text-ink">LeadFlow</span> <span className="text-ink-3">{formatTime(n.sentAt)}</span></p>
        {blocks.map((b, i) => {
          if (b.type === "section" && b.text) return <Mrkdwn key={i} text={b.text.text} />;
          if (b.type === "section" && b.fields)
            return (
              <dl key={i} className="grid grid-cols-2 gap-x-4 gap-y-2">
                {b.fields.map((f, j) => {
                  const [label, ...rest] = f.text.split("\n");
                  return (
                    <div key={j}>
                      <dt className="font-semibold">{label.replace(/\*/g, "")}</dt>
                      <dd className="text-ink-2">{rest.join(" ")}</dd>
                    </div>
                  );
                })}
              </dl>
            );
          if (b.type === "context" && b.elements) return <p key={i} className="text-xs text-ink-3">{b.elements.map((el, j) => <Mrkdwn key={j} text={el.text} />)}</p>;
          return null;
        })}
      </div>
    </div>
  );
}
