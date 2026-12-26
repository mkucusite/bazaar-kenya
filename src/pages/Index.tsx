import { lazy, Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import SiteBanner from "@/components/SiteBanner";
import HeroSection from "@/components/home/HeroSection";
import Marketplace from "@/components/home/Marketplace";

// Everything below the first screen loads on demand.
const ServicesShowcase = lazy(() => import("@/components/home/ServicesShowcase"));
const BookSomething = lazy(() => import("@/components/home/BookSomething"));
const PoliticiansSpotlight = lazy(() => import("@/components/home/PoliticiansSpotlight"));
const MoreToDo = lazy(() => import("@/components/home/MoreToDo"));
const DigitalProductsRail = lazy(() => import("@/components/home/DigitalProductsRail"));
const UpcomingEvents = lazy(() => import("@/components/home/UpcomingEvents"));
const LatestBanners = lazy(() => import("@/components/home/LatestBanners"));
const LatestBlogPosts = lazy(() => import("@/components/home/LatestBlogPosts"));
const GrowBanner = lazy(() => import("@/components/home/GrowBanner"));
const PopularLocations = lazy(() => import("@/components/home/PopularLocations"));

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
        <Marketplace />

        {/* Book, Digital and Events show themselves only once there is something real in them. */}
        <Suspense fallback={<div className="h-screen" />}>
          <SiteBanner position="homepage_top" className="container-app mb-9" />
          <ServicesShowcase />
          <BookSomething />
          <PoliticiansSpotlight />
          <MoreToDo />
          <DigitalProductsRail />
          <UpcomingEvents />
          <LatestBanners />
          <GrowBanner />
          <LatestBlogPosts />
          <PopularLocations />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
