
import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchUserCategories } from "../../features/user/userCategorySlice";
import "./LandingNavbar.css";

function LandingNavbar() {
  const dispatch = useDispatch();

  const {
    categories = [],
    loading,
    error
  } = useSelector((state) => state.userCategory || {});


  useEffect(() => {
    dispatch(fetchUserCategories());
  }, [dispatch]);

  return (
    <nav className="navbar">
              {/* BRAND LOGO */}
  
          <Link to="/" className="navbar-brand">
  
              <div className="navbar-brand-icon">
                  <img
                      src="/favicon-fragrance.png"
                      alt="FRAGRANCE Logo"
                  />
              </div>
  
              <div className="navbar-brand-text">
                  <h2>FRAGRANCE</h2>
                  <p>LUXURY PERFUMERY</p>
              </div>
  
          </Link>

      <div className="collections">
        <Link to="/">All Shop</Link>

        {loading && <span>Loading...</span>}

        {!loading && !error && categories.map((category) => (
          <Link
            key={category.id}
            to={`/category/${category.id}`}
          >
            {category.category_name}
          </Link>
        ))}

        {error && <span>{error}</span>}
      </div>

      <div className="auth-buttons">
        <Link to="/login" className="login-btn">
          Login
        </Link>

        <Link to="/signup" className="signup-btn">
          Sign Up
        </Link>
      </div>
    </nav>
  );
}

export default LandingNavbar;
