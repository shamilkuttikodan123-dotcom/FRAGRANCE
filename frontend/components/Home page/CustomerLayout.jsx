
import { Outlet,Navigate,useLocation } from "react-router-dom";
import LandingNavbar from "./LandigNavbar";
import HomeNavbar from "./HomeNavbar";
import { useSelector } from "react-redux";
import Footer from "./Footer";
import React from "react";
import './CustomerLayout.css'

function CustomerLayout() {
       const location = useLocation();

    const { isAuthenticated: isUserAuthenticated } = useSelector((state) => state.auth);

    const { isAuthenticated: isAdminAuthenticated, admin } = useSelector((state) => state.adminAuth);

    // Admin cannot access customer website
    if (isAdminAuthenticated && admin?.role === "admin") {
        return <Navigate to="/admin/dashboard" replace />;
    }

        // Pages where Footer should be hidden
    const hideFooterRoutes = [
        "/profile/change-email",
        "/profile/change-email/verify-current",
        "/profile/change-email/new",
        "/profile/change-email/verify-new",
        "/profile/change-email/success",

        "/profile/change-password",
        "/profile/forgot-password",
        "/profile/forgot-password/verify",
        "/profile/forgot-password/reset",
        "/checkout/order-success",
    ];

    const hideFooter = hideFooterRoutes.includes(location.pathname);

    return (
        <>
            {isUserAuthenticated ? (
                <HomeNavbar />
            ) : (
                <LandingNavbar />
            )}

            <Outlet />

    {!hideFooter && <Footer />}  
          </>
    );
}

export default CustomerLayout;