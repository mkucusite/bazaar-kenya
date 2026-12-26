import { Link } from "react-router-dom";

interface Props {
  title: string;
  line: string;
  action?: { to: string; label: string };
}

/** Shown where a list has nothing in it yet. */
const EmptyState = ({ title, line, action }: Props) => (
  <div className="rounded-2xl border-2 border-dashed border-primary/25 bg-primary/5 px-6 py-14 text-center">
    <h2 className="font-heading text-xl font-bold text-foreground md:text-2xl">{title}</h2>
    <p className="mx-auto mt-2 max-w-md text-pretty text-[15px] leading-relaxed text-muted-foreground">{line}</p>
    {action && (
      <Link to={action.to} className="mt-5 inline-flex h-12 items-center rounded-xl bg-primary px-6 font-bold text-primary-foreground transition-colors hover:bg-primary/90">{action.label}</Link>
    )}
  </div>
);

export default EmptyState;
