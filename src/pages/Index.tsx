import { lazy, Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import SiteBanner from "@/components/SiteBanner";
import ExploreHub from "@/components/home/ExploreHub";
import HeroSection from "@/components/home/HeroSection";

// Everything below the first screen loads on demand.
const NearYou = lazy(() => import("@/components/home/NearYou"));
const HotDeals = lazy(() => import("@/components/home/HotDeals"));
const ServicesShowcase = lazy(() => import("@/components/home/ServicesShowcase"));
const PoliticiansSpotlight = lazy(() => import("@/components/home/PoliticiansSpotlight"));
const DigitalProductsRail = lazy(() => import("@/components/home/DigitalProductsRail"));
const BookSomething = lazy(() => import("@/components/home/BookSomething"));
const UpcomingEvents = lazy(() => import("@/components/home/UpcomingEvents"));
const CategoriesSection = lazy(() => import("@/components/home/CategoriesSection"));
const LatestAds = lazy(() => import("@/components/home/LatestAds"));
const LatestBanners = lazy(() => import("@/components/home/LatestBanners"));
const LatestBlogPosts = lazy(() => import("@/components/home/LatestBlogPosts"));
const RecentlyViewed = lazy(() => import("@/components/home/RecentlyViewed"));
const PopularLocations = lazy(() => import("@/components/home/PopularLocations"));
const GrowBanner = lazy(() => import("@/components/home/GrowBanner"));

const Index = () => {
  return (
    <div className="min-h-screen bg-background pb-16 md:pb-0">
      <SEOHead
        title="KenyaAdvert: Free Classifieds in Kenya | Buy & Sell"
        description="Post free ads in Kenya. Buy and sell cars, phones, property, jobs, electronics and services across all 47 counties on KenyaAdvert."
        canonical="https://www.kenyaadverts.com"
        ogImage="https://www.kenyaadverts.com/og-image.png"
        keywords="free classifieds in Kenya, classifieds Kenya, buy and sell Kenya, post free ads Kenya, online marketplace Kenya, room massage Nairobi, spa Kenya, hotel booking Kenya, car hire Kenya, safari packages Kenya, doctors directory Kenya, web developers Kenya, jobs in Kenya, plumber near me Kenya, salon Nairobi, restaurants Kenya, schools Kenya, gyms Nairobi, fundi Kenya, digital products Kenya, cars for sale Kenya, phones for sale Kenya, property for rent Kenya, Nairobi classifieds, Mombasa classifieds, Kisumu marketplace, verified sellers Kenya"
      />
      <Navbar />
      <main>
        <HeroSection />
        <ExploreHub />

        <Suspense fallback={<div className="h-screen" />}>
          <ServicesShowcase />
          <NearYou />
          <HotDeals />
          <SiteBanner position="homepage_top" className="container-app mb-9" />
          <BookSomething />
          <PoliticiansSpotlight />
          <DigitalProductsRail />
          <UpcomingEvents />
          <LatestAds />
          <CategoriesSection />
          <RecentlyViewed />
          <LatestBanners />
          <LatestBlogPosts />
          <GrowBanner />
          <PopularLocations />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
