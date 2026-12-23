import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";

import { fetchUserCategories } from "../../features/user/userCategorySlice";

import "./Footer.css";

import { MessageCircle, Mail, Phone, MapPin } from "lucide-react";

// INSTAGRAM ICON
function InstagramIcon({ size = 24, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

// FACEBOOK ICON
function FacebookIcon({ size = 24, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}
function Footer() {
  const dispatch = useDispatch();

  const { categories = [], loading } = useSelector(
    (state) => state.userCategory || {},
  );

  // FETCH CATEGORIES
  useEffect(() => {
    if (!categories.length && !loading) {
      dispatch(fetchUserCategories());
    }
  }, [dispatch, categories.length, loading]);

  return (
    <footer className="footer">
      <div className="footer-content">
        {/* CONTAINER 1 - BRAND */}
        <div className="footer-container footer-brand">
          <h2>FRAGRANCE</h2>

          <p>
            Discover your signature scent with FRAGRANCE. Explore captivating
            perfumes, elegant attars and refreshing body mists crafted to
            express your individuality.
          </p>

          <div className="footer-social-icons">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
            >
              <InstagramIcon />
            </a>

            <a
              href="https://wa.me/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
            >
              <MessageCircle />
            </a>

            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
            >
              <FacebookIcon />
            </a>
          </div>
        </div>


      {/* CONTAINER 2 - LINKS */}
      <div className="footer-container footer-links-container">

        {/* EXPLORE */}
        <div className="footer-link-column">
          <h3>Explore</h3>

          <Link
            to="/#best-sellers"
            onClick={(e) => {
              e.preventDefault();

              if (window.location.pathname !== "/") {
                window.location.href = "/#best-sellers";
                return;
              }

              document.getElementById("best-sellers")?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }}
          >
            Best Sellers
          </Link>

          <Link
            to="/#new-arrivals"
            onClick={(e) => {
              e.preventDefault();

              if (window.location.pathname !== "/") {
                window.location.href = "/#new-arrivals";
                return;
              }

              document.getElementById("new-arrivals")?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }}
          >
            New Arrivals
          </Link>
          <Link to="/wishlist">My Wishlist</Link>
          <Link to="/my-orders">My Orders</Link>
        </div>

        {/* OUR PROMISE */}
        <div className="footer-link-column">
          <h3>Our Promise</h3>

          <span>Premium Quality</span>
          <span>Authentic Products</span>
          <span>Long-Lasting Fragrance</span>
          <span>Secure Payments</span>
          <span>Customer Satisfaction</span>
        </div>

      </div>


        {/* CONTAINER 3 - CONTACT */}
        <div className="footer-container footer-contact">
          <h3>Contact Information</h3>

          <p>
            <MapPin />
            <span>Kerala, India</span>
          </p>

          <p>
            <Mail />
            <span>support@fragrance.com</span>
          </p>

          <p>
            <Phone />
            <span>+91 XXXXX XXXXX</span>
          </p>
        </div>
      </div>

      {/* COPYRIGHT */}
      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} FRAGRANCE. All rights reserved.</p>

        <p>Crafted for fragrance lovers.</p>
      </div>
    </footer>
  );
}

export default Footer;
