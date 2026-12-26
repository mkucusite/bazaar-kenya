import { useState } from "react";

type PoliticianPortraitProps = {
  name: string;
  photo?: string | null;
  className?: string;
  imageClassName?: string;
};

/** Photo, or the person's initials when there is no photo or it no longer loads. */
const PoliticianPortrait = ({ name, photo, className = "", imageClassName = "" }: PoliticianPortraitProps) => {
  const [failed, setFailed] = useState<string | null>(null);
  const initials = name.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase();

  if (photo && failed !== photo) {
    return <img src={photo} alt={name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(photo)} className={imageClassName || "h-full w-full object-cover"} />;
  }

  return (
    <div className={`flex h-full w-full items-center justify-center bg-primary/10 ${className}`} role="img" aria-label={name}>
      <span className="font-heading text-4xl font-bold text-primary/70 sm:text-5xl">{initials}</span>
    </div>
  );
};

export default PoliticianPortrait;
