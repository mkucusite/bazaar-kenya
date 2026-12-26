import { normaliseUrl, stripHtml, type DirectoryKind, type DirectoryProfile } from "@/lib/directory";

const BUSINESS_TYPES: Partial<Record<DirectoryKind, string>> = {
  doctor: "Physician", developer: "ProfessionalService", wellness: "HealthAndBeautyBusiness", hotel: "LodgingBusiness", vehicle: "AutoRental",
  tour: "TravelAgency", restaurant: "Restaurant", salon: "BeautySalon", school: "EducationalOrganization", fitness: "ExerciseGym",
  artisan: "HomeAndConstructionBusiness", "event-service": "LocalBusiness",
};

const EMPLOYMENT: Record<string, string> = {
  "full time": "FULL_TIME", "part time": "PART_TIME", contract: "CONTRACTOR", contractor: "CONTRACTOR", freelance: "CONTRACTOR",
  temporary: "TEMPORARY", casual: "TEMPORARY", internship: "INTERN", attachment: "INTERN", volunteer: "VOLUNTEER",
};

/** What Google reads about a service listing or a job. */
export const listingSchema = (p: DirectoryProfile, url: string) => {
  const address = { "@type": "PostalAddress", addressLocality: p.town || undefined, addressRegion: p.county || undefined, addressCountry: "KE" };
  const description = stripHtml(p.description) || p.headline || p.name;
  if (p.kind === "job") {
    const type = String(p.details?.job_type || "").toLowerCase().replace(/[-_]+/g, " ").trim();
    return {
      "@context": "https://schema.org", "@type": "JobPosting", title: p.name, description, url,
      datePosted: p.created_at, validThrough: p.details?.deadline || undefined, employmentType: EMPLOYMENT[type] || undefined,
      hiringOrganization: { "@type": "Organization", name: p.organisation || "Private employer", sameAs: p.website ? normaliseUrl(p.website) : undefined },
      jobLocation: { "@type": "Place", address },
      baseSalary: p.price ? { "@type": "MonetaryAmount", currency: "KES", value: { "@type": "QuantitativeValue", value: p.price, unitText: "MONTH" } } : undefined,
    };
  }
  return {
    "@context": "https://schema.org", "@type": BUSINESS_TYPES[p.kind] || "LocalBusiness", name: p.name, description, url, address,
    image: p.images?.length ? p.images : p.avatar_url || undefined,
    telephone: p.phone || undefined,
    sameAs: p.website ? [normaliseUrl(p.website)] : undefined,
    priceRange: p.price ? `From KSh ${Number(p.price).toLocaleString()}` : undefined,
  };
};
