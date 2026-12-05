import { formatTime } from "./Badges";
import type { NotificationEntry } from "@/lib/types";

/** Renders Slack mrkdwn well enough for a preview: *bold*, > quotes, <!here>, <mailto:x|label>. */
function Mrkdwn({ text }: { text: string }) {
  const quote = text.startsWith("> ");
  const body = quote ? text.slice(2) : text;
  const parts = body.split(/(\*[^*]+\*|<!here>|<mailto:[^|>]+\|[^>]+>)/g).filter(Boolean);
  const nodes = parts.map((p, i) => {
    if (p === "<!here>") return <span key={i} className="rounded bg-yellow px-1 font-bold text-ink">@here</span>;
    if (p.startsWith("<mailto:")) {
      const label = p.slice(p.indexOf("|") + 1, -1);
      return <span key={i} className="text-yellow underline underline-offset-2">{label}</span>;
    }
    if (p.startsWith("*") && p.endsWith("*")) return <strong key={i}>{p.slice(1, -1)}</strong>;
    return p.split("\n").map((line, j) => (j ? [<br key={`${i}-${j}`} />, line] : line));
  });
  return quote ? <blockquote className="border-l-4 border-yellow pl-3 text-white/85">{nodes}</blockquote> : <p>{nodes}</p>;
}

type Block = { type: string; text?: { text: string }; fields?: Array<{ text: string }>; elements?: Array<{ text: string }> };

/** The Slack message as it would look in the channel: a black card with a coral hard shadow. */
export function SlackPreview({ n }: { n: NotificationEntry }) {
  const blocks = n.payload.blocks as Block[];
  return (
    <div className="on-dark min-w-0 rounded-2xl border-[2.5px] border-ink bg-ink p-4 text-white shadow-[5px_5px_0_var(--coral)] sm:p-5">
      <p className="nb-label text-yellow">{n.channel}</p>
      <div className="mt-3 flex gap-3">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-yellow font-bold text-ink">LF</span>
        <div className="min-w-0 flex-1 space-y-2 text-sm leading-normal">
          <p className="text-xs"><span className="font-bold">LeadFlow</span> <span className="font-mono text-white/70">{formatTime(n.sentAt)}</span></p>
          {blocks.map((b, i) => {
            if (b.type === "section" && b.text) return <Mrkdwn key={i} text={b.text.text} />;
            if (b.type === "section" && b.fields)
              return (
                <dl key={i} className="grid grid-cols-2 gap-x-4 gap-y-2">
                  {b.fields.map((f, j) => {
                    const [label, ...rest] = f.text.split("\n");
                    return (
                      <div key={j} className="min-w-0">
                        <dt className="font-bold">{label.replace(/\*/g, "")}</dt>
                        <dd className="break-words text-white/80">{rest.join(" ")}</dd>
                      </div>
                    );
                  })}
                </dl>
              );
            if (b.type === "context" && b.elements)
              return (
                <div key={i} className="text-xs break-all text-white/70">
                  {b.elements.map((el, j) => <Mrkdwn key={j} text={el.text} />)}
                </div>
              );
            return null;
          })}
        </div>
      </div>
    </div>
  );
}
