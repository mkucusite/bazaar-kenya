interface Props {
  label: string;
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}

/** One row of choices above a list. */
const FilterPills = ({ label, options, value, onChange }: Props) => (
  <div role="group" aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-hide md:mx-0 md:flex-wrap md:px-0">
    {options.map((o) => (
      <button
        key={o.key}
        type="button"
        aria-pressed={value === o.key}
        onClick={() => onChange(o.key)}
        className={`min-h-11 shrink-0 rounded-full border px-5 text-sm font-semibold transition-colors ${
          value === o.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary/50"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

export default FilterPills;
