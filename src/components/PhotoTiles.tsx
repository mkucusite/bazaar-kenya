import { Link } from "react-router-dom";

export interface PhotoTile {
  to: string;
  label: string;
  photo: string;
}

/** A grid of small photo links; one swipeable row on phones. */
const PhotoTiles = ({ tiles }: { tiles: PhotoTile[] }) => (
  <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-x-4 lg:gap-y-6 lg:overflow-visible lg:px-0">
    {tiles.map((t) => (
      <li key={t.to} className="w-[136px] shrink-0 lg:w-auto">
        <Link to={t.to} className="group block">
          <span className="block overflow-hidden rounded-xl bg-muted">
            <img src={t.photo} alt="" loading="lazy" width={320} height={240} className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-105" />
          </span>
          <span className="mt-2 block text-[15px] font-semibold leading-tight text-foreground group-hover:text-primary">{t.label}</span>
        </Link>
      </li>
    ))}
  </ul>
);

export default PhotoTiles;
