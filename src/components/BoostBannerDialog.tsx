import PayDialog, { type PayOption } from "@/components/PayDialog";

const options = (amounts: number[], page: string): PayOption[] => amounts.map((amount, i) => ({
  amount,
  text: i === 0 ? `Above everything not promoted on the ${page} page, for 30 days.` : i === amounts.length - 1 ? `At the top of the ${page} page, for 30 days.` : `Above anyone who paid less, for 30 days.`,
}));
const POLITICS = options([1000, 3000, 5000], "politics");
const BANNERS = options([500, 750, 1000], "banner adverts");

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  banner: { id: string; title: string; isPolitician?: boolean } | null;
}

const BoostBannerDialog = ({ open, onOpenChange, banner }: Props) => (
  <PayDialog open={open && !!banner} onOpenChange={onOpenChange} title={banner?.isPolitician ? "Promote this campaign" : "Promote this banner"} item={banner?.title}
    options={banner?.isPolitician ? POLITICS : BANNERS}
    purchase={{ package_type: banner?.isPolitician ? "campaign_boost" : "banner_boost", banner_id: banner?.id }} done="Promoted for 30 days" />
);

export default BoostBannerDialog;
