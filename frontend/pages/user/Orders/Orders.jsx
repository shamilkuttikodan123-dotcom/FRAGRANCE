
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchUserOrders,
    clearOrderError,
} from "../../../features/user/orderSlice";
import { useToast } from "../../../components/Home page/common/ToastContext";
import "./Orders.css";
import { Package } from "lucide-react";

// =========================================
// 1. ORDER STATUS OPTIONS
// =========================================

const statusOptions = [
    "All",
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
// =========================================
// 2. FORMAT CURRENCY
// =========================================

const formatPrice = (amount) => {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(amount || 0));

};


// =========================================
// 3. FORMAT DATE
// =========================================

const formatDate = (date) => {

    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

};


// =========================================
// 4. FORMAT ORDER STATUS
// =========================================

const getStatusClass = (status) => {

    const normalizedStatus = status
        ?.toLowerCase()
        .replace(/\s+/g, "-");

    return `order-status order-status-${normalizedStatus}`;

};


// =========================================
// 5. GET ERROR MESSAGE
// =========================================

const getErrorMessage = (error) => {

    if (!error) {
        return "Something went wrong. Please try again.";
    }

    if (typeof error === "string") {
        return error;
    }

    if (error.detail) {
        return error.detail;
    }

    if (error.message) {
        return error.message;
    }

    const firstError = Object.values(error)[0];

    if (Array.isArray(firstError)) {
        return firstError[0];
    }

    return "Unable to retrieve orders. Please try again.";

};


// =========================================
// 6. ORDERS COMPONENT
// =========================================

const Orders = () => {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { showToast } = useToast();


    // -------------------------------------
    // REDUX STATE
    // -------------------------------------

    const {
        orders,
        pagination,
        loading,
        error,
    } = useSelector((state) => state.orders);


    // -------------------------------------
    // LOCAL STATE
    // -------------------------------------

    const [search, setSearch] = useState("");

    const [activeStatus, setActiveStatus] = useState("All");

    const [page, setPage] = useState(1);


    // -------------------------------------
    // FETCH ORDERS
    // -------------------------------------

    useEffect(() => {

        const timer = setTimeout(() => {

            const params = {
                page,
                page_size: 5,
            };

            if (search.trim()) {
                params.search = search.trim();
            }

            if (activeStatus !== "All") {
                params.order_status = activeStatus;
            }

            dispatch(fetchUserOrders(params))
                .unwrap()
                .catch((error) => {

                    showToast(
                        getErrorMessage(error),
                        "error"
                    );

                });

        }, 400);

        return () => clearTimeout(timer);

    }, [
        dispatch,
        page,
        search,
        activeStatus,
        showToast,
    ]);


    // -------------------------------------
    // CLEAR REDUX ERROR ON UNMOUNT
    // -------------------------------------

    useEffect(() => {

        return () => {
            dispatch(clearOrderError());
        };

    }, [dispatch]);


    // -------------------------------------
    // SEARCH HANDLER
    // -------------------------------------

    const handleSearch = (e) => {

        setSearch(e.target.value);

        setPage(1);

    };


    // -------------------------------------
    // CLEAR SEARCH
    // -------------------------------------

    const handleClearSearch = () => {

        setSearch("");

        setPage(1);

    };


    // -------------------------------------
    // STATUS FILTER HANDLER
    // -------------------------------------

    const handleStatusFilter = (status) => {

        setActiveStatus(status);

        setPage(1);

    };


    // -------------------------------------
    // PAGINATION
    // -------------------------------------

    const totalOrders = pagination?.count || 0;

    const pageSize = 5;

    const totalPages = Math.ceil(totalOrders / pageSize);


    const handlePreviousPage = () => {

        if (page > 1) {
            setPage((prev) => prev - 1);
        }

    };


    const handleNextPage = () => {

        if (page < totalPages) {
            setPage((prev) => prev + 1);
        }

    };


    // -------------------------------------
    // VIEW ORDER DETAILS
    // -------------------------------------

    const handleViewDetails = (orderId) => {

        navigate(`/my-orders/${orderId}`);

    };



    // -------------------------------------
    // ORDER RANGE
    // -------------------------------------

    const startOrder = totalOrders === 0
        ? 0
        : (page - 1) * pageSize + 1;

    const endOrder = Math.min(
        page * pageSize,
        totalOrders
    );


    // =====================================
    // RENDER
    // =====================================

    return (

        <div className="orders-page">


            {/* =========================================
                MY ORDERS BREADCRUMB
            ========================================= */}

            <div className="orders-breadcrumb">

                <span onClick={() => navigate("/")}>
                    Home
                </span>

                <span className="breadcrumb-separator">/</span>

                <span className="breadcrumb-active">
                    My Orders
                </span>

            </div>

            {/* =================================
                PAGE HEADER
            ================================= */}



            <div className="orders-header">

                <div className="orders-header-content">

                   

                    <h1>My Orders</h1>

                    <p>
                        Track and manage all your purchases
                        in one place.
                    </p>

                </div>


        
            </div>


           


            {/* =================================
                SEARCH AND FILTER SECTION
            ================================= */}

            <div className="orders-toolbar">

                {/* SEARCH */}

                <div className="orders-search">

                    <span className="orders-search-icon">
                        ⌕
                    </span>

                    <input
                        type="text"
                        placeholder="Search order number or product..."
                        value={search}
                        onChange={handleSearch}
                    />

                    {search && (

                        <button
                            type="button"
                            className="orders-search-clear"
                            onClick={handleClearSearch}
                            aria-label="Clear search"
                        >
                            ×
                        </button>

                    )}

                </div>


                {/* STATUS FILTER */}

                <div className="orders-filter">

                    <span>Filter:</span>

                    <select
                        value={activeStatus}
                        onChange={(e) =>
                            handleStatusFilter(e.target.value)
                        }
                    >

                        {statusOptions.map((status) => (

                            <option
                                key={status}
                                value={status}
                            >
                                {status === "All"
                                    ? "All Orders"
                                    : status}
                            </option>

                        ))}

                    </select>

                </div>

            </div>


            {/* =================================
                ORDER LIST SECTION
            ================================= */}

            <div className="orders-list-section">

                <div className="orders-list-header">

                    <h2>Order History</h2>

                    <span>
                        {totalOrders} orders found
                    </span>

                </div>


                {/* LOADING */}

                {loading && (

                    <div className="orders-loading">

                        <div className="orders-spinner"></div>

                        <p>Loading your orders...</p>

                    </div>

                )}


                {/* EMPTY STATE */}

                {!loading && orders.length === 0 && (

                    <div className="orders-empty">

                        <div className="orders-empty-icon">
                            <Package size={20} />
                        </div>

                        <h3>
                            {search || activeStatus !== "All"
                                ? "No Matching Orders"
                                : "No Orders Yet"}
                        </h3>

                        <p>
                            {search || activeStatus !== "All"
                                ? "We couldn't find any orders matching your search or filter."
                                : "You haven't placed any orders yet. Start exploring our collection and discover your signature scent."}
                        </p>

                        {(search || activeStatus !== "All") && (

                            <button
                                className="orders-clear-filter-btn"
                                onClick={() => {

                                    setSearch("");
                                    setActiveStatus("All");
                                    setPage(1);

                                }}
                            >
                                Clear Filters
                            </button>

                        )}

                        {!search && activeStatus === "All" && (

                            <button
                                className="orders-shop-btn"
                                onClick={() => navigate("/")}
                            >
                                Explore Products
                            </button>

                        )}

                    </div>

                )}


                {/* ORDER CARDS */}

                {!loading && orders.length > 0 && (

                    <div className="orders-list">

                        {orders.map((order) => (

                            <div
                                className="order-card"
                                key={order.order_number}
                            >

                                {/* ORDER CARD HEADER */}

                                <div className="order-card-header">

                                    <div className="order-card-info">

                                        <span className="order-label">
                                            ORDER NUMBER
                                        </span>

                                        <strong>
                                            #{order.order_number}
                                        </strong>

                                    </div>


                                    <div className="order-card-info">

                                        <span className="order-label">
                                            ORDER DATE
                                        </span>

                                        <strong>
                                            {formatDate(order.created_at)}
                                        </strong>

                                    </div>


                                    <div className="order-card-info">

                                        <span className="order-label">
                                            PAYMENT METHOD
                                        </span>

                                        <strong>
                                            {order.payment_method}
                                        </strong>

                                    </div>


                                    <div className="order-card-status">

                                        <span className="order-label">
                                            STATUS
                                        </span>

                                        <span className={getStatusClass(order.order_status)}>
                                            {order.order_status}
                                        </span>

                                    </div>

                                </div>


                                {/* ORDER CARD BODY */}

                                <div className="order-card-body">

                                    <div className="order-products-info">

                                        <span className="order-products-count">
                                            {order.items_count}{" "}
                                            {order.items_count === 1
                                                ? "Product"
                                                : "Products"}
                                        </span>

                                        <div className="order-products-list">

                                            {order.items?.slice(0, 2).map((item) => (

                                                <div
                                                    className="order-product-name"
                                                    key={item.id}
                                                >

                                                    <span>
                                                        {item.product_name}
                                                    </span>

                                                    {item.product_size_value && (

                                                        <small>
                                                            {item.product_size_value} ml
                                                        </small>

                                                    )}

                                                    <span className="order-product-quantity">
                                                        × {item.quantity}
                                                    </span>

                                                </div>

                                            ))}


                                            {order.items_count > 2 && (

                                                <span className="order-more-products">
                                                    +{order.items_count - 2} more products
                                                </span>

                                            )}

                                        </div>

                                    </div>


                                    {/* PRICE */}

                                    <div className="order-total">

                                        <span className="order-label">
                                            TOTAL AMOUNT
                                        </span>

                                        <strong>
                                            {formatPrice(order.total_amount)}
                                        </strong>

                                        <span className={`payment-status payment-status-${order.payment_status?.toLowerCase()}`}>
                                            {order.payment_status}
                                        </span>

                                    </div>

                                </div>


                                {/* ORDER CARD FOOTER */}

                                <div className="order-card-footer">

                                    <span className="order-items-count">
                                        {order.items_count} items in this order
                                    </span>


                                    <button
                                        className="order-details-btn"
                                        onClick={() => handleViewDetails(order.order_number)}
                                    >
                                        View Details

                                        <span>→</span>

                                    </button>

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>


            {/* =================================
                PAGINATION
            ================================= */}

            {!loading && totalOrders > 0 && (

                <div className="orders-pagination">

                    <span className="orders-pagination-info">

                        Showing {startOrder}–{endOrder} of {totalOrders} orders

                    </span>


                    <div className="orders-pagination-controls">

                        <button
                            className="orders-pagination-btn"
                            onClick={handlePreviousPage}
                            disabled={page <= 1}
                        >
                            ← Previous
                        </button>


                        <span className="orders-current-page">
                            {page} / {totalPages}
                        </span>


                        <button
                            className="orders-pagination-btn"
                            onClick={handleNextPage}
                            disabled={page >= totalPages}
                        >
                            Next →
                        </button>

                    </div>

                </div>

            )}

        </div>

    );

};


export default Orders;
