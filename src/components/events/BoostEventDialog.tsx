import PayDialog, { type PayOption } from "@/components/PayDialog";

const OPTIONS: PayOption[] = [
  { amount: 500, text: "Above events that are not promoted, for 30 days." },
  { amount: 750, text: "Above events promoted at KSh 500, for 30 days." },
  { amount: 1000, text: "At the top of the events page, for 30 days." },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: { id: string; title: string } | null;
}

const BoostEventDialog = ({ open, onOpenChange, event }: Props) => (
  <PayDialog open={open && !!event} onOpenChange={onOpenChange} title="Promote this event" item={event?.title} options={OPTIONS}
    purchase={{ package_type: "event_boost", event_id: event?.id }} done="Your event is promoted for 30 days" />
);

export default BoostEventDialog;
