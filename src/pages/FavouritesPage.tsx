import { useState, useEffect } from "react";
import SEOHead from "@/components/SEOHead";
import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Heart, Loader2, ShoppingBag, Trash2 } from "lucide-react";
import { getAdPath } from "@/lib/ad-links";

const FavouritesPage = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [favourites, setFavourites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`); return; }
    const fetchFavs = async () => {
      const { data } = await supabase.from("favourites").select("*, ads(*)").eq("user_id", user.id);
      setFavourites(data || []);
      setLoading(false);
    };
    fetchFavs();
  }, [user, authLoading]);

  if (authLoading || !user) return null;

  const removeFav = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await supabase.from("favourites").delete().eq("id", id);
    setFavourites(favourites.filter((f) => f.id !== id));
  };

  const goToAd = (ad: any) => {
    navigate(getAdPath({ id: ad.id, title: ad.title }));
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="My Favourites — Saved Ads" description="View your saved favourite ads on KenyaAdvert." canonical="https://www.kenyaadverts.com/favourites" />
      <Navbar />
      <div className="container-app py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="font-heading text-[28px] font-bold leading-tight tracking-tight text-foreground md:text-[38px] mb-6">My Favourites</h1>
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : favourites.length === 0 ? (
            <div className="text-center py-20 bg-card rounded-xl border border-border/60">
              <Heart className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm mb-4">You haven't saved any ads yet</p>
              <Button onClick={() => navigate("/")} className="h-9 text-sm"><ShoppingBag className="w-4 h-4 mr-1" /> Browse Ads</Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {favourites.map((fav) => fav.ads && (
                <div
                  key={fav.id}
                  onClick={() => goToAd(fav.ads)}
                  className="bg-card rounded-xl border border-border/60 overflow-hidden group cursor-pointer hover:shadow-md transition-shadow"
                >
                  <div className="overflow-hidden">
                    <img src={fav.ads.images?.[0] || "/placeholder.svg"} alt={fav.ads.title || "Ad preview"} className="w-full aspect-[4/3] object-cover transition-transform duration-500 group-hover:scale-105" />
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-sm text-foreground truncate">{fav.ads.title}</h3>
                    <p className="text-primary font-bold text-sm">KSh {Number(fav.ads.price).toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground truncate">{fav.ads.town ? `${fav.ads.town}, ` : ""}{fav.ads.county}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-2 text-xs text-destructive h-7"
                      onClick={(e) => removeFav(e, fav.id)}
                    >
                      <Trash2 className="w-3 h-3 mr-1" /> Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default FavouritesPage;
