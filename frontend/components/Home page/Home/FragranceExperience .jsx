
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchFragranceSections } from "../../../features/user/bannerSlice";
import "./FragranceExperience.css";


function FragranceExperience() {
  const dispatch = useDispatch();

  const { fragranceNotes, ourStory } = useSelector(
    (state) => state.banner
  );


  useEffect(() => {
    dispatch(fetchFragranceSections("fragrance-notes"));
    dispatch(fetchFragranceSections("our-story"));
  }, [dispatch]);

 

  return (
    <section className="fragrance-experience">

      {/* INGREDIENTS */}

      <div className="fe-notes-section">

        <div className="fe-notes-content">
          <h2>The Ingredients</h2>

          <h3>The essence behind every fragrance.</h3>

          <p>
            From the richness of Oud to the warmth of Amber,
            discover the rare and captivating ingredients
            that bring every fragrance to life.
          </p>
        </div>

        <div className="fe-notes-cards" id="fragrance-notes">

          {fragranceNotes?.map((note, index) => (
            <div className="fe-note-card" key={index}>

              {note.image_url && (
                <img
                  src={note.image_url}
                  alt={note.title}
                  loading="lazy"
                />
              )}

              <div className="fe-note-overlay"></div>

              <h4>{note.title}</h4>

            </div>
          ))}

        </div>

      </div>


      {/* OUR STORY */}

      <div className="fe-story-section">

        <div className="fe-story-image">

  {ourStory?.image_url && (
    ourStory.image_url.includes("/video/upload/") ||
    /\.(mp4|webm|mov)(\?.*)?$/i.test(ourStory.image_url)
  ) ? (
    <video
      src={ourStory.image_url}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
    />
  ) : ourStory?.image_url ? (
    <img
      src={ourStory.image_url}
      alt="Our Fragrance Story"
      loading="lazy"
    />
  ) : null}

</div>

        <div className="fe-story-content">

          <h2>Our Story</h2>

          <h3>A Journey of Elegance</h3>

          <p>
            At FRAGRANCE, we believe that a perfume is more
            than just a scent — it is an expression of identity,
            emotion and individuality.
          </p>

          <p>
            Inspired by the art of fine perfumery, we bring
            together carefully selected ingredients and
            captivating compositions to create fragrances
            that leave a lasting impression.
          </p>

          <p>
            Every detail reflects our passion for quality,
            sophistication and timeless elegance.
          </p>

        </div>

        <div className="fe-story-features">

          <div className="fe-feature">
            <span className="fe-feature-icon">♢</span>
            <p>Premium Quality</p>
          </div>

          <div className="fe-feature">
            <span className="fe-feature-icon">⌛</span>
            <p>Long-Lasting Elegance</p>
          </div>

          <div className="fe-feature">
            <span className="fe-feature-icon">♛</span>
            <p>Timeless Luxury</p>
          </div>

        </div>

      </div>

    </section>
  );
}

export default FragranceExperience;
