import React from "react";
import HeroBanner from "../../components/Home page/Home/HeroBanner";
import CategoryBanner from "../../components/Home page/Home/CategoryBanner";
import NewProducts from "../../components/Home page/Home/NewProducts";
import BestSellers from "../../components/Home page/Home/BestSellers";
import FragranceExperience from "../../components/Home page/Home/FragranceExperience ";
function LandingPage() {
  return (
    <div>
      <HeroBanner />
      <section id="category-banner">
        <CategoryBanner />
      </section>
      <section id="best-sellers">
        <BestSellers />
      </section>
      <section id="new-arrivals">
        <NewProducts />
      </section>
       <FragranceExperience/>
    </div>
  );
}

export default LandingPage;
