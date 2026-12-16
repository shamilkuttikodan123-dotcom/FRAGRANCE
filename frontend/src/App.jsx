import React from "react";
import UserRoutes from "../routes/UserRoutes";
import { Routes, Route } from "react-router-dom";
//admin
import Dashboard from "../pages/admin/Dashboard/Dashboard";
import AdminLogin from "../pages/admin/adminAuthetication/AdminLogin";
import ForgotPassword from "../pages/admin/adminAuthetication/ForgotPassword";
import ResetPassword from "../pages/admin/adminAuthetication/ResetPassword";
import VerifyResetPassword from "../pages/admin/adminAuthetication/VerifyResetPassword";
// products
import ProductList from "../pages/admin/Products/ProductList";
import ProductDetail from "../pages/admin/Products/ProductDetail";
import EditProduct from "../pages/admin/Products/EditProduct";
import AddProduct from "../pages/admin/Products/AddProduct";
//category
import Category from "../pages/admin/Category/Category";
import CategoryInfo from "../pages/admin/Category/CategoryInfo";
import AddCategory from "../pages/admin/Category/AddCategory";
import EditCategory from "../pages/admin/Category/EditCategory";

import Referrals from "../pages/admin/Referrals/Referrals";

import Orders from "../pages/admin/Orders/Orders";
import OrderDetail from "../pages/admin/Orders/OrderDetail";
import Customers from "../pages/admin/Customers/Customers";
import Coupons from "../pages/admin/Coupons/Coupons";
import Returns from "../pages/admin/Returns/Returns";
import ReturnsDetails from "../pages/admin/Returns/ReturnsDetails";

import Reviews from "../pages/admin/Reviews/Reviews";
import SalesReport from "../pages/admin/Sales-Report/SalesReport";
import Signout from "../pages/admin/adminAuthetication/Signout";

import AdminGuestRoute from "../components/AdminSection/AdminGuestRoute";
import AdminLayout from "../components/AdminSection/AdminLayout";
import AdminProtectedRoute from "../components/AdminSection/AdminProtectedRoute";

import './App.css'
function App() {
  return (
    <>
      <Routes>
        {/* User routes */}
        <Route path="/*" element={<UserRoutes />} />

        {/* Admin routes */}
        <Route element={<AdminGuestRoute />}>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="admin/forgot-password" element={<ForgotPassword />} />
          <Route
            path="/admin/verify-reset-password"
            element={<VerifyResetPassword />}
          />
          <Route path="/admin/reset-password" element={<ResetPassword />} />
        </Route>

        <Route element={<AdminProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/dashboard" element={<Dashboard />} />
            {/* product */}
            <Route path="/admin/products" element={<ProductList />} />
            <Route
              path="/admin/products/:productId/"
              element={<ProductDetail />}
            />
            <Route path="/admin/products/add" element={<AddProduct />} />
            <Route
              path="/admin/products/:productId/edit/"
              element={<EditProduct />}
            />

            {/* category */}
            <Route path="/admin/categories/" element={<Category />} />
            <Route path="/admin/categories/add/" element={<AddCategory />} />
            <Route path="/admin/categories/:id" element={<CategoryInfo />} />
            <Route
              path="/admin/categories/:id/edit/"
              element={<EditCategory />}
            />

            <Route path="/admin/referrals" element={<Referrals />} />

            <Route path="/admin/orders" element={<Orders />} />
            <Route path="/admin/orders/:order_id" element={<OrderDetail />} />

            <Route path="/admin/customers" element={<Customers />} />
            <Route path="/admin/coupens" element={<Coupons />} />

            <Route path="/admin/returns" element={<Returns />} />
            <Route path="/admin/returns/:Id" element={<ReturnsDetails />} />

            <Route path="/admin/reviews" element={<Reviews />} />
            <Route path="/admin/sales-report" element={<SalesReport />} />
            <Route path="/admin/signout" element={<Signout />} />
          </Route>
        </Route>

        <Route />
      </Routes>
    </>
  );
}

export default App;
