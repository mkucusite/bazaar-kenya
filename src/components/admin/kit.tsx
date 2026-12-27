import { useCallback, useState, type ReactNode } from "react";
import { Loader2, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Small shared pieces so every admin section looks and behaves the same. */

export const day = (v?: string | null) => (v ? new Date(v).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "");
export const when = (v?: string | null) => (v ? new Date(v).toLocaleString("en-KE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
export const ksh = (v: unknown) => `KSh ${Number(v || 0).toLocaleString("en-KE")}`;
/** Safe to place inside a PostgREST ilike filter. */
export const searchTerm = (v: string) => v.replace(/[,()%*\\"]/g, " ").replace(/\s+/g, " ").trim();

const TONES = {
  good: "bg-primary/10 text-primary",
  wait: "bg-amber-100 text-amber-900 dark:bg-amber-500/15 dark:text-amber-300",
  bad: "bg-destructive/10 text-destructive",
  plain: "bg-muted text-muted-foreground",
};
export type Tone = keyof typeof TONES;
export const Pill = ({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>
);

export const Panel = ({ title, note, action, children }: { title?: string; note?: string; action?: ReactNode; children: ReactNode }) => (
  <section className="rounded-2xl border border-border bg-card">
    {title && (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 md:px-5">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-bold text-foreground">{title}</h2>
          {note && <p className="mt-0.5 text-sm text-muted-foreground">{note}</p>}
        </div>
        {action}
      </header>
    )}
    {children}
  </section>
);

export const Empty = ({ children }: { children: ReactNode }) => <p className="px-5 py-12 text-center text-[15px] text-muted-foreground">{children}</p>;
export const Loading = () => <div className="flex justify-center py-14"><Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading" /></div>;

export const Tabs = <T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { id: T; label: string; count?: number }[] }) => (
  <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist">
    {items.map((t) => (
      <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
        className={`h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors ${value === t.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary"}`}>
        {t.label}{t.count ? ` (${t.count})` : ""}
      </button>
    ))}
  </div>
);

export const SearchBox = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
  <div className="relative w-full sm:max-w-sm">
    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} className="h-11 bg-card pl-9 text-[15px]" />
  </div>
);

/** One item with a photo, its facts and its buttons. */
export const Row = ({ image, title, facts, pills, children }: { image?: string | null; title: string; facts: (string | null | undefined | false)[]; pills?: ReactNode; children?: ReactNode }) => (
  <li className="flex flex-col gap-3 px-4 py-3.5 md:flex-row md:items-center md:px-5">
    <div className="flex min-w-0 flex-1 items-center gap-3">
      {image !== undefined && (
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
          {image && <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />}
        </div>
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="line-clamp-1 text-[15px] font-semibold text-foreground">{title}</p>{pills}
        </div>
        <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{facts.filter(Boolean).join(" · ")}</p>
      </div>
    </div>
    {children && <div className="flex flex-wrap gap-2 md:shrink-0 md:justify-end">{children}</div>}
  </li>
);
export const Rows = ({ children }: { children: ReactNode }) => <ul className="divide-y divide-border">{children}</ul>;

type Question = { title: string; text: string; button: string; run: () => unknown };
/** Asks before anything that cannot be undone. */
export const useConfirm = () => {
  const [q, setQ] = useState<Question | null>(null);
  const ask = useCallback((question: Question) => setQ(question), []);
  const dialog = (
    <AlertDialog open={!!q} onOpenChange={(open) => !open && setQ(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{q?.title}</AlertDialogTitle>
          <AlertDialogDescription>{q?.text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => q?.run()}>{q?.button}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { ask, dialog };
};
