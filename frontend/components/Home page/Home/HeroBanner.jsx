

// import { useEffect } from "react";
// import { useDispatch, useSelector } from "react-redux";
// import { fetchBanners } from "../../../features/user/bannerSlice";
// import { Swiper, SwiperSlide } from "swiper/react";
// import { Autoplay, Pagination, Navigation } from "swiper/modules";
// import Loading from "../Loading";
// import Particles from "./Particles";

// import "swiper/css";
// import "swiper/css/navigation";
// import "swiper/css/pagination";

// import "./HeroBanner.css";

// function HeroBanner() {
//     const dispatch = useDispatch();

//     const { banners, loading, error } = useSelector(
//         (state) => state.banner
//     );

//     useEffect(() => {
//         dispatch(fetchBanners());
//     }, [dispatch]);

//     if (loading) {
//         return <Loading />;
//     }

//     if (error) {
//         return <p>{error}</p>;
//     }

//     if (!banners || banners.length === 0) {
//         return null;
//     }

//     return (
//         <div className="hero-banner">

//             <Swiper
//                 modules={[Autoplay, Pagination, Navigation]}
//                 slidesPerView={1}
//                 spaceBetween={0}
//                 loop={banners.length > 1}
//                 autoplay={{
//                     delay: 4000,
//                     disableOnInteraction: false,
//                     pauseOnMouseEnter: true,
//                 }}
//                 pagination={{
//                     clickable: true,
//                 }}
//                 navigation={true}
//                 speed={800}
//             >

//                 {banners.map((banner) => (
//                     <SwiperSlide key={banner.id}>

//                         <div className="hero-banner-slide">

//                             {/* Background Particles */}
//                             <div className="hero-banner-particles">
//                                 <Particles />
//                             </div>

//                             {/* Banner Image */}
//                             <img
//                                 src={banner.image_url}
//                                 alt={banner.title}
//                             />

//                         </div>

//                     </SwiperSlide>
//                 ))}

//             </Swiper>

//         </div>
//     );
// }

// export default HeroBanner;



import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchBanners } from "../../../features/user/bannerSlice";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import Loading from "../Loading";
import Particles from "./Particles";

import "swiper/css";
import "./HeroBanner.css";

function HeroBanner() {
    const dispatch = useDispatch();

    const { banners, loading, error } = useSelector(
        (state) => state.banner
    );

    useEffect(() => {
        dispatch(fetchBanners());
    }, [dispatch]);

    if (loading) {
        return <Loading />;
    }

    if (error) {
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

                            <img
                                src={banner.image_url}
                                alt={banner.title}
                            />

                        </div>
                    </SwiperSlide>
                ))}
            </Swiper>

        </div>
    );
}

export default HeroBanner;
