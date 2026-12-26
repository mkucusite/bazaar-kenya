import type { ReactNode } from "react";

export const TabPill = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`h-11 shrink-0 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition-colors ${
      active ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-primary/10"
    }`}
  >
    {children}
  </button>
);
