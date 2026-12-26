import { Loader2 } from "lucide-react";

const Loading = () => (
  <div className="flex justify-center py-20" role="status" aria-label="Loading">
    <Loader2 className="h-7 w-7 animate-spin text-primary" />
  </div>
);

export default Loading;
