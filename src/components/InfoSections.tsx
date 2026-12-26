import type { ReactNode } from "react";

/** Plain reading layout for the help and legal pages: heading on the left, text on the right. */
const InfoSections = ({ items }: { items: { title: string; body: ReactNode }[] }) => (
  <div className="container-app py-4 md:py-8">
    {items.map(({ title, body }) => (
      <section key={title} className="grid gap-2 border-b border-border/70 py-7 last:border-b-0 md:grid-cols-[320px_1fr] md:gap-12 md:py-9">
        <h2 className="text-balance font-heading text-xl font-bold leading-snug text-foreground md:text-2xl">{title}</h2>
        <div className="max-w-2xl space-y-4 text-base leading-relaxed text-foreground/85 [&_a]:font-semibold [&_a]:text-primary [&_a]:underline">{body}</div>
      </section>
    ))}
  </div>
);

export default InfoSections;
