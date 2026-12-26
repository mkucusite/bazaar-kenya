import PayDialog, { type PayOption } from "@/components/PayDialog";

const OPTIONS: PayOption[] = [
  { amount: 3000, text: "On the politics page for 30 days, above campaigns that are not promoted." },
  { amount: 5000, text: "On the politics page for 30 days, above anyone who paid less." },
  { amount: 10000, text: "At the top of the politics page for 30 days." },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  politician: { slug: string; name: string; bio?: string; photo?: string | null; cover?: string | null; position?: string; region?: string; county?: string; party_name?: string; tagline?: string } | null;
  onBoosted?: (until: string) => void;
}

const BoostPoliticianDialog = ({ open, onOpenChange, politician: p, onBoosted }: Props) => (
  <PayDialog
    open={open && !!p} onOpenChange={onOpenChange} title="Promote this page" item={p?.name} options={OPTIONS} done="Promoted for 30 days"
    purchase={{
      package_type: "politician_promotion",
      campaign: p ? {
        business_name: p.name, description: p.bio || `${p.name}, political profile.`, target_url: `https://www.kenyaadverts.com/politicians/${p.slug}`,
        banner_image: p.photo || p.cover || "/og-image.png", county: p.county || p.region || null, running_position: p.position || null, party_name: p.party_name || null, slogan: p.tagline || null,
      } : undefined,
    }}
    onPaid={() => onBoosted?.(new Date(Date.now() + 30 * 86_400_000).toISOString())}
  />
);

export default BoostPoliticianDialog;
