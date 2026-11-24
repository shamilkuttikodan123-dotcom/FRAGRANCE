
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
      <h2 className="logo">FRAGRANCE</h2>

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
