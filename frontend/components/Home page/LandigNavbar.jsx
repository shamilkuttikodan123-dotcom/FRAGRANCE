


import React, { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Search } from "lucide-react";
import CategoryNavbar from "./CategoryNavbar";
import "./LandingNavbar.css";

function LandingNavbar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(
    searchParams.get("q") || ""
  );

  // SYNC SEARCH INPUT WITH URL

  useEffect(() => {
    setSearch(searchParams.get("q") || "");
  }, [searchParams]);

  // HANDLE SEARCH

  const handleSearch = (event) => {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <>
      <nav className="navbar">
        {/* BRAND LOGO */}

        <Link to="/" className="navbar-brand">
          <div className="navbar-brand-icon">
            <img src="/favicon-fragrance.png" alt="FRAGRANCE Logo" />
          </div>

          <div className="navbar-brand-text">
            <h2>FRAGRANCE</h2>
            <p>LUXURY PERFUMERY</p>
          </div>
        </Link>

        {/* SEARCH BAR */}

        <form className="navbar-search-form" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search perfumes..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <button type="submit" title="Search Products">
            <Search />
          </button>
        </form>

        {/* AUTH BUTTONS */}

        <div className="auth-buttons">
          <Link to="/login" className="login-btn">
            Login
          </Link>

          <Link to="/signup" className="signup-btn">
            Sign Up
          </Link>
        </div>
      </nav>

      <CategoryNavbar />
    </>
  );
}

export default LandingNavbar;
