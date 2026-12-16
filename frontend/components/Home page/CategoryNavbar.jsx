import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchUserCategories } from "../../features/user/userCategorySlice";
import './CategoryNavbar.css'
function CategoryNavbar() {
  const dispatch = useDispatch();

  const {
    categories = [],
    loading,
    error,
  } = useSelector((state) => state.userCategory || {});

  useEffect(() => {
    dispatch(fetchUserCategories());
  }, [dispatch]);

  return (
    <nav className="category-navbar">
      <div className="category-navbar-links">
        <Link to="/">All Shop</Link>

        {loading && <span>Loading...</span>}

        {!loading &&
          !error &&
          categories.map((category) => (
            <Link key={category.id} to={`/category/${category.id}`}>
              {category.category_name}
            </Link>
          ))}

        {error && <span>{error}</span>}
      </div>
    </nav>
  );
}

export default CategoryNavbar;