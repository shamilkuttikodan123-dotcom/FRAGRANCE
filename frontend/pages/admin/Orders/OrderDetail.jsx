
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import {
    fetchAdminOrderDetail,
    updateAdminOrderItemStatus,
    cancelAdminOrder,
    clearAdminOrderErrors,
    clearSelectedAdminOrder,
} from "../../../features/adminfeatures/adminOrderSlice";
import { createPortal } from "react-dom";
import { useToast } from "../../../components/Home page/common/ToastContext";

import "./OrderDetail.css";
import Loading from "../../../components/Home page/Loading";

// =========================================
// HELPERS
// =========================================

const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(amount || 0));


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


const getStatusClass = (status = "") =>
    status.toLowerCase().replaceAll(" ", "-");


// Convert backend errors into readable messages
const getErrorMessage = (error, fallback) => {
    if (!error) return fallback;

    if (typeof error === "string") return error;

    if (error.detail) return error.detail;
    if (error.message) return error.message;
    if (error.status) return error.status;

    const firstError = Object.values(error)[0];

    if (Array.isArray(firstError)) {
        return firstError[0];
    }

    if (typeof firstError === "string") {
        return firstError;
    }

    return fallback;
};


// =========================================
// INDIVIDUAL ITEM STATUS TRANSITIONS
// =========================================

const ITEM_NEXT_STATUS = {
    Pending: "Processing",
    Processing: "Shipped",
    Shipped: "Delivered",
};


// =========================================
// ORDER DETAIL COMPONENT
// =========================================

function OrderDetail() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { order_id  } = useParams();

    const { showToast } = useToast();


    // =====================================
    // REDUX STATE
    // =====================================

    const {
        selectedOrder,
        detailLoading,
        detailError,
        statusLoading,
        cancellationLoading,
        cancellationError,
    } = useSelector((state) => state.adminOrder);


    // =====================================
    // LOCAL STATE
    // =====================================

    const [showCancelModal, setShowCancelModal] = useState(false);

    const [cancelItemId, setCancelItemId] = useState("");

    const [cancelReason, setCancelReason] = useState("");

    const [updatingItemId, setUpdatingItemId] = useState(null);


    // =====================================
    // FETCH ORDER DETAILS
    // =====================================

    useEffect(() => {

        dispatch(clearAdminOrderErrors());

        dispatch(clearSelectedAdminOrder());

        dispatch(fetchAdminOrderDetail(order_id));

        return () => {
            dispatch(clearSelectedAdminOrder());
        };

    }, [dispatch, order_id]);


    // =====================================
    // ELIGIBLE CANCELLATION ITEMS
    // =====================================

    const cancellableItems =
        selectedOrder?.items?.filter((item) =>
            ["Pending", "Processing"].includes(item.status)
        ) || [];


    const selectedCancelItem =
    cancellableItems.find(
        (item) => Number(item.id) === Number(cancelItemId)
    ) || null;

    // =====================================
    // UPDATE INDIVIDUAL PRODUCT STATUS
    // =====================================
const handleUpdateItemStatus = async (item) => {

    if (!selectedOrder || updatingItemId !== null) return;

    const nextStatus = ITEM_NEXT_STATUS[item.status];

    if (!nextStatus) return;

    setUpdatingItemId(item.id);

    dispatch(clearAdminOrderErrors());

    try {

        const result = await dispatch(
            updateAdminOrderItemStatus({
                orderId: selectedOrder.order_number,
                order_item_id: item.id,
                status: nextStatus,
            })
        );

        if (updateAdminOrderItemStatus.fulfilled.match(result)) {

            showToast(
                result.payload?.message ||
                `${item.product_name} status updated to ${nextStatus}.`,
                "success"
            );

            dispatch(fetchAdminOrderDetail(order_id));

        } else {

            showToast(
                getErrorMessage(
                    result.payload,
                    "Unable to update product status."
                ),
                "error"
            );
        }

    } finally {

        setUpdatingItemId(null);

    }
};

    // =====================================
    // OPEN CANCELLATION MODAL
    // =====================================

    const openCancelModal = (item) => {
    if (!["Pending", "Processing"].includes(item.status)) {
        return;
    }

    setCancelItemId(String(item.id));
    setCancelReason("");

    dispatch(clearAdminOrderErrors());

    setShowCancelModal(true);
};

    // =====================================
    // CANCEL INDIVIDUAL PRODUCT
    // =====================================

            
        const handleCancelOrder = async (e) => {
            e.preventDefault();

            if (
                !selectedOrder ||
                !selectedCancelItem ||
                !cancelReason.trim()
            ) {
                showToast(
                    "Please select a product and enter a cancellation reason.",
                    "error"
                );
                return;
            }

            const result = await dispatch(
                cancelAdminOrder({
                    orderId: selectedOrder.order_number,
                    order_item_id: Number(cancelItemId),
                    reason: cancelReason.trim(),
                })
            );

            if (cancelAdminOrder.fulfilled.match(result)) {
                setShowCancelModal(false);
                setCancelItemId("");
                setCancelReason("");

                showToast(
                    result.payload?.message ||
                    "Product cancelled successfully.",
                    "success"
                );

                dispatch(fetchAdminOrderDetail(order_id));
            } else {
                showToast(
                    getErrorMessage(
                        result.payload,
                        "Unable to cancel this product."
                    ),
                    "error"
                );
            }
        };


    // =====================================
    // LOADING STATE
    // =====================================

    if (detailLoading) {
        return <Loading />;
    }


    // =====================================
    // ERROR STATE
    // =====================================

    if (detailError || !selectedOrder) {

        return (
            <div className="admin-orders-page">

                <div className="orders-header">

                    <div>
                        <p className="orders-breadcrumb">
                            Admin / Management / Orders
                        </p>

                        <h1>Order Details</h1>
                    </div>

                    <button
                        type="button"
                        className="orders-secondary-btn"
                        onClick={() => navigate("/admin/orders")}
                    >
                        Back to Orders
                    </button>

                </div>

                <div className="orders-error">
                    {getErrorMessage(
                        detailError,
                        "Order details not available."
                    )}
                </div>

            </div>
        );
    }


    // =====================================
    // MAIN UI
    // =====================================

    return (

        <div className="admin-orders-page">

            {/* =================================
                PAGE HEADER
            ================================= */}

            <div className="orders-header">

                <div>

                    <p className="orders-breadcrumb">
                        Admin / Management / Orders /{" "}
                        {selectedOrder.order_number}
                    </p>

                    <h1>Order Details</h1>

                    <p className="orders-subtitle">
                        View and manage this customer order.
                    </p>

                </div>

                <button
                    type="button"
                    className="orders-secondary-btn"
                    onClick={() => navigate("/admin/orders")}
                >
                    ← Back to Orders
                </button>

            </div>


            <div className="orders-details-content">


                {/* =================================
                    ORDER INFORMATION
                ================================= */}

                <section className="orders-detail-section">

                    <h3>Order Information</h3>

                    <div className="orders-detail-grid">

                        <div>
                            <span>Order ID</span>

                            <strong>
                                {selectedOrder.order_number}
                            </strong>
                        </div>


                        <div>
                            <span>Order Date</span>

                            <strong>
                                {formatDate(selectedOrder.created_at)}
                            </strong>
                        </div>


                        <div>
                            <span>Order Status</span>

                            <strong>
                                <span
                                    className={`orders-status-badge ${getStatusClass(
                                        selectedOrder.order_status
                                    )}`}
                                >
                                    {selectedOrder.order_status}
                                </span>
                            </strong>
                        </div>


                        <div>
                            <span>Payment Method</span>

                            <strong>
                                {selectedOrder.payment_method || "-"}
                            </strong>
                        </div>


                        <div>
                            <span>Last Updated</span>

                            <strong>
                                {formatDate(selectedOrder.updated_at)}
                            </strong>
                        </div>


                        <div>
                            <span>Payment Status</span>

                            <strong>
                                <span
                                    className={`orders-status-badge ${getStatusClass(
                                        selectedOrder.payment_status
                                    )}`}
                                >
                                    {selectedOrder.payment_status}
                                </span>
                            </strong>
                        </div>

                    </div>

                </section>


                {/* =================================
                    CUSTOMER INFORMATION
                ================================= */}

                <section className="orders-detail-section">

                    <h3>Customer Information</h3>

                    <div className="orders-detail-grid">

                        <div>
                            <span>Name</span>

                            <strong>
                                {selectedOrder.user?.full_name || "-"}
                            </strong>
                        </div>


                        <div>
                            <span>Email</span>

                            <strong>
                                {selectedOrder.user?.email || "-"}
                            </strong>
                        </div>


                        <div>
                            <span>Phone</span>

                            <strong>
                                {selectedOrder.user?.phone_number || "-"}
                            </strong>
                        </div>

                    </div>

                </section>


                {/* =================================
                    SHIPPING ADDRESS
                ================================= */}

                <section className="orders-detail-section">

                    <h3>Shipping Address</h3>

                    {selectedOrder.shipping_address ? (

                        <div className="orders-address">

                            <strong>
                                {selectedOrder.shipping_address.full_name}
                            </strong>

                            <p>
                                {selectedOrder.shipping_address.address_nickname}
                            </p>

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

                    ) : (

                        <p className="orders-muted">
                            No shipping address found.
                        </p>

                    )}

                </section>


                {/* =================================
                    ORDERED PRODUCTS
                ================================= */}

                <section className="orders-detail-section">

                    <h3>Ordered Products</h3>

                    <div className="orders-items-wrapper">

                        <table className="orders-items-table">

                            <thead>

                                <tr>
                                    <th>Product</th>
                                    <th>Size</th>
                                    <th>Qty</th>
                                    <th>Unit Price</th>
                                    <th>Subtotal</th>
                                    <th>Status</th>
                                    <th>Payment Status</th>
                                    <th>Action</th>
                                </tr>

                            </thead>


                            <tbody>

                                {selectedOrder.items?.length ? (

                                    selectedOrder.items.map((item) => {

                                        const cancellation =
                                            selectedOrder.cancellations?.find(
                                                (cancel) =>
                                                    Number(cancel.order_item) ===
                                                    Number(item.id)
                                            );


                                        const returnRequest =
                                            selectedOrder.return_requests?.find(
                                                (request) =>
                                                    Number(request.order_item) === Number(item.id)
                                            );

                                                const nextStatus = ITEM_NEXT_STATUS[item.status];

                                                const isRazorpayPaymentPending =
                                                    selectedOrder.payment_method === "RAZORPAY" &&
                                                    ["Pending", "Failed"].includes(selectedOrder.payment_status);

                                                const canUpdateItem = Boolean(nextStatus);

                                                const canCancelItem = ["Pending", "Processing"].includes(item.status);


                                        return (

                                            <tr key={item.id}>

                                                {/* PRODUCT */}

                                                <td>

                                                    <strong>
                                                        {item.product_name}
                                                    </strong>



                                            

                                                    {/* CANCELLATION DETAILS */}

                                                    {item.status === "Cancelled" &&
                                                        cancellation && (

                                                            <div className="orders-product-cancellation">

                                                                <p>
                                                                    <strong>
                                                                        Cancellation Reason:
                                                                    </strong>{" "}
                                                                    {cancellation.reason}
                                                                </p>

                                                                <p>
                                                                    <strong>
                                                                        Cancelled By:
                                                                    </strong>{" "}
                                                                    {cancellation.cancelled_by}
                                                                </p>

                                                                <small>
                                                                    Cancelled on:{" "}
                                                                    {formatDate(
                                                                        cancellation.cancelled_at
                                                                    )}
                                                                </small>

                                                            </div>

                                                        )}



                                                        {/* RETURN REQUEST DETAILS */}

                                                        {returnRequest && (

                                                            <div className="orders-product-return">

                                                                <p>
                                                                    <strong>Return Status:</strong>{" "}
                                                                    <span
                                                                        className={`orders-status-badge ${getStatusClass(
                                                                            returnRequest.return_status
                                                                        )}`}
                                                                    >
                                                                        {returnRequest.return_status}
                                                                    </span>
                                                                </p>

                                                                <p>
                                                                    <strong>Return Reason:</strong>{" "}
                                                                    {returnRequest.reason}
                                                                </p>


                                                                <small>
                                                                    Requested on:{" "}
                                                                    {formatDate(returnRequest.requested_at)}
                                                                </small>

                                                                {returnRequest.approved_at && (
                                                                    <small>
                                                                        <br />
                                                                        Approved on:{" "}
                                                                        {formatDate(returnRequest.approved_at)}
                                                                    </small>
                                                                )}

                                                            </div>

                                                        )}

                                                </td>


                                                {/* SIZE */}

                                                <td>
                                                    {item.product_size_value
                                                        ? `${item.product_size_value} ml`
                                                        : "-"}
                                                </td>


                                                {/* QUANTITY */}

                                                <td>
                                                    {item.quantity}
                                                </td>


                                                {/* UNIT PRICE */}

                                                <td>
                                                    {formatCurrency(item.unit_price)}
                                                </td>


                                                {/* SUBTOTAL */}

                                                <td>
                                                    {formatCurrency(item.subtotal)}
                                                </td>


                                                {/* ITEM STATUS */}

                                                <td>

                                                    <span
                                                        className={`orders-status-badge ${getStatusClass(
                                                            item.status
                                                        )}`}
                                                    >
                                                        {item.status}
                                                    </span>

                                                    {item.delivered_at && (

                                                        <small className="orders-muted">
                                                            <br />
                                                            Delivered:{" "}
                                                            {formatDate(item.delivered_at)}
                                                        </small>

                                                    )}

                                                </td>

                                                {/* ITEM PAYMENT STATUS */}

                                                    <td>
                                                        <span
                                                            className={`orders-status-badge ${getStatusClass(
                                                                item.payment_status
                                                            )}`}
                                                        >
                                                            {item.payment_status || "Pending"}
                                                        </span>
                                                    </td>


                                                                {/* ITEM ACTION */}

                                                                <td>
                                                                    <div className="orders-item-actions">

                                                                        {/* UPDATE STATUS BUTTON */}

                                                                        {canUpdateItem && (
                                                                            <>
                                                                                <button
                                                                                    type="button"
                                                                                    className="orders-primary-btn"
                                                                                    onClick={() => handleUpdateItemStatus(item)}
                                                                                    disabled={
                                                                                        updatingItemId === item.id ||
                                                                                        isRazorpayPaymentPending
                                                                                    }
                                                                                    title={
                                                                                        isRazorpayPaymentPending
                                                                                            ? "Complete online payment before updating order status."
                                                                                            : ""
                                                                                    }
                                                                                >
                                                                                    {updatingItemId === item.id
                                                                                        ? "Updating..."
                                                                                        : `Move to ${nextStatus}`}
                                                                                </button>

                                                                                {isRazorpayPaymentPending && (
                                                                                    <small className="orders-payment-warning">
                                                                                        Online payment is {selectedOrder.payment_status.toLowerCase()}.
                                                                                        Complete payment before updating this order status.
                                                                                    </small>
                                                                                )}
                                                                            </>
                                                                        )}

                                                                        {/* CANCEL PRODUCT BUTTON */}

                                                                        {canCancelItem && (
                                                                            <button
                                                                                type="button"
                                                                                className="orders-danger-btn"
                                                                                onClick={() => openCancelModal(item)}
                                                                                disabled={statusLoading || cancellationLoading}
                                                                            >
                                                                                Cancel Product
                                                                            </button>
                                                                        )}

                                                                        {/* NO ACTION */}

                                                                        {!canUpdateItem && !canCancelItem && (
                                                                            <span className="orders-muted">
                                                                                No action
                                                                            </span>
                                                                        )}

                                                                    </div>
                                                                </td>

                                            </tr>

                                        );

                                    })

                                ) : (

                                    <tr>

                                        <td
                                            colSpan="8"
                                            className="orders-table-message"
                                        >
                                            No products found.
                                        </td>

                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>


                


                    {statusLoading && (

                        <p className="orders-muted">
                            Updating product status...
                        </p>

                    )}

                </section>


                {/* =================================
                    AMOUNT SUMMARY
                ================================= */}

                <section className="orders-detail-section">

                    <h3>Amount Summary</h3>

                    <div className="orders-amount-summary">

                        <div>
                            <span>Subtotal</span>

                            <strong>
                                {formatCurrency(selectedOrder.subtotal_amount)}
                            </strong>
                        </div>


                        <div>
                            <span>Shipping Fee</span>

                            <strong>
                                {formatCurrency(selectedOrder.shipping_fee)}
                            </strong>
                        </div>


                        <div>
                            <span>Discount</span>

                            <strong>
                                - {formatCurrency(selectedOrder.discount_amount)}
                            </strong>
                        </div>


                        <div>
                            <span>Coupon Discount</span>

                            <strong>
                                - {formatCurrency(selectedOrder.coupon_discount_amount)}
                            </strong>
                        </div>


                        <div>
                            <span>Wallet Deduction</span>

                            <strong>
                                - {formatCurrency(selectedOrder.wallet_deduction)}
                            </strong>
                        </div>


                        <div className="orders-grand-total">

                            <span>Total Amount</span>

                            <strong>
                                {formatCurrency(selectedOrder.total_amount)}
                            </strong>

                        </div>

                    </div>

                </section>


             



            </div>


            {/* =================================
                CANCELLATION MODAL
            ================================= */}

            {showCancelModal &&  (

                <div
                    className="orders-modal-overlay orders-small-overlay"
                    onClick={() => {
                        if (!cancellationLoading) {
                            setShowCancelModal(false);
                        }
                    }}
                >

                    <form
                        className="orders-modal orders-action-modal"
                        onClick={(e) => e.stopPropagation()}
                        onSubmit={handleCancelOrder}
                    >


                        {/* MODAL HEADER */}

                        <div className="orders-modal-header">

                            <div>

                                <h2>Cancel Product</h2>

                                <p>
                                    {selectedOrder.order_number}
                                </p>

                            </div>


                            <button
                                type="button"
                                className="orders-modal-close"
                                onClick={() => {
                                if (!cancellationLoading) {
                                    setShowCancelModal(false);
                                    setCancelItemId("");
                                    setCancelReason("");
                                }
                            }}
                                disabled={cancellationLoading}
                            >
                                ×
                            </button>

                        </div>


                        {/* WARNING */}

                        <div className="orders-warning">

                            Only the selected product will be cancelled.

                            Its stock will be restored.

                            This action cannot be undone.

                        </div>


                        {/* SELECTED PRODUCT */}

                        <div className="orders-field">

                            <label>
                                Selected Product
                            </label>

                            {selectedCancelItem ? (

                                <div className="orders-selected-cancel-item">

                                    <strong>
                                        {selectedCancelItem.product_name}
                                    </strong>

                                    <p>
                                        Size:{" "}
                                        {selectedCancelItem.product_size_value
                                            ? `${selectedCancelItem.product_size_value} ml`
                                            : "N/A"}
                                    </p>

                                    <p>
                                        Quantity: {selectedCancelItem.quantity}
                                    </p>

                                    <p>
                                        Current Status: {selectedCancelItem.status}
                                    </p>

                                </div>

                            ) : (

                                <p className="orders-muted">
                                    Selected product is not available for cancellation.
                                </p>

                            )}

                        </div>


                        {/* CANCELLATION REASON */}

                        <div className="orders-field">

                            <label>
                                Cancellation Reason *
                            </label>


                            <textarea
                                value={cancelReason}
                                onChange={(e) =>
                                    setCancelReason(e.target.value)
                                }
                                placeholder="Enter the reason for cancellation..."
                                rows="4"
                                required
                                minLength="3"
                            />

                        </div>


                        {/* ERROR */}

                        {cancellationError && (

                            <div className="orders-error">

                                {getErrorMessage(
                                    cancellationError,
                                    "Unable to cancel this product."
                                )}

                            </div>

                        )}


                        {/* MODAL ACTIONS */}

                        <div className="orders-modal-actions">

                            <button
                                type="button"
                                className="orders-secondary-btn"
                                onClick={() => setShowCancelModal(false)}
                                disabled={cancellationLoading}
                            >
                                Go Back
                            </button>


                            <button
                                type="submit"
                                className="orders-danger-btn"
                                disabled={
                                    cancellationLoading ||
                                    !selectedCancelItem ||
                                    cancelReason.trim().length < 3
                                }
                            >

                                {cancellationLoading
                                    ? "Cancelling..."
                                    : "Confirm Product Cancellation"}

                            </button>

                        </div>


                    </form>

                </div>

            )}

        </div>

    );

}

export default OrderDetail;



