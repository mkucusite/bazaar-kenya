import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";

const CookieConsent = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie-consent");
    if (!consent) {
      const timer = setTimeout(() => setShow(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const answer = (choice: "accepted" | "dismissed") => {
    localStorage.setItem("cookie-consent", choice);
    setShow(false);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed inset-x-3 bottom-20 z-50 md:inset-x-0 md:bottom-3 md:mx-auto md:w-fit"
        >
          <div className="rounded-2xl border border-border bg-card p-4 shadow-xl md:py-2 md:pl-4 md:pr-2">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
              <div className="flex items-center gap-3">
                <Cookie className="w-6 h-6 text-primary flex-shrink-0" />
                <p className="text-sm text-muted-foreground leading-relaxed">
                  We use cookies. By continuing, you agree to our{" "}
                  <Link to="/privacy" className="text-primary underline font-medium">Privacy Policy</Link>.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button size="sm" className="h-11 text-sm" onClick={() => answer("accepted")}>Accept</Button>
                <Button size="sm" variant="outline" className="h-11 text-sm" onClick={() => answer("dismissed")}>Dismiss</Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CookieConsent;
