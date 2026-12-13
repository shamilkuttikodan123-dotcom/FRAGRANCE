
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

import {
    fetchCheckoutDetails,
    retryRazorpayPayment,
    verifyRazorpayPayment,
    updateFailedRazorpayPayment,
} from "../../../features/user/checkoutSlice";

import { fetchCart } from "../../../features/user/cartSlice";

import Loading from "../../../components/Home page/Loading";

import "./RetryPayment.css";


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


function RetryPayment() {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const location = useLocation();

    const {
        checkout,
        loading,
        retryingRazorpayPayment,
        verifyingRazorpayPayment,
    } = useSelector((state) => state.checkout);


    const [message, setMessage] = useState(
        location.state?.message || ""
    );

    const [localError, setLocalError] = useState("");


    // Fetch pending payment details.
    // This also supports page refresh.

    useEffect(() => {

        dispatch(fetchCheckoutDetails());
        dispatch(fetchCart());


    }, [dispatch]);


    const pendingPayment = checkout?.pending_payment || null;

    const order = location.state?.order || pendingPayment || null;


    const formatPrice = (price) => {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(Number(price || 0));

    };


    const handleRetryPayment = async () => {

        if (
            retryingRazorpayPayment ||
            verifyingRazorpayPayment
        ) {
            return;
        }

        setLocalError("");
        setMessage("");

        try {

            if (!order?.order_id) {

                throw new Error(
                    "Pending order details are unavailable. Please refresh the page."
                );

            }

            // 1. Load Razorpay script

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {

                throw new Error(
                    "Unable to load Razorpay. Please try again."
                );

            }

            // 2. Get existing Razorpay order details

            const razorpayOrder = await dispatch(
                retryRazorpayPayment(order.order_id)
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
                                new Error(
                                    "Payment window was closed. You can retry again."
                                )
                            );

                        },

                    },

                };


                const razorpay = new window.Razorpay(options);


                // Genuine payment failure only

                razorpay.on("payment.failed", async function (response) {

                    try {

                        const paymentId =
                            response.error?.metadata?.payment_id;

                        if (paymentId) {

                            await dispatch(
                                updateFailedRazorpayPayment({

                                    order_id: order.order_id,

                                    razorpay_order_id:
                                        razorpayOrder.razorpay_order_id,

                                    razorpay_payment_id: paymentId,

                                })
                            ).unwrap();

                        }

                    } catch (error) {

                        console.error(
                            "Payment failure update error:",
                            error
                        );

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


            // 4. Verify payment with backend

            const verifiedOrder = await dispatch(
                verifyRazorpayPayment({

                    order_id: order.order_id,

                    razorpay_order_id:
                        paymentResponse.razorpay_order_id,

                    razorpay_payment_id:
                        paymentResponse.razorpay_payment_id,

                    razorpay_signature:
                        paymentResponse.razorpay_signature,

                })
            ).unwrap();


            // 5. Refresh cart after successful verification

            await dispatch(fetchCart());


            // 6. Navigate to success page

            navigate("/checkout/order-success", {
                replace: true,
                state: {
                    order: {
                        ...verifiedOrder,
                        payment_method: order.payment_method || "RAZORPAY",
                    },
                },
            });

        } catch (error) {

            console.error("Retry payment error:", error);

            setMessage(
                typeof error === "string"
                    ? error
                    : error?.message ||
                      "Payment could not be completed. Please try again."
            );

            // Refresh pending payment status

            await dispatch(fetchCheckoutDetails());

        }

    };

    if (loading && !checkout && !location.state?.order) {
        return <Loading />;
    }


    if (!order) {

        return (

            <div className="retry-payment-page">

                <div className="retry-payment-card">

                    <h2>No Pending Payment Found</h2>

                    <p>
                        There is no pending payment available for retry.
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate("/cart")}
                    >
                        Go to Cart
                    </button>

                </div>

            </div>

        );

    }


    const amountInRupees =
        order.amount != null
            ? Number(order.amount) / 100
            : Number(order.total_amount || 0);

    return (

        <div className="retry-payment-page">

            <div className="retry-payment-card">

                <div className="retry-payment-icon">
                    !
                </div>

                <p className="retry-payment-eyebrow">
                    FRAGRANCE
                </p>

                <h1>Payment Not Completed</h1>

                <p className="retry-payment-description">
                    Your order is waiting for payment.
                    Complete the payment to confirm your order.
                </p>


                <div className="retry-payment-details">

                    <div>
                        <span>Order Number</span>

                        <strong>
                            {order.order_number || "—"}
                        </strong>
                    </div>

                    <div>
                        <span>Amount</span>

                        <strong>
                            {formatPrice(amountInRupees)}
                        </strong>
                    </div>

                    <div>
                        <span>Payment Status</span>

                        <strong>
                            {order.payment_status}
                        </strong>
                    </div>

                </div>


                {message && (

                    <div className="retry-payment-message">
                        {message}
                    </div>

                )}


                {localError && (

                    <div className="retry-payment-message">
                        {localError}
                    </div>

                )}


                <button
                    type="button"
                    className="retry-payment-button"
                    onClick={handleRetryPayment}
                    disabled={
                        retryingRazorpayPayment ||
                        verifyingRazorpayPayment
                    }
                >

                    {retryingRazorpayPayment
                        ? "Preparing Payment..."
                        : verifyingRazorpayPayment
                            ? "Verifying Payment..."
                            : "Retry Payment"}

                </button>


                <button
                    type="button"
                    className="retry-payment-back"
                    onClick={() => navigate("/my-orders", { replace: true })}
                    disabled={
                        retryingRazorpayPayment ||
                        verifyingRazorpayPayment
                    }
                >
                    Back to Order
                </button>

            </div>

        </div>

    );

}


export default RetryPayment;
