import { Fragment } from "react";

/**
 * Renders the simple page format as real React elements (never raw HTML, so it is safe).
 * Supports: "## Heading", "### Sub-heading", "- list item", **bold**, [text](link), [[placeholder]].
 */
function inline(text: string, keyBase: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\]|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((p, i) => {
    const key = `${keyBase}-${i}`;
    if (!p) return null;
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={key}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("[[") && p.endsWith("]]")) return <mark key={key} className="bg-yellow-200 px-1">{p}</mark>;
    const m = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (m && /^(https?:\/\/|mailto:|\/)/.test(m[2])) {
      return <a key={key} href={m[2]} className="underline">{m[1]}</a>;
    }
    return <Fragment key={key}>{p}</Fragment>;
  });
}

export default function RichText({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = () => {
    if (!para.length) return;
    const k = nodes.length;
    nodes.push(<p key={k}>{inline(para.join(" "), `p${k}`)}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list.length) return;
    const k = nodes.length;
    nodes.push(
      <ul key={k} className="list-disc space-y-1 pl-5">
        {list.map((l, i) => <li key={i}>{inline(l, `l${k}-${i}`)}</li>)}
      </ul>,
    );
    list = [];
  };

  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) { flushPara(); flushList(); continue; }
    if (line.startsWith("### ")) {
      flushPara(); flushList();
      const k = nodes.length;
      nodes.push(<h3 key={k} className="pt-2 text-xl">{inline(line.slice(4), `h${k}`)}</h3>);
      continue;
    }
    if (line.startsWith("## ")) {
      flushPara(); flushList();
      const k = nodes.length;
      nodes.push(<h2 key={k} className="pt-4 text-2xl">{inline(line.slice(3), `h${k}`)}</h2>);
      continue;
    }
    if (line.startsWith("- ")) { flushPara(); list.push(line.slice(2)); continue; }
    flushList();
    para.push(line.trim());
  }
  flushPara();
  flushList();

  return <div className="space-y-4 text-[15px] leading-relaxed">{nodes}</div>;
}