import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchBanners } from "../../../features/user/bannerSlice";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import Loading from "../Loading";
import Particles from "./Particles";
import { useNavigate } from "react-router-dom";

import "swiper/css";
import "./HeroBanner.css";

function HeroBanner() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { banners, bannersLoading, bannerError } = useSelector(
    (state) => state.banner
  );
  useEffect(() => {
    dispatch(fetchBanners());
  }, [dispatch]);

  if (bannersLoading) {
    return <Loading />;
  }

  if (bannerError) {
    return <p>{error}</p>;
  }

  if (!banners || banners.length === 0) {
    return null;
  }

  return (
    <div className="hero-banner">
      <Swiper
        modules={[Autoplay]}
        slidesPerView={1}
        spaceBetween={0}
        loop={banners.length > 1}
        autoplay={{
          delay: 3000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        }}
        speed={800}
      >
        {banners.map((banner) => (
          <SwiperSlide key={banner.id}>
            <div className="hero-banner-slide">
              <div className="hero-banner-particles">
                <Particles />
              </div>

              <img src={banner.image_url} alt={banner.title} />
              <button
                type="button"
                className="hero-shop-now"
                onClick={() => {
                  document.getElementById("best-sellers")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
              >
                SHOP NOW
              </button>

              <button
                type="button"
                className="hero-explore-btn"
                onClick={() => {
                  document.getElementById("category-banner")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
              >
                EXPLORE COLLECTION
              </button>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}

export default HeroBanner;
