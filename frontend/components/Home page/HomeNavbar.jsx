

import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Search, Heart, ShoppingBag, UserRound } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCart } from "../../features/user/cartSlice";
import { fetchWishlist } from "../../features/user/wishlistSlice";
import { fetchUserCategories } from "../../features/user/userCategorySlice";

import UserDropdown from "./UserDropdown";
import "./HomeNavbar.css";

function HomeNavbar() {

    const dispatch = useDispatch();

    // Authentication state
    const { isAuthenticated } = useSelector(
        (state) => state.auth
    );

    // Dynamic categories from Redux
    const {
        categories = [],
        loading,
        error
    } = useSelector(
        (state) => state.userCategory || {}
    );

        // Cart state
    const { cart } = useSelector(
        (state) => state.cartItem
    );

        // Wishlist state
    const { wishlist } = useSelector(
        (state) => state.wishlist
    );

    // Total cart quantity
    const cartCount = cart?.total_items || 0;

const wishlistCount = wishlist?.items?.length || 0;

    // Fetch data when navbar loads
    useEffect(() => {

        dispatch(fetchUserCategories());

        if (isAuthenticated) {
            dispatch(fetchCart());
            dispatch(fetchWishlist());
        }

    }, [dispatch, isAuthenticated]);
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


            {/* Dynamic Collection Links */}
            <div className="collections">

                <Link to="/">
                    All Shop
                </Link>

                {loading && (
                    <span>Loading...</span>
                )}

                {!loading && !error && categories.map((category) => (

                    <Link
                        key={category.id}
                        to={`/category/${category.id}`}
                    >
                        {category.category_name}
                    </Link>

                ))}

                {error && (
                    <span>{error}</span>
                )}

            </div>


            {/* Customer Icons */}
            <div className="customer-icons">

              


                {/* Wishlist */}
                <Link
                    to="/wishlist"
                    className="nav-icon wishlist-nav-icon"
                    title="Wishlist"
                >
                    <Heart />

                    {isAuthenticated && wishlistCount > 0 && (
                        <span className="wishlist-count-badge">
                            {wishlistCount > 99 ? "99+" : wishlistCount}
                        </span>
                    )}
                </Link>



               {/* Shopping Bag */}
                <Link
                    to="/cart"
                    className="nav-icon cart-nav-icon"
                    title="Bag"
                >
                    <ShoppingBag />

                    {cartCount > 0 && (
                        <span className="cart-count-badge">
                            {cartCount > 99 ? "99+" : cartCount}
                        </span>
                    )}
                </Link>

                {/* User Account */}
                {isAuthenticated ? (

                    <UserDropdown />

                ) : (

                    <Link
                        to="/login"
                        className="nav-icon"
                        title="Login"
                    >
                        <UserRound />
                    </Link>

                )}

            </div>

        </nav>
    );
}

export default HomeNavbar;
