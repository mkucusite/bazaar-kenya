import PhotoTiles from "@/components/PhotoTiles";
import { DIRECTORY_NAV_LINKS } from "@/data/navigation";
import { DIRECTORY_PHOTOS } from "@/data/section-photos";

/** Links from one directory to all the others, so none is a dead end. */
const OtherServices = ({ except, title = "Other services" }: { except?: string; title?: string }) => (
  <section className="border-t border-border/70 bg-card">
    <div className="container-app py-9 md:py-12">
      <h2 className="mb-5 font-heading text-[22px] font-bold tracking-tight text-foreground md:text-[28px]">{title}</h2>
      <PhotoTiles tiles={DIRECTORY_NAV_LINKS.filter((l) => l.to !== except).map((l) => ({ to: l.to, label: l.label, photo: DIRECTORY_PHOTOS[l.to](400) }))} />
    </div>
  </section>
);

export default OtherServices;
