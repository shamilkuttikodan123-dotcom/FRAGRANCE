import React from "react";
import { Route, Routes } from "react-router-dom";
import LandingPage from "../pages/user/LandingPage";
import CustomerLayout from "../components/Home page/CustomerLayout";
import Signup from "../pages/user/Authentication/Signup";
import Login from "../pages/user/Authentication/Login";
import Otp from "../pages/user/Authentication/Otp";
import ForgotPassword from "../pages/user/Authentication/ForgotPassword";

import Wishlist from "../pages/user/Wishlist/Wishlist";

import AddressBook from "../pages/user/Address/AddressBook";
import CoupensReferrals from "../pages/user/CoupenReferral/CoupensReferrals";
import MyWallet from "../pages/user/Wallet/Wallet";
import Signout from "../pages/user/Signout/Signout";

import MyProfile from "../pages/user/Profile/MyProfile";

import ChangeEmail from "../pages/user/Profile/ChangeEmail";
import VerifyCurrentEmail from "../pages/user/Profile/VerifyCurrentEmail";
import EnterNewEmail from "../pages/user/Profile/EnterNewEmail";
import VerifyNewEmail from "../pages/user/Profile/VerifyNewEmail";
import EmailChangeSuccess from "../pages/user/Profile/EmailChangeSuccess";

import ChangePassword from "../pages/user/Profile/ChangePassword";
import ForgotPasswordProfile from "../pages/user/Profile/ForgotPasswordProfile";
import VerifyForgotPasswordProfile from "../pages/user/Profile/VerifyForgotPasswordProfile";
import ProfileForgotPasswordReset from "../pages/user/Profile/ProfileForgotPasswordReset";

import VerifyResetPassword from "../pages/user/Authentication/VerifyResetPassword";
import ResetPassword from "../pages/user/Authentication/ResetPassword";
import Cart from "../pages/user/Cart/Cart";
import UserProtectedRoute from "../components/Home page/UserProtectedRoute";
import UserGuestRoute from "../components/Home page/UserGuestRoute";
import AuthLayout from "../components/Home page/AuthLayout";

//product diaplay
import CategoryProducts from "../pages/user/Category/CategoryProducts";
import ProductInfo from "../pages/user/Category/ProductInfo";
import SearchResults from "../pages/user/Category/SearchResults";

import Checkout from "../pages/user/checkout/Checkout";
import OrderSuccess from "../pages/user/checkout/OrderSuccess";
import RetryPayment from "../pages/user/checkout/RetryPayment";

import Orders from "../pages/user/Orders/Orders";
import OrderDetails from "../pages/user/Orders/OrderDetails";
import ReturnDetails from "../pages/user/Orders/ReturnDetails";
import Invoice from "../pages/user/Orders/Invoice";
function UserRoutes() {
  return (
    <>
      <Routes>
        {/* show navabr and footer */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/category/:categoryId" element={<CategoryProducts />} />
          <Route path="/search" element={<SearchResults />} />

          <Route
            path="/category/:categoryId/product/:productId"
            element={<ProductInfo />}
          />
          {/* protected-routes */}
          <Route element={<UserProtectedRoute />}>
            <Route path="/profile" element={<MyProfile />} />

            <Route path="/profile/change-email" element={<ChangeEmail />} />
            <Route
              path="/profile/change-email/verify-current"
              element={<VerifyCurrentEmail />}
            />
            <Route
              path="/profile/change-email/new"
              element={<EnterNewEmail />}
            />
            <Route
              path="/profile/change-email/verify-new"
              element={<VerifyNewEmail />}
            />
            <Route
              path="/profile/change-email/success"
              element={<EmailChangeSuccess />}
            />

            <Route
              path="/profile/change-password"
              element={<ChangePassword />}
            />
            <Route
              path="/profile/forgot-password"
              element={<ForgotPasswordProfile />}
            />
            <Route
              path="/profile/forgot-password/verify"
              element={<VerifyForgotPasswordProfile />}
            />
            <Route
              path="/profile/forgot-password/reset"
              element={<ProfileForgotPasswordReset />}
            />

            <Route path="/my-orders" element={<Orders />} />
            <Route path="/my-orders/:orderId" element={<OrderDetails />} />
            <Route path="/my-orders/:orderId/invoice" element={<Invoice />} />
            <Route
              path="/my-orders/returns/:returnId"
              element={<ReturnDetails />}
            />

            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/checkout/order-success" element={<OrderSuccess />} />
            <Route path="/checkout/retry-payment" element={<RetryPayment />} />

            <Route path="/wallet" element={<MyWallet />} />
            <Route path="/coupons-referral" element={<CoupensReferrals />} />
            <Route path="/address-book" element={<AddressBook />} />
            <Route path="/signout" element={<Signout />} />
          </Route>
        </Route>

        {/* navbar */}
        <Route element={<AuthLayout />}>
          {/* guest-route */}
          <Route element={<UserGuestRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-otp" element={<Otp />} />
            <Route path="/login/forgot-password" element={<ForgotPassword />} />
            <Route
              path="/login/verify-reset-password"
              element={<VerifyResetPassword />}
            />
            <Route path="/login/reset-password" element={<ResetPassword />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}

export default UserRoutes;
