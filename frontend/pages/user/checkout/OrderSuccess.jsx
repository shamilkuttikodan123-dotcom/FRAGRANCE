
import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./OrderSuccess.css";

function OrderSuccess() {
    const navigate = useNavigate();
    const location = useLocation();

    // Get order details passed from Checkout page
    const response = location.state?.order;

    // Handle common API response structures
    const order =
        response?.data?.order ||
        response?.data ||
        response?.order ||
        response ||
        {};


        console.log("ORDER SUCCESS DATA:", order);
        console.log("PAYMENT METHOD:", order?.payment_method);

    const orderNumber = order?.order_number || "Your order is confirmed";
    const orderId = order?.id;
    const totalAmount = order?.total_amount ?? order?.total ?? null;

    const formatPrice = (price) => {
        if (price === null || price === undefined) return null;

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(price));
    };

    const handleViewOrder = () => {
        if (orderId) {
            navigate(`/my-orders/${orderId}`);
        } else {
            navigate("/my-orders/");
        }
    };

    const handleContinueShopping = () => {
        navigate("/");
    };

    return (
        <div className="order-success-page">
            <div className="order-success-card">

                {/* Success Illustration */}
                <div className="success-illustration">
                    <div className="success-circle">
                        <svg
                            viewBox="0 0 100 100"
                            className="success-check-icon"
                            aria-hidden="true"
                        >
                            <circle
                                cx="50"
                                cy="50"
                                r="42"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                            />
                            <path
                                d="M29 51 L43 65 L72 35"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </div>

                    <span className="success-sparkle sparkle-one">✦</span>
                    <span className="success-sparkle sparkle-two">✧</span>
                    <span className="success-sparkle sparkle-three">✦</span>
                </div>

                {/* Thank You Message */}
                <div className="success-content">
                    <span className="success-eyebrow">
                        ORDER CONFIRMED
                    </span>

                    <h1>
                        Thank You for <span>Your Order!</span>
                    </h1>

                    <p className="success-description">
                        Your order has been placed successfully.
                        We appreciate your trust in FRAGRANCE.
                        Get ready to discover your signature scent!
                    </p>
                </div>

                {/* Order Information */}
                <div className="success-order-info">
                    <div className="success-info-item">
                        <span>Order Number</span>
                        <strong>{orderNumber}</strong>
                    </div>

                    {totalAmount !== null && (
                        <div className="success-info-item">
                            <span>Order Total</span>
                            <strong>{formatPrice(totalAmount)}</strong>
                        </div>
                    )}

                    <div className="success-info-item">
                        <span>Payment Method</span>
                        <strong>
                            {order?.payment_method || "Cash on Delivery"}
                        </strong>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="success-actions">
                    <button
                        type="button"
                        className="success-primary-btn"
                        onClick={handleViewOrder}
                    >
                        View Order Details
                        <span>→</span>
                    </button>

                    <button
                        type="button"
                        className="success-secondary-btn"
                        onClick={handleContinueShopping}
                    >
                        Continue Shopping
                    </button>
                </div>

                <p className="success-footer-note">
                    Thank you for choosing <strong>FRAGRANCE</strong>.
                    Your journey to a beautiful scent starts here.
                </p>

            </div>
        </div>
    );
}

export default OrderSuccess;
