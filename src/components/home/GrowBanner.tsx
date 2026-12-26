import { Link } from "react-router-dom";
import { usePwaInstall } from "@/hooks/use-pwa-install";

const STEPS = [
  { title: "Post your ad", text: "Add photos and describe what you offer. It's free." },
  { title: "Choose a package", text: "Gold and Silver put your ad in front of more people. Optional." },
  { title: "Start selling", text: "Buyers reach you by call, WhatsApp or chat." },
];

/** How it works, packages and the app, in one closing panel. */
const GrowBanner = () => {
  const { ready, install } = usePwaInstall();
  return (
    <section className="container-app pb-10 md:pb-16">
      <div className="grid gap-9 rounded-2xl bg-gold-light p-6 text-foreground sm:p-10 lg:grid-cols-[1fr_1.4fr] lg:gap-14 lg:p-14">
        <div>
          <h2 className="text-balance font-heading text-3xl font-bold leading-[1.08] tracking-tight md:text-[40px]">Got something to sell?</h2>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/post-ad" className="inline-flex h-12 items-center rounded-xl bg-primary px-6 font-bold text-primary-foreground transition-opacity hover:opacity-90">Post an ad</Link>
            <Link to="/subscriptions" className="inline-flex h-12 items-center rounded-xl border border-foreground/25 px-6 font-bold transition-colors hover:border-foreground">View packages</Link>
            {ready && <button type="button" onClick={install} className="h-12 px-2 font-bold underline underline-offset-4">Install the app</button>}
          </div>
        </div>
        <ol className="grid gap-5 sm:grid-cols-3 sm:gap-6">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4 border-foreground/15 sm:block sm:border-l sm:pl-5">
              <span className="font-heading text-xl font-bold text-primary">{i + 1}</span>
              <span className="block sm:mt-2">
                <span className="block font-heading text-lg font-bold leading-snug">{step.title}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-muted-foreground">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default GrowBanner;
