import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { parseInfo, type InfoSection, type Words } from "@/lib/info-text";

const show = (words: Words): ReactNode[] =>
  words.map((w, i) => !w.href ? w.text : w.href.startsWith("/") ? <Link key={i} to={w.href}>{w.text}</Link> : <a key={i} href={w.href}>{w.text}</a>);

/** Plain reading layout for the help and legal pages: heading on the left, text on the right. */
const InfoSections = ({ items }: { items: InfoSection[] }) => (
  <div className="container-app py-4 md:py-8">
    {items.map(({ title, text }) => (
      <section key={title} className="grid gap-2 border-b border-border/70 py-7 last:border-b-0 md:grid-cols-[320px_1fr] md:gap-12 md:py-9">
        <h2 className="text-balance font-heading text-xl font-bold leading-snug text-foreground md:text-2xl">{title}</h2>
        <div className="max-w-2xl space-y-4 text-base leading-relaxed text-foreground/85 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline">
          {parseInfo(text).map((b, i) => b.list
            ? <ul key={i} className="list-disc space-y-2 pl-5">{b.lines.map((l, j) => <li key={j}>{show(l)}</li>)}</ul>
            : <p key={i}>{show(b.lines[0])}</p>)}
        </div>
      </section>
    ))}
  </div>
);

export default InfoSections;
