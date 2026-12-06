








// import React, { useEffect, useMemo, useState } from "react";
// import { useDispatch, useSelector } from "react-redux";
// import { useNavigate } from "react-router-dom";

// import { fetchUserCategories } from "../../../features/user/userCategorySlice";

// import Particles from "./Particles";

// import "./CategoryBanner.css";

// function CategoryBanner() {
//     const dispatch = useDispatch();
//     const navigate = useNavigate();

//     const { categories, loading, error } = useSelector(
//         (state) => state.userCategory
//     );




//     useEffect(() => {
//         dispatch(fetchUserCategories());
//     }, [dispatch]);

//     const carouselItems = useMemo(() => {
//         return categories
//             .filter((category) => category.image_url)
//             .map((category) => ({
//                 id: category.id,
//                 src: category.image_url,
//                 alt: category.category_name,
//                 title: category.category_name,
//                 subtitle: "Explore Collection"
//             }));
//     }, [categories]);

//     const handleCategoryClick = (item) => {
//         if (!item?.id) return;

//         navigate(`/category/${item.id}`);
//     };

//     if (loading) {
//         return (
//             <div className="category-loading">
//                 Loading categories...
//             </div>
//         );
//     }

//     if (error) {
//         return (
//             <div className="category-error">
//                 {error}
//             </div>
//         );
//     }

//     if (carouselItems.length === 0) {
//         return null;
//     }

//     return (
//         <section className="category-banner">

//             {/* PARTICLES BACKGROUND */}
//             <div className="category-banner__particles">
//                 <Particles
//                     particleColors={[
//                         "#D4AF37",
//                         "#ffffff",
//                         "#c8a96e"
//                     ]}
//                     particleCount={200}
//                     particleSpread={10}
//                     speed={0.1}
//                     particleBaseSize={100}
//                     glow={0.5}
//                     twinkle={0.3}
//                     moveParticlesOnHover={true}
//                     hoverEffect="parallax"
//                     sizeRandomness={1}
//                     shape="circle"
//                     depthOfField={0}
//                     connections={false}
//                     connectionDistance={110}
//                     particleHoverFactor={1}
//                     hoverRadius={140}
//                     drift="none"
//                     driftSpeed={1}
//                     alphaParticles={false}
//                     disableRotation={false}
//                     cameraDistance={20}
//                     variation={0}
//                     opacity={0.8}
//                     clickBurst={true}
//                     intro={true}
//                     lightMode={false}
//                 />
//             </div>

//             {/* CATEGORY HEADER */}
//             <div className="category-banner__header">
//                 <span className="category-banner__eyebrow">
//                     THE OLFACTIVE SPECTRUM
//                 </span>

//                 <h2 className="category-banner__title">
//                     Curated Collections
//                 </h2>
//             </div>

//         </section>
//     );
// }

// export default CategoryBanner;









import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { fetchUserCategories } from "../../../features/user/userCategorySlice";
import Particles from "./Particles";
import CircularGallery from "./CircularGallery";

import "./CategoryBanner.css";

function CategoryBanner() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { categories, loading, error } = useSelector(
    (state) => state.userCategory
  );

  useEffect(() => {
    dispatch(fetchUserCategories());
  }, [dispatch]);

  const carouselItems = useMemo(() => {
    return categories
      .filter((category) => category.image_url)
      .map((category) => ({
        id: category.id,
        image: category.image_url,
        text: category.category_name,
        description: `Explore our ${category.category_name} collection`,
      }));
  }, [categories]);

  const handleCategoryClick = (item, index) => {
    if (!item?.id) return;

    navigate(`/category/${item.id}`);
  };

  if (loading) {
    return <div className="category-loading">Loading categories...</div>;
  }

  if (error) {
    return <div className="category-error">{error}</div>;
  }

  if (!carouselItems.length) return null;

  return (
    <section className="category-banner">
      <div className="category-banner__particles">
        <Particles
          particleColors={["#D4AF37", "#ffffff", "#c8a96e"]}
          particleCount={200}
          particleSpread={10}
          speed={0.1}
          particleBaseSize={100}
          glow={0.5}
          twinkle={0.3}
          moveParticlesOnHover={true}
          hoverEffect="parallax"
          sizeRandomness={1}
          shape="circle"
          depthOfField={0}
          connections={false}
          connectionDistance={110}
          particleHoverFactor={1}
          hoverRadius={140}
          drift="none"
          driftSpeed={1}
          alphaParticles={false}
          disableRotation={false}
          cameraDistance={20}
          variation={0}
          opacity={0.8}
          clickBurst={true}
          intro={true}
          lightMode={false}
        />
      </div>

      <div className="category-banner__header">
        <span className="category-banner__eyebrow">
          THE OLFACTIVE SPECTRUM
        </span>

        <h2 className="category-banner__title">
          Curated Collections
        </h2>
      </div>

      <div className="category-banner__gallery">
        <CircularGallery
          items={carouselItems}
          bend={3}
          textColor="#ffffff"
          borderRadius={0.05}
          scrollEase={0.05}
          onItemClick={handleCategoryClick}
          itemSize={1.3}
          itemAspect={0.78}
          gap={0.26}
          wave={1}
          fadeEdges={0.12}
          shadow={0.25}
          scrollSpeed={2}
          autoScroll={0}
          snap
          grayscale={false}
          showTitles
          openOnClick={false}
          intro
        />
      </div>
    </section>
  );
}

export default CategoryBanner;