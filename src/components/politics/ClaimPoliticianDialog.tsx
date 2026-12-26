import { Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  politician: { slug: string; name: string } | null;
}

/** Free, and checked by a person: nobody can buy someone else's page. */
const ClaimPoliticianDialog = ({ open, onOpenChange, politician }: Props) => {
  const subject = encodeURIComponent(`Profile: ${politician?.name}`);
  const body = encodeURIComponent(`I am ${politician?.name}, or I work for them.\n\nPage: https://www.kenyaadverts.com/politicians/${politician?.slug}\n\nWhat to correct or add:\n\nHow you can confirm it is me:\n`);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">Is this your page?</DialogTitle>
          <DialogDescription className="text-base leading-relaxed">Tell us what to correct or add. We confirm that it is really {politician?.name} or their team before we change anything. It is free.</DialogDescription>
        </DialogHeader>
        <a href={`mailto:support@kenyaadverts.com?subject=${subject}&body=${body}`} className="flex h-14 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-bold text-primary-foreground hover:bg-primary/90"><Mail className="h-5 w-5" aria-hidden="true" /> Email support@kenyaadverts.com</a>
        <p className="text-[15px] text-muted-foreground">Want your own poster, slogan and promises online today? <Link to="/politics/new" className="font-semibold text-primary hover:underline">Post a campaign page</Link></p>
      </DialogContent>
    </Dialog>
  );
};

export default ClaimPoliticianDialog;
