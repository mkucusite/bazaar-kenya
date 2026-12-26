import { Mail, Globe, MessageCircle } from "lucide-react";
import { useSiteConfig } from "@/hooks/use-site-config";

interface Props {
  politicianName: string;
  politicianWebsite?: string | null;
}

const normalizePhone = (raw: string): string => {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return "254" + digits.slice(1);
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("7") || digits.startsWith("1")) return "254" + digits;
  return digits;
};

const PoliticianContactCard = ({ politicianName, politicianWebsite }: Props) => {
  const { data: config } = useSiteConfig();
  const email = config?.politician_contact_email || "hydrocephcare@gmail.com";
  const whatsappRaw = config?.politician_contact_whatsapp || "0115475543";
  const showWhatsapp = config?.politician_show_whatsapp !== "false";
  const showWebsiteOffer = config?.politician_show_website_offer !== "false";
  const whatsapp = normalizePhone(whatsappRaw);

  if (!showWebsiteOffer && !politicianWebsite) return null;

  const emailSubject = encodeURIComponent(`Website request for ${politicianName}`);
  const emailBody = encodeURIComponent(
    `Hi,\n\nI'd like to build a personal campaign website for ${politicianName}. Please share pricing and next steps.\n\nThanks.`
  );
  const waMessage = encodeURIComponent(
    `Hello, I'd like a personal campaign website built for ${politicianName}. Please share details.`
  );

  const link = "inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-primary hover:underline";

  return (
    <div className="border-t border-border p-5 md:p-6">
      {politicianWebsite && (
        <a href={politicianWebsite} target="_blank" rel="noopener noreferrer" className={link}>
          <Globe className="h-4 w-4" /> {politicianWebsite.replace(/^https?:\/\//, "")}
        </a>
      )}
      {showWebsiteOffer && (
        <p className="flex flex-wrap items-center gap-x-4 text-[15px] text-muted-foreground">
          <span>Need a campaign website? KenyaAdvert builds them.</span>
          <a href={`mailto:${email}?subject=${emailSubject}&body=${emailBody}`} className={link}>
            <Mail className="h-4 w-4" /> Email us
          </a>
          {showWhatsapp && (
            <a href={`https://wa.me/${whatsapp}?text=${waMessage}`} target="_blank" rel="noopener noreferrer" className={link}>
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          )}
        </p>
      )}
    </div>
  );
};

export default PoliticianContactCard;
