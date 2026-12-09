
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { createPortal } from "react-dom";
import {
    fetchOrderDetails,
    submitOrderCancellation,
    submitReturnRequest,
    fetchReturnReasons,
    clearSelectedOrder,
    clearOrderError,
    clearOrderMessage,
} from "../../../features/user/orderSlice";
import {
    retryRazorpayPayment,
    verifyRazorpayPayment,
    updateFailedRazorpayPayment,
} from "../../../features/user/checkoutSlice";
import { ArrowRight } from "lucide-react";
import { useToast } from "../../../components/Home page/common/ToastContext";
import { fetchCart } from "../../../features/user/cartSlice";
import "./OrderDetails.css";
import Loading from "../../../components/Home page/Loading";





const loadRazorpayScript = () => {
    return new Promise((resolve) => {

        if (window.Razorpay) {
            resolve(true);
            return;
        }

        const script = document.createElement("script");

        script.src = "https://checkout.razorpay.com/v1/checkout.js";

        script.onload = () => resolve(true);

        script.onerror = () => resolve(false);

        document.body.appendChild(script);
    });
};
// =========================================
// 1. FORMAT PRICE
// =========================================

const formatPrice = (amount) => {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(amount || 0));

};




// =========================================
// 3. FORMAT DATE AND TIME
// =========================================

const formatDateTime = (date) => {

    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

};


// =========================================
// 4. STATUS CLASS
// =========================================

const getStatusClass = (status) => {

    const normalizedStatus = status
        ?.toLowerCase()
        .trim()
        .replace(/\s+/g, "-");

    return `detail-status detail-status-${normalizedStatus}`;

};



// =========================================
// PRODUCT STATUS TIMELINE — HORIZONTAL
// =========================================

const ProductStatusTimeline = ({ history }) => {

    const sortedHistory = [...(history || [])].sort(
        (a, b) =>
            new Date(a.created_at) - new Date(b.created_at)
    );

    if (sortedHistory.length === 0) {
        return (
            <div className="order-timeline-empty">
                No tracking history is available yet.
            </div>
        );
    }

    return (
        <div className="order-timeline">

            {sortedHistory.map((entry, index) => (

                <div
                    className="order-timeline-item"
                    key={entry.id}
                >

                    <div className="order-timeline-step">

                        <div className="order-timeline-marker">
                            <span>✓</span>
                        </div>

                        {index !== sortedHistory.length - 1 && (
                            <div className="order-timeline-line"></div>
                        )}

                    </div>

                    <div className="order-timeline-content">

                        <strong>{entry.status}</strong>

                        <span>
                            {formatDateTime(entry.created_at)}
                        </span>

                      

                    </div>

                </div>

            ))}

        </div>
    );
};


// =========================================
// 5. ERROR MESSAGE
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

    if (error.order_item_id) {
        return error.order_item_id[0];
    }

    if (error.quantity) {
        return error.quantity[0];
    }

    if (error.reason) {
        return error.reason[0];
    }

    const firstError = Object.values(error)[0];

    if (Array.isArray(firstError)) {
        return firstError[0];
    }

    return "Unable to complete your request.";

};





// =========================================
// CHECK PRODUCT CANCELLATION
// =========================================

const getItemCancellation = (order, orderItemId) => {
    return order?.cancellations?.find(
        (cancellation) =>
            cancellation.order_item != null &&
            Number(cancellation.order_item) === Number(orderItemId)
    ) || null;
};



// =========================================
// 8. CHECK RETURN REQUESTED QUANTITY
// =========================================

const getItemReturnRequest = (order, orderItemId) => {

    const requests = order?.return_requests?.filter(
        (request) =>
            Number(request.order_item) === Number(orderItemId)
    ) || [];

    if (requests.length === 0) {
        return null;
    }

    // Get the latest return request
    return requests.sort(
        (a, b) =>
            new Date(b.requested_at) - new Date(a.requested_at)
    )[0];
};
// =========================================
// 9. CHECK RETURN ELIGIBILITY
// =========================================

const isReturnEligible = (item) => {

    if (item?.status !== "Delivered" || !item.delivered_at) {
        return false;
    }

    const deliveredDate = new Date(item.delivered_at);

    const deadline = new Date(
        deliveredDate.getTime() + 3 * 24 * 60 * 60 * 1000
    );

    return new Date() <= deadline;
};

// =========================================
// 10. ORDER DETAILS COMPONENT
// =========================================

const OrderDetails = () => {



    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { orderId } = useParams();


    const { showToast } = useToast();


    // -------------------------------------
    // REDUX STATE
    // -------------------------------------

    const {
        selectedOrder,
        detailsLoading,
        actionLoading,
        returnReasons,
        returnReasonsLoading,
        error,
    } = useSelector((state) => state.orders);

    const {
        retryingRazorpayPayment,
        verifyingRazorpayPayment,
    } = useSelector((state) => state.checkout);

    // -------------------------------------
    // LOCAL STATE
    // -------------------------------------

    const [showCancelModal, setShowCancelModal] = useState(false);

    const [showReturnModal, setShowReturnModal] = useState(false);

    const [selectedItem, setSelectedItem] = useState(null);

    const [cancelReason, setCancelReason] = useState("");

    const [returnReason, setReturnReason] = useState("");

    const [returnComments, setReturnComments] = useState("");


    



    // -------------------------------------
    // FETCH ORDER DETAILS
    // -------------------------------------

    useEffect(() => {

        if (orderId) {
            dispatch(fetchOrderDetails(orderId));
        }

        return () => {
            dispatch(clearSelectedOrder());
            dispatch(clearOrderError());
            dispatch(clearOrderMessage());
        };

    }, [dispatch, orderId]);










    // =====================================
    // REFRESH ORDER DETAILS
    // =====================================

    const refreshOrder = async () => {

        try {

            await dispatch(
                fetchOrderDetails(orderId)
            ).unwrap();

        } catch (error) {

            showToast(
                getErrorMessage(error),
                "error"
            );

        }

    };






    // =====================================
    // OPEN PRODUCT CANCELLATION
    // =====================================

const handleProductCancel = (item) => {

    if (!["Pending", "Processing"].includes(item.status)) {
        showToast(
            "This product is not eligible for cancellation.",
            "error"
        );
        return;
    }

    if (getItemCancellation(selectedOrder, item.id)) {
        showToast(
            "This product has already been cancelled.",
            "error"
        );
        return;
    }

    setSelectedItem(item);
    setCancelReason("");
    setShowCancelModal(true);
};


    // =====================================
    // SUBMIT CANCELLATION
    // =====================================

const handleSubmitCancellation = async (e) => {

    e.preventDefault();

    if (!selectedItem) return;

    if (!cancelReason.trim()) {

        showToast(
            "Please provide a cancellation reason.",
            "error"
        );

        return;
    }

    try {

        const response = await dispatch(
           submitOrderCancellation({
            orderId: orderId,
            order_item_id: selectedItem.id,
            reason: cancelReason.trim(),
        })
        ).unwrap();

        showToast(
            response.message || "Product cancelled successfully.",
            "success"
        );

        setShowCancelModal(false);
        setCancelReason("");
        setSelectedItem(null);

        await refreshOrder();

    } catch (error) {

        showToast(
            getErrorMessage(error),
            "error"
        );

    }
};



    // =====================================
    // OPEN RETURN MODAL
    // =====================================
const handleOpenReturn = (item) => {

    if (!isReturnEligible(item)) {
        showToast(
            "The return period has expired or this product is not eligible.",
            "error"
        );
        return;
    }

    const existingRequest = getItemReturnRequest(
        selectedOrder,
        item.id
    );

    // Block if any return request already exists
    if (existingRequest) {
        showToast(
            "A return request has already been submitted for this product. You cannot submit another request.",
            "error"
        );
        return;
    }

    setSelectedItem(item);

    setReturnReason("");
    setReturnComments("");

    dispatch(fetchReturnReasons(orderId));

    setShowReturnModal(true);
};
    // =====================================
    // SUBMIT RETURN REQUEST
    // =====================================

 const handleSubmitReturn = async (e) => {

    e.preventDefault();

    if (!selectedItem || !returnReason) return;

    try {

        const response = await dispatch(
            submitReturnRequest({
                orderId:orderId,
                order_item_id: selectedItem.id,
                reason: returnReason,
                additional_comments: returnComments.trim(),
            })
        ).unwrap();

        showToast(
            response.message || "Return request submitted successfully.",
            "success"
        );

        setShowReturnModal(false);
        setSelectedItem(null);
        setReturnReason("");
        setReturnComments("");

        await refreshOrder();

    } catch (error) {

        showToast(
            getErrorMessage(error),
            "error"
        );

    }

};







    const canRetryPayment =
        selectedOrder?.payment_method === "RAZORPAY" &&
        ["Pending", "Failed"].includes(selectedOrder?.payment_status) &&
        String(selectedOrder?.reservation_status || "").toLowerCase() === "reserved" &&
        selectedOrder?.items?.some(
            (item) => item.status === "Pending"
        );

    const handleRetryPayment = async () => {

        if (retryingRazorpayPayment || verifyingRazorpayPayment) {
            return;
        }

        if (!canRetryPayment) {
            showToast(
                "Payment retry is no longer available for this order.",
                "error"
            );
            return;
        }

        try {

            // 1. Load Razorpay script

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {
                throw new Error("Unable to load Razorpay. Please try again.");
            }

            // 2. Get Razorpay order for this exact order

            const razorpayOrder = await dispatch(
                retryRazorpayPayment(selectedOrder.id)
            ).unwrap();

            // 3. Open Razorpay popup

            const paymentResponse = await new Promise((resolve, reject) => {

                const options = {

                    key: razorpayOrder.razorpay_key_id,

                    amount: razorpayOrder.amount,

                    currency: razorpayOrder.currency || "INR",

                    name: "FRAGRANCE",

                    description: "Retry Payment",

                    order_id: razorpayOrder.razorpay_order_id,

                    prefill: {
                        name: razorpayOrder.shipping_address?.full_name || "",
                        contact: razorpayOrder.shipping_address?.phone_number || "",
                    },

                    theme: {
                        color: "#D4AF37",
                    },

                    handler: function (response) {
                        resolve(response);
                    },

                    modal: {
                        ondismiss: function () {
                            reject(
                                new Error("Payment window was closed. You can retry again.")
                            );
                        },
                    },
                };

                const razorpay = new window.Razorpay(options);

                razorpay.on("payment.failed", async function (response) {

                    try {

                        const paymentId =
                            response.error?.metadata?.payment_id;

                        if (paymentId) {

                            await dispatch(
                                updateFailedRazorpayPayment({

                                    order_id: selectedOrder.id,

                                    razorpay_order_id:
                                        razorpayOrder.razorpay_order_id,

                                    razorpay_payment_id: paymentId,

                                })
                            ).unwrap();
                        }

                    } catch (error) {
                        console.error("Payment failure update error:", error);
                    }

                    reject(
                        new Error(
                            response.error?.description ||
                            "Payment failed. Please try again."
                        )
                    );
                });

                razorpay.open();
            });

            // 4. Verify payment

            await dispatch(
                verifyRazorpayPayment({

                    order_id: selectedOrder.id,

                    razorpay_order_id:
                        paymentResponse.razorpay_order_id,

                    razorpay_payment_id:
                        paymentResponse.razorpay_payment_id,

                    razorpay_signature:
                        paymentResponse.razorpay_signature,

                })
            ).unwrap();

            // 5. Refresh cart

            await dispatch(fetchCart());

            // 6. Refresh the same order details page

            await dispatch(fetchOrderDetails(orderId)).unwrap();

            showToast(
                "Payment completed successfully!",
                "success"
            );

        } catch (error) {

            console.error("Retry payment error:", error);

            const errorMessage =
                typeof error === "string"
                    ? error
                    : error?.message ||
                    "Payment could not be completed. Please try again.";

            showToast(errorMessage, "error");

            // Refresh the same order details

            try {
                await dispatch(fetchOrderDetails(orderId)).unwrap();
            } catch (refreshError) {
                console.error("Order refresh error:", refreshError);
            }
        }
    };

    // =====================================
    // NAVIGATE TO INVOICE
    // =====================================

    const handleViewInvoice = () => {

        navigate(`/my-orders/${orderId}/invoice`);

    };



    // =====================================
    // LOADING
    // =====================================

    if (detailsLoading && !selectedOrder) {

        return (

            <Loading/>
        );

    }


    // =====================================
    // ERROR / ORDER NOT FOUND
    // =====================================

    if (!selectedOrder && !detailsLoading) {

        return (

            <div className="order-details-error">

                <div className="order-details-error-icon">
                    !
                </div>

                <h2>Unable to Load Order</h2>

                <p>
                    {getErrorMessage(error)}
                </p>

                <div className="order-details-error-actions">

                    <button
                        onClick={() => navigate("/my-orders")}
                        className="order-back-btn"
                    >
                        Back to Orders
                    </button>

                    <button
                        onClick={refreshOrder}
                        className="order-retry-btn"
                    >
                        Try Again
                    </button>

                </div>

            </div>

        );

    }


    // =====================================
    // RENDER
    // =====================================

    return (

        <div className="order-details-page">



            <div className="order-detail-breadcrumb">
            <span onClick={() => navigate("/")}>Home</span>

            <span className="breadcrumb-separator">/</span>

            <span onClick={() => navigate("/my-orders")}>My Orders</span>

            <span className="breadcrumb-separator">/</span>

            <span className="breadcrumb-active">Order Details</span>
        </div>

            {/* =================================
                PAGE HEADER
            ================================= */}

            <div className="order-details-header">

                <div>

                   

                    <h1>Order Details</h1>

                    <p>
                        View your order information and manage your purchase.
                    </p>

                </div>


                <button
                    className="order-back-btn"
                    onClick={() => navigate("/my-orders")}
                >
                    ← Back to Orders
                </button>

            </div>


            {/* =================================
                ORDER OVERVIEW
            ================================= */}

            <section className="order-overview-card">

                <div className="order-overview-top">

                    <div>

                        <span className="order-detail-label">
                            ORDER NUMBER
                        </span>

                        <h2>
                            #{selectedOrder.order_number}
                        </h2>

                    </div>


                    <span className={getStatusClass(selectedOrder.order_status)}>
                        {selectedOrder.order_status}
                    </span>

                </div>


                <div className="order-overview-grid">

                    <div>

                        <span className="order-detail-label">
                            ORDER DATE
                        </span>

                        <strong>
                            {formatDateTime(selectedOrder.created_at)}
                        </strong>

                    </div>


                    <div>

                        <span className="order-detail-label">
                            PAYMENT METHOD
                        </span>

                        <strong>
                            {selectedOrder.payment_method || "N/A"}
                        </strong>

                    </div>


                    <div>

                        <span className="order-detail-label">
                            PAYMENT STATUS
                        </span>

                        <strong className={getStatusClass(selectedOrder.payment_status)}>
                            {selectedOrder.payment_status || "N/A"}
                        </strong>

                    </div>


                    <div>

                        <span className="order-detail-label">
                            TOTAL AMOUNT
                        </span>

                        <strong className="order-overview-total">
                            {formatPrice(selectedOrder.total_amount)}
                        </strong>

                    </div>

                </div>


                <div className="order-overview-actions">

                    {canRetryPayment && (
                        <button
                            type="button"
                            className="order-retry-payment-btn"
                            onClick={handleRetryPayment}
                            disabled={retryingRazorpayPayment || verifyingRazorpayPayment}
                        >
                            {retryingRazorpayPayment
                                ? "Preparing Payment..."
                                : verifyingRazorpayPayment
                                    ? "Verifying Payment..."
                                    : "Retry Payment"}
                        </button>
                    )}

                    <button
                        type="button"
                        className="order-invoice-btn"
                        onClick={handleViewInvoice}
                    >
                        <span>▤</span>
                        View Invoice
                    </button>

                </div>



                


            </section>


            


            {/* =================================
                ORDER ITEMS
            ================================= */}

            <section className="order-detail-section">

                <div className="order-section-heading">

                    <div>

                        <h2>Products in This Order</h2>

                        <p>
                            {selectedOrder.items?.length || 0} products
                            included in this order.
                        </p>

                    </div>

                </div>


                
                    <div className="order-detail-products">

                        {selectedOrder.items?.map((item) => {

                            const itemCancellation = getItemCancellation(
                                selectedOrder,
                                item.id
                            );

                            const itemReturnRequest = getItemReturnRequest(
                                selectedOrder,
                                item.id
                            );

                            const canCancelItem =
                                ["Pending", "Processing"].includes(item.status) &&
                                !itemCancellation;

                            const canReturnItem =
                                isReturnEligible(item) &&
                                !itemReturnRequest;

                            return (

                                <div className="order-detail-product" key={item.id}>

                                    <div className="order-product-card-layout">

                                        {/* =================================
                                            COLUMN 1: TRACKING
                                        ================================= */}

                                        <div className="order-product-tracking-column">

                                            <h4>Tracking</h4>

                                            <ProductStatusTimeline
                                                history={item.status_history}
                                            />

                                        </div>


                                        {/* =================================
                                            COLUMN 2: PRODUCT DETAILS
                                        ================================= */}

                                        <div className="order-product-info-column">

                                            <h4>Product Details</h4>

                                            <div className="order-product-main">

                                                <div className="order-product-image">

                                                    {item.product_image ? (

                                                        <img
                                                            src={item.product_image}
                                                            alt={item.product_name}
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = "none";
                                                                e.currentTarget.nextElementSibling.style.display = "flex";
                                                            }}
                                                        />

                                                    ) : null}

                                                    <div
                                                        className="order-product-placeholder"
                                                        style={{
                                                            display: item.product_image ? "none" : "flex"
                                                        }}
                                                    >
                                                        <span>✧</span>
                                                    </div>

                                                </div>


                                                <div className="order-product-details">

                                                    <h3>{item.product_name}</h3>

                                                    <p>
                                                        {item.product_size_value
                                                            ? `${item.product_size_value} ml`
                                                            : "Standard Size"}
                                                    </p>

                                                    <span>
                                                        Quantity: {item.quantity}
                                                    </span>

                                                    <div className="order-product-pricing">

                                                        <span>Unit Price</span>

                                                        <strong>
                                                            {formatPrice(item.unit_price)}
                                                        </strong>

                                                        <span>Subtotal</span>

                                                        <strong>
                                                            {formatPrice(item.subtotal)}
                                                        </strong>

                                                    </div>

                                                </div>

                                            </div>

                                        </div>


                                        {/* =================================
                                            COLUMN 3: STATUS + REQUEST DETAILS
                                        ================================= */}

                                        <div className="order-product-status-column">

                                            <h4>Status</h4>

                                            {/* ORDER STATUS */}

                                            <div className="order-product-status-row">

                                                <span>Order Status</span>

                                                <strong className={getStatusClass(item.status)}>
                                                    {item.status}
                                                </strong>

                                            </div>


                                            {/* PAYMENT STATUS */}

                                            <div className="order-product-status-row">

                                                <span>Payment Status</span>

                                                <strong className={getStatusClass(item.payment_status)}>
                                                    {item.payment_status || "Pending"}
                                                </strong>

                                            </div>


                                            {/* RETURN / CANCELLATION DETAILS */}

                                            <div className="order-product-request-info">

                                               

                                                {itemReturnRequest && (

                                                    <div className="product-return-details">

                                                        <strong>
                                                            Return Request: {itemReturnRequest.return_status}
                                                        </strong>

                                                        {itemReturnRequest.return_status === "Requested" && (
                                                            <span>
                                                                Waiting for admin review.
                                                            </span>
                                                        )}

                                                        <span>
                                                            Requested on: {formatDateTime(itemReturnRequest.requested_at)}
                                                        </span>

                                                    </div>

                                                )}

                                                {!itemReturnRequest && itemCancellation && (

                                                    <div className="product-cancellation-details">

                                                        <strong>Product Cancelled</strong>

                                                        <span>
                                                            Cancelled by: {itemCancellation.cancelled_by}
                                                        </span>

                                                        <span>
                                                            Date: {formatDateTime(itemCancellation.cancelled_at)}
                                                        </span>

                                                        {itemCancellation.reason && (
                                                            <span>
                                                                Reason: {itemCancellation.reason}
                                                            </span>
                                                        )}

                                                    </div>

                                                )}

                                            </div>

                                        </div>


                                        {/* =================================
                                            COLUMN 4: ACTIONS BOX
                                        ================================= */}

                                        <div className="order-product-actions-column">

                                            <h4>Actions</h4>

                                            <div className="order-product-actions-box">

                                                {canReturnItem && (

                                                    <button
                                                        className="order-product-return-btn"
                                                        onClick={() => handleOpenReturn(item)}
                                                        disabled={actionLoading}
                                                    >
                                                        Request Return
                                                    </button>

                                                )}


                                                {canCancelItem && (

                                                    <button
                                                        className="order-product-cancel-btn"
                                                        onClick={() => handleProductCancel(item)}
                                                        disabled={actionLoading}
                                                    >
                                                        Cancel Product
                                                    </button>

                                                )}


                                                {itemReturnRequest && (

                                                    <button
                                                        type="button"
                                                        className="order-view-return-btn"
                                                        onClick={() =>
                                                            navigate(`/my-orders/returns/${itemReturnRequest.id}`)
                                                        }
                                                    >
                                                        View Return Details
                                                        <ArrowRight size={15} />
                                                    </button>

                                                )}


                                                {!canReturnItem &&
                                                    !canCancelItem &&
                                                    !itemReturnRequest && (

                                                        <span className="order-no-actions">
                                                            No actions available
                                                        </span>

                                                    )}

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            );

                        })}

                    </div>


            </section>


            


           
{/* =================================
    SHIPPING ADDRESS + PAYMENT SUMMARY
================================= */}

<section className="order-detail-section order-address-payment-section">

    {/* SHIPPING ADDRESS - LEFT */}

    <div className="order-address-payment-grid">

        <div className="order-address-wrapper">

            <div className="order-section-heading">
                <div>
                    <h2>Shipping Address</h2>
                    <p>
                        Delivery address used for this order.
                    </p>
                </div>
            </div>

            {selectedOrder.shipping_address ? (

                <div className="order-address-card">

                    <div className="order-address-icon">
                        ♧
                    </div>

                    <div className="order-address-content">

                        <h3>
                            {selectedOrder.shipping_address.full_name}
                        </h3>

                        {selectedOrder.shipping_address.address_nickname && (
                            <span className="order-address-nickname">
                                {selectedOrder.shipping_address.address_nickname}
                            </span>
                        )}

                        <p>
                            {selectedOrder.shipping_address.street_address}
                        </p>

                        <p>
                            {selectedOrder.shipping_address.city},{" "}
                            {selectedOrder.shipping_address.postal_code}
                        </p>

                        <p>
                            {selectedOrder.shipping_address.country}
                        </p>

                        <p>
                            Phone: {selectedOrder.shipping_address.phone}
                        </p>

                    </div>

                </div>

            ) : (

                <div className="order-address-empty">
                    Shipping address is not available.
                </div>

            )}

        </div>


        {/* PAYMENT SUMMARY - RIGHT */}

        <div className="order-payment-wrapper">

            <div className="order-section-heading">
                <div>
                    <h2>Payment Summary</h2>
                    <p>
                        Complete breakdown of your order amount.
                    </p>
                </div>
            </div>

            <div className="order-payment-card">

                <div className="order-payment-row">
                    <span>Subtotal</span>
                    <strong>
                        {formatPrice(selectedOrder.subtotal_amount)}
                    </strong>
                </div>

                <div className="order-payment-row">
                    <span>Discount</span>
                    <strong className="order-discount-amount">
                        - {formatPrice(selectedOrder.discount_amount)}
                    </strong>
                </div>

                {Number(selectedOrder.coupon_discount_amount || 0) > 0 && (
                    <div className="order-payment-row">
                        <span>
                            Coupon Discount
                            {selectedOrder.coupon?.coupon_code
                                ? ` (${selectedOrder.coupon.coupon_code})`
                                : ""}
                        </span>

                        <strong className="order-discount-amount">
                            - {formatPrice(selectedOrder.coupon_discount_amount)}
                        </strong>
                    </div>
                )}

                <div className="order-payment-row">
                    <span>Shipping Fee</span>
                    <strong>
                        {formatPrice(selectedOrder.shipping_fee)}
                    </strong>
                </div>

                <div className="order-payment-row">
                    <span>Wallet Deduction</span>
                    <strong className="order-wallet-amount">
                        - {formatPrice(selectedOrder.wallet_deduction)}
                    </strong>
                </div>

                <div className="order-payment-divider"></div>

                <div className="order-payment-total">
                    <span>Payable Amount</span>

                    <strong>
                        {formatPrice(
                            Math.max(
                                Number(selectedOrder.total_amount || 0) -
                                Number(selectedOrder.wallet_deduction || 0),
                                0
                            )
                        )}
                    </strong>
                </div>

                <div className="order-payment-method">
                    <span>Payment Method</span>
                    <strong>
                        {selectedOrder.payment_method || "N/A"}
                    </strong>
                </div>

            </div>

        </div>

    </div>

</section>



           

            





            {/* =================================
                INDIVIDUAL PRODUCT CANCELLATION MODAL
            ================================= */}

            {showCancelModal && createPortal(

                <div
                    className="order-modal-overlay"
                    onClick={() => {

                        if (!actionLoading) {
                            setShowCancelModal(false);
                            setSelectedItem(null);
                            setCancelReason("");
                        }

                    }}
                >

                    <div
                        className="order-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        {/* CLOSE BUTTON */}

                        <button
                            type="button"
                            className="order-modal-close"
                            onClick={() => {
                                setShowCancelModal(false);
                                setSelectedItem(null);
                                setCancelReason("");
                            }}
                            disabled={actionLoading}
                        >
                            ×
                        </button>


                        {/* MODAL ICON */}

                        <div className="order-modal-icon order-cancel-icon">
                            !
                        </div>


                        <h2>
                            Cancel This Product?
                        </h2>


                        <p>
                            Are you sure you want to cancel{" "}
                            <strong>{selectedItem.product_name}</strong>?
                        </p>

                        {selectedItem.payment_status === "Paid" && (
                            <div className="order-cancel-refund-info">
                                <span>ⓘ</span>
                                <p>
                                    This product has already been paid for.
                                    Once cancelled, the refundable amount will be
                                    credited to your FRAGRANCE Wallet immediately.
                                </p>
                            </div>
                        )}


                        {/* CANCELLATION FORM */}

                        <form onSubmit={handleSubmitCancellation}>

                            <div className="return-form-group">

                                <label htmlFor="cancel-reason">
                                    Cancellation Reason *
                                </label>

                                <textarea
                                    id="cancel-reason"
                                    placeholder="Tell us why you want to cancel..."
                                    value={cancelReason}
                                    onChange={(e) =>
                                        setCancelReason(e.target.value)
                                    }
                                    rows={4}
                                    maxLength={500}
                                    required
                                    disabled={actionLoading}
                                />

                            </div>


                            {/* MODAL ACTIONS */}

                            <div className="order-modal-actions">

                                <button
                                    type="button"
                                    className="order-modal-secondary"
                                    onClick={() => {
                                        setShowCancelModal(false);
                                        setSelectedItem(null);
                                        setCancelReason("");
                                    }}
                                    disabled={actionLoading}
                                >
                                    Keep Product
                                </button>


                                <button
                                    type="submit"
                                    className="order-modal-danger"
                                    disabled={
                                        actionLoading ||
                                        !cancelReason.trim()
                                    }
                                >
                                    {actionLoading
                                        ? "Cancelling..."
                                        : "Confirm Cancellation"}
                                </button>

                            </div>

                        </form>


                        <small>
                            This product will be cancelled immediately.
                        </small>

                    </div>

                </div>,document.body

            )}



           

               
            {/* =================================
                RETURN REQUEST MODAL
            ================================= */}

            {showReturnModal && selectedItem && createPortal(

                <div
                    className="order-modal-overlay"
                    onClick={() => {

                        if (!actionLoading) {
                            setShowReturnModal(false);
                            setSelectedItem(null);
                            setReturnReason("");
                            setReturnComments("");
                        }

                    }}
                >

                    <div
                        className="order-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        {/* CLOSE BUTTON */}

                        <button
                            type="button"
                            className="order-modal-close"
                            onClick={() => {
                                setShowReturnModal(false);
                                setSelectedItem(null);
                                setReturnReason("");
                                setReturnComments("");
                            }}
                            disabled={actionLoading}
                        >
                            ×
                        </button>


                        {/* MODAL ICON */}

                        <div className="order-modal-icon order-return-icon">
                            ↩
                        </div>


                        <h2>
                            Request Product Return
                        </h2>


                        <p>
                            Submit a return request for{" "}
                            <strong>{selectedItem.product_name}</strong>.
                        </p>


                        {/* RETURN POLICY */}

                            <div className="order-return-information">

                                <span>ⓘ</span>

                                <div>

                                    <strong>
                                        Return Policy
                                    </strong>

                                    <p>
                                        Return requests are accepted only within 3 days
                                        from the delivery date. The complete ordered
                                        quantity must be returned.
                                    </p>

                                    <p>
                                        Once your return is approved 
                                        , the refund amount will be credited
                                        to your FRAGRANCE wallet.
                                    </p>

                                </div>

                            </div>


                        <form onSubmit={handleSubmitReturn}>

                            {/* FULL RETURN QUANTITY */}

                            <div className="return-form-group">

                                <label>
                                    Return Quantity
                                </label>

                                <p>
                                    <strong>{selectedItem.quantity} items</strong>
                                    <small>
                                        {" "}(Complete ordered quantity)
                                    </small>
                                </p>

                            </div>


                            {/* RETURN REASON DROPDOWN */}

                            <div className="return-form-group">

                                <label htmlFor="return-reason">
                                    Return Reason *
                                </label>

                                <select
                                    id="return-reason"
                                    value={returnReason}
                                    onChange={(e) =>
                                        setReturnReason(e.target.value)
                                    }
                                    required
                                    disabled={returnReasonsLoading || actionLoading}
                                >

                                    <option value="">
                                        Select a return reason
                                    </option>

                                    {returnReasons.map((reason) => (

                                        <option
                                            key={reason.value}
                                            value={reason.value}
                                        >
                                            {reason.label}
                                        </option>

                                    ))}

                                </select>


                                {returnReasonsLoading && (
                                    <small>
                                        Loading return reasons...
                                    </small>
                                )}

                                {!returnReasonsLoading &&
                                    returnReasons.length === 0 && (
                                        <small>
                                            No return reasons available. Please try again.
                                        </small>
                                    )}

                            </div>


                            {/* ADDITIONAL COMMENTS */}

                            <div className="return-form-group">

                                <label htmlFor="return-comments">
                                    Additional Comments (Optional)
                                </label>

                                <textarea
                                    id="return-comments"
                                    placeholder="Add any additional details..."
                                    value={returnComments}
                                    onChange={(e) =>
                                        setReturnComments(e.target.value)
                                    }
                                    rows={3}
                                    maxLength={500}
                                    disabled={actionLoading}
                                />

                            </div>


                            {/* MODAL ACTIONS */}

                            <div className="order-modal-actions">

                                <button
                                    type="button"
                                    className="order-modal-secondary"
                                    onClick={() => {
                                        setShowReturnModal(false);
                                        setSelectedItem(null);
                                        setReturnReason("");
                                        setReturnComments("");
                                    }}
                                    disabled={actionLoading}
                                >
                                    Go Back
                                </button>


                                <button
                                    type="submit"
                                    className="order-modal-primary"
                                    disabled={
                                        actionLoading ||
                                        returnReasonsLoading ||
                                        !returnReason ||
                                        returnReasons.length === 0
                                    }
                                >
                                    {actionLoading
                                        ? "Submitting..."
                                        : "Submit Return"}
                                </button>

                            </div>

                        </form>


                        <small>
                            Return requests are subject to review and approval.
                        </small>

                    </div>

                </div>,document.body

                    )}


                            


           

        </div>

    );

};


export default OrderDetails;
