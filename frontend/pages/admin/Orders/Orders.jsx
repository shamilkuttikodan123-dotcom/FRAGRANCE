
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Loading from "../../../components/Home page/Loading";
import {
  fetchAdminOrders,
} from "../../../features/adminfeatures/adminOrderSlice";

import "./Orders.css";

// Order status options
const ORDER_STATUSES = [
    "Pending",
    "Processing",
    "Shipped",
    "Partially Fulfilled",
    "Delivered",
    "Partially Delivered",
    "Cancelled",
    "Partially Cancelled",
    "Returned",
    "Partially Returned",

];

// Payment status options
const PAYMENT_STATUSES = [
  "Pending",
  "Paid",
  "Failed",
  "Refunded",
];

// Currency formatter
const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

// Date formatter
const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Status CSS class formatter
const getStatusClass = (status = "") =>
  status.toLowerCase().replaceAll(" ", "-");


function Orders() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Redux state
  const {
    orders,
    stats,
    count,
    next,
    previous,
    ordersLoading,
    ordersError,
  } = useSelector((state) => state.adminOrder);


  // Filter states
  const [search, setSearch] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [sortBy, setSortBy] = useState("-created_at");

  // Pagination states
  const [page, setPage] = useState(1);
  const [pageSize] = useState(5);


  // Fetch orders whenever filters or page changes
  useEffect(() => {
    dispatch(
      fetchAdminOrders({
        page,
        page_size: pageSize,
        search: search.trim(),
        order_status: orderStatus,
        payment_status: paymentStatus,
        sort_by: sortBy,
      })
    );
  }, [
    dispatch,
    page,
    pageSize,
    search,
    orderStatus,
    paymentStatus,
    sortBy,
  ]);




  // Clear all filters
  const handleClearFilters = () => {
    setSearch("");
    setOrderStatus("");
    setPaymentStatus("");
    setSortBy("-created_at");
    setPage(1);
  };


  // Navigate to individual order details page
  const handleViewDetails = (orderId) => {
    navigate(`/admin/orders/${orderId}`);
  };


  // Pagination calculation
  const totalPages = Math.max(
    1,
    Math.ceil(count / pageSize)
  );


  return (
    <div className="admin-orders-page">

      {/* =================================
          PAGE HEADER
      ================================= */}
      <div className="orders-header">

        <div>
          <p className="orders-breadcrumb">
            Admin / Management
          </p>

          <h1>Order Management</h1>

          <p className="orders-subtitle">
            View, manage and track customer orders.
          </p>
        </div>

  

      </div>


      
      {/* =================================
          ORDER STATISTICS
      ================================= */}

      <div className="orders-summary">

          <div className="orders-summary-card">
              <span>Total OrderItems</span>
              <strong>{stats.total_orders || 0}</strong>
          </div>

          <div className="orders-summary-card">
              <span>Pending</span>
              <strong>{stats.pending || 0}</strong>
          </div>

          <div className="orders-summary-card">
              <span>Processing</span>
              <strong>{stats.processing || 0}</strong>
          </div>

          <div className="orders-summary-card">
              <span>Shipped</span>
              <strong>{stats.shipped || 0}</strong>
          </div>

          <div className="orders-summary-card">
              <span>Delivered</span>
              <strong>{stats.delivered || 0}</strong>
          </div>

          <div className="orders-summary-card">
              <span>Cancelled</span>
              <strong>{stats.cancelled || 0}</strong>
          </div>

          <div className="orders-summary-card">
              <span>Returned</span>
              <strong>{stats.returned || 0}</strong>
          </div>

      </div>


      {/* =================================
          FILTER SECTION
      ================================= */}
      <div className="orders-filter-card">

        <div className="orders-filter-heading">

          <div>
            <h3>Orders</h3>
            <p>Search and filter your orders</p>
          </div>

          <button
            className="orders-clear-btn"
            onClick={handleClearFilters}
          >
            Clear Filters
          </button>

        </div>


        <div className="orders-filter-grid">

          {/* Search */}
          <div className="orders-field orders-search-field">

            <label>Search Orders</label>

            <input
              type="text"
              placeholder="Search order ID, customer name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

          </div>


          {/* Order Status */}
          <div className="orders-field">

            <label>Order Status</label>

            <select
              value={orderStatus}
              onChange={(e) => {
                setOrderStatus(e.target.value);
                setPage(1);
              }}
            >

              <option value="">
                All Order Status
              </option>

              {ORDER_STATUSES.map((status) => (
                <option
                  key={status}
                  value={status}
                >
                  {status}
                </option>
              ))}

            </select>

          </div>


          {/* Payment Status */}
          <div className="orders-field">

            <label>Payment Status</label>

            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                setPage(1);
              }}
            >

              <option value="">
                All Payment Status
              </option>

              {PAYMENT_STATUSES.map((status) => (
                <option
                  key={status}
                  value={status}
                >
                  {status}
                </option>
              ))}

            </select>

          </div>


          {/* Sorting */}
          <div className="orders-field">

            <label>Sort By</label>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
            >

              <option value="-created_at">
                Newest First
              </option>

              <option value="created_at">
                Oldest First
              </option>

            </select>

          </div>

        </div>

      </div>


      {/* =================================
          ERROR MESSAGE
      ================================= */}
      {ordersError && (
        <div className="orders-error">
          {typeof ordersError === "string"
            ? ordersError
            : "Unable to load orders. Please try again."}
        </div>
      )}


      {/* =================================
          ORDERS TABLE
      ================================= */}
      <div className="orders-table-card">

        <div className="orders-table-wrapper">

          <table className="orders-table">

            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Total Amount</th>
                <th>Payment</th>
                <th>Order Status</th>
                <th>Action</th>
              </tr>
            </thead>


                        
            <tbody>

                {ordersLoading ? (

                    <tr>
                        <td colSpan="7" className="orders-table-message">
                            <Loading />
                        </td>
                    </tr>

                ) : orders.length === 0 ? (

                    <tr>
                        <td
                            colSpan="7"
                            className="orders-table-message"
                        >
                            No orders found.
                        </td>
                    </tr>

                ) : (

                    orders.map((order) => (

                        <tr key={order.order_number}>

                            {/* Order ID */}
                            <td>
                                <strong className="orders-id">
                                    {order.order_number}
                                </strong>
                            </td>

                            {/* Order Date */}
                            <td>
                                {formatDate(order.created_at)}
                            </td>

                            {/* Customer */}
                            <td>
                                <div className="orders-customer">
                                    <strong>
                                        {order.user?.full_name || "Customer"}
                                    </strong>

                                    <span>
                                        {order.user?.email || "-"}
                                    </span>
                                </div>
                            </td>

                            {/* Total Amount */}
                            <td className="orders-amount">
                                {formatCurrency(order.total_amount)}
                            </td>

                            {/* Payment */}
                            <td>
                                <span
                                    className={`orders-status-badge ${getStatusClass(
                                        order.payment_status
                                    )}`}
                                >
                                    {order.payment_status}
                                </span>

                                <small className="orders-payment-method">
                                    {order.payment_method}
                                </small>
                            </td>

                            {/* Order Status */}
                            <td>
                                <span
                                    className={`orders-status-badge ${getStatusClass(
                                        order.order_status
                                    )}`}
                                >
                                    {order.order_status}
                                </span>
                            </td>

                            {/* Action */}
                            <td>
                                <button
                                    className="orders-view-btn"
                                    onClick={() => handleViewDetails(order.order_number)}
                                >
                                    View Details
                                </button>
                            </td>

                        </tr>

                    ))

                )}

            </tbody>


          </table>

        </div>


        {/* =================================
            PAGINATION
        ================================= */}
        <div className="orders-pagination">



          <div className="orders-pagination-actions">

            <button
              disabled={!previous || ordersLoading}
              onClick={() =>
                setPage((current) =>
                  Math.max(1, current - 1)
                )
              }
            >
              Previous
            </button>


            <span>
              Page {page} of {totalPages}
            </span>


            <button
              disabled={!next || ordersLoading}
              onClick={() =>
                setPage((current) => current + 1)
              }
            >
              Next
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Orders;
