
import React, { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchCheckoutDetails,
    placeOrder,
    payWithWallet,
    createRazorpayOrder,
    verifyRazorpayPayment,
    clearCheckoutError,
    updateFailedRazorpayPayment,
    clearPlaceOrderError,
    applyCoupon,
    removeAppliedCoupon,
    clearCouponApplyError,
    clearCouponRemoveError,
    
} from "../../../features/user/checkoutSlice";
import AvailableCouponsModal from "./AvailableCouponsModal";
import {
    fetchUserCoupons,
    clearCouponError,
} from "../../../features/user/couponSlice";
import { fetchWallet } from "../../../features/user/walletSlice";
import { fetchCart } from "../../../features/user/cartSlice";
import { addAddress } from "../../../features/user/addressSlice";
import CheckoutAddressModal from "./CheckoutAddressModal";
import Loading from "../../../components/Home page/Loading";
import "./Checkout.css";

// =========================================
// EMPTY ADDRESS FORM
// =========================================

const emptyAddress = {
    full_name: "",
    address_nickname: "",
    phone_number: "",
    street_address: "",
    city: "",
    postal_code: "",
    country: "India",
};


// =========================================
// GENERATE IDEMPOTENCY KEY
// =========================================

const generateIdempotencyKey = () => {

    if (window.crypto?.randomUUID) {
        return window.crypto.randomUUID();
    }

    // Fallback UUID generator
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(
        /[xy]/g,
        (character) => {
            const random = Math.floor(Math.random() * 16);

            const value =
                character === "x"
                    ? random
                    : (random & 0x3) | 0x8;

            return value.toString(16);
        }
    );
};


//browser load razorpya js files (sdk load)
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
// CHECKOUT COMPONENT
// =========================================

function Checkout() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    // =========================================
    // REDUX STATE
    // =========================================

    const {
        checkout,
        loading,
        placingOrder,
        creatingRazorpayOrder,
        verifyingRazorpayPayment,
        payingWithWallet,
        walletPaymentError,
        error,
        placeOrderError,
        razorpayOrderError,
        razorpayVerificationError,
        applyingCoupon,
        couponApplyError,
        removingCoupon,
        couponRemoveError,
    } = useSelector((state) => state.checkout);


    const {
    coupons,
    loading: couponsLoading,
    error: couponsError,
} = useSelector((state) => state.userCoupons);


    const {
    wallet,
    loading: walletLoading,
    error: walletError,
} = useSelector((state) => state.wallet);
    // =========================================
    // LOCAL STATE
    // =========================================

    const [selectedAddress, setSelectedAddress] = useState("");

    const [addressForm, setAddressForm] = useState(emptyAddress);

    const [addressValidationError, setAddressValidationError] = useState("");

    // Add Address Modal State
    const [showAddressModal, setShowAddressModal] = useState(false);

    const [savingAddress, setSavingAddress] = useState(false);

    const [addressModalErrors, setAddressModalErrors] = useState({});

    // Order Confirmation Modal
    const [showOrderConfirmModal, setShowOrderConfirmModal] = useState(false);


    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [razorpayMessage, setRazorpayMessage] = useState("");

    const [couponCode, setCouponCode] = useState("");

    const [showCouponsModal, setShowCouponsModal] = useState(false);

    const [copiedCode, setCopiedCode] = useState("");


    // =========================================
    // IDEMPOTENCY KEYS
    // =========================================

    const idempotencyKeysRef = useRef({
        COD: null,
        RAZORPAY: null,
        WALLET: null,
    });

    // =========================================
    // CHECKOUT DATA
    // =========================================

    const addresses = checkout?.addresses || [];

    const items = checkout?.items || [];

    const hasUnavailableItems =
        checkout?.has_unavailable_items ?? false;


    const appliedCouponCode =
    checkout?.applied_coupon_code || "";

    const couponDiscount = Number(
        checkout?.coupon_discount_amount ??
        checkout?.coupon_discount ??
        0
    );

    // =========================================
    // FETCH CHECKOUT DETAILS
    // =========================================


    const getProductStockErrors = (item) => {

    const stockErrors = placeOrderError?.stock_errors || [];

    const productId = item.product?.id;

    return stockErrors
        .filter((error) =>
            String(error.product_id) === String(productId)
        )
        .map((error) => error.message);
};

    // useEffect(() => {

    //     dispatch(fetchCheckoutDetails());
    //     dispatch(fetchWallet());

    // }, [dispatch]);


    //new code
useEffect(() => {

    const loadCheckout = async () => {

        try {

            const result = await dispatch(
                fetchCheckoutDetails()
            ).unwrap();

            const pendingPayment =
                result?.pending_payment;

            const savedOrderId = sessionStorage.getItem(
                "fragrance_pending_razorpay_order"
            );

            // Redirect only if this browser session
            // previously initiated this Razorpay order.

            if (
                savedOrderId &&
                pendingPayment?.order_id &&
                String(savedOrderId) ===
                    String(pendingPayment.order_id)
            ) {

                    sessionStorage.removeItem(
                    "fragrance_pending_razorpay_order"
                );

                navigate("/checkout/retry-payment", {
                    replace: true,
                    state: {
                        order: pendingPayment,
                        message:
                            "You have an incomplete payment. Please retry your payment."
                    }
                });

                return;
            }

        } catch (error) {

            console.error(
                "Checkout loading error:",
                error
            );

        }

    };

    loadCheckout();

    dispatch(fetchWallet());

}, [dispatch, navigate]);


    // =========================================
    // CONVERT SAVED ADDRESS TO FORM DATA
    // =========================================

    const getAddressFormData = (address) => {

        return {
            full_name: address.full_name || "",
            address_nickname: address.address_nickname || "",
            phone_number: address.phone_number || "",
            street_address: address.street_address || "",
            city: address.city || "",
            postal_code: address.postal_code || "",
            country: address.country || "India",
        };

    };

    // =========================================
    // AUTOMATICALLY SELECT DEFAULT ADDRESS
    // =========================================

    useEffect(() => {

        if (!checkout) {
            return;
        }

        if (addresses.length === 0) {

            setSelectedAddress("");
            setAddressForm(emptyAddress);

            return;
        }

        const currentAddress = addresses.find(
            (address) => String(address.id) === String(selectedAddress)
        );

        // Keep current selection and edited values
        if (currentAddress) {
            return;
        }

        const defaultAddress = addresses.find(
            (address) => address.is_default
        );

        const addressToSelect = defaultAddress || addresses[0];

        setSelectedAddress(String(addressToSelect.id));

        setAddressForm(getAddressFormData(addressToSelect));

    }, [checkout, selectedAddress]);

    // =========================================
    // FORMAT PRICE
    // =========================================

    const formatPrice = (price) => {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(Number(price || 0));

    };


    const walletBalance = Number(wallet?.balance || 0);

    const orderTotal = Number(checkout?.total_amount || 0);

    const walletDeduction =
        paymentMethod === "WALLET" && wallet?.is_active
            ? Math.min(walletBalance, orderTotal)
            : 0;

    const amountPayable = orderTotal - walletDeduction;

    const hasSufficientWalletBalance =
        wallet?.is_active &&
        walletBalance >= orderTotal;

    // =========================================
    // HANDLE SAVED ADDRESS SELECTION
    // =========================================

    const handleAddressChange = (event) => {

        const addressId = event.target.value;

        setSelectedAddress(addressId);

        const selected = addresses.find(
            (address) => String(address.id) === String(addressId)
        );

        if (selected) {

            setAddressForm(getAddressFormData(selected));

        } else {

            setAddressForm(emptyAddress);

        }

        setAddressValidationError("");

        dispatch(clearPlaceOrderError());

    };

    // =========================================
    // HANDLE ADDRESS INPUT CHANGE
    // =========================================

    const handleAddressInputChange = (event) => {

        const { name, value } = event.target;

        setAddressForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setAddressValidationError("");

        dispatch(clearPlaceOrderError());

    };

    // =========================================
    // OPEN ADD ADDRESS MODAL
    // =========================================

    const handleOpenAddressModal = () => {

        setAddressModalErrors({});

        setShowAddressModal(true);

    };

    // =========================================
    // CLOSE ADD ADDRESS MODAL
    // =========================================

    const handleCloseAddressModal = () => {

        if (savingAddress) {
            return;
        }

        setShowAddressModal(false);

        setAddressModalErrors({});

    };

    // =========================================
    // ADD NEW ADDRESS
    // USING EXISTING ADDRESS BOOK THUNK
    // =========================================

    const handleAddAddress = async (formData) => {

        if (savingAddress) {
            return;
        }

        setSavingAddress(true);

        setAddressModalErrors({});

        try {

            // Use the same Address Book addAddress thunk
            const result = await dispatch(
                addAddress(formData)
            );

            // =====================================
            // SUCCESS
            // =====================================

            if (addAddress.fulfilled.match(result)) {

                // Get newly created address from response
                const savedAddress =
                    result.payload?.data?.address ||
                    result.payload?.data ||
                    result.payload?.address ||
                    result.payload;

                // Close modal
                setShowAddressModal(false);

                setAddressModalErrors({});

                // Refresh checkout details
                const refreshResult = await dispatch(
                    fetchCheckoutDetails()
                );

                // Select newly added address
                if (
                    savedAddress?.id &&
                    fetchCheckoutDetails.fulfilled.match(refreshResult)
                ) {

                    setSelectedAddress(String(savedAddress.id));

                    setAddressForm(
                        getAddressFormData(savedAddress)
                    );

                }

            }

            // =====================================
            // ERROR
            // =====================================

            else {

                const errorData = result.payload;

                if (
                    errorData &&
                    typeof errorData === "object" &&
                    !Array.isArray(errorData)
                ) {

                    setAddressModalErrors(errorData);

                } else {

                    setAddressModalErrors({
                        detail: String(
                            errorData || "Unable to save address."
                        ),
                    });

                }

            }

        } catch (error) {

            setAddressModalErrors({
                detail: "Something went wrong. Please try again.",
            });

        } finally {

            setSavingAddress(false);

        }

    };

    // =========================================
    // VALIDATE ADDRESS FORM
    // =========================================

    const validateAddress = () => {

        const requiredFields = [
            ["full_name", "Full name"],
            ["phone_number", "Phone number"],
            ["street_address", "Street address"],
            ["city", "City"],
            ["postal_code", "Postal code"],
            ["country", "Country"],
        ];

        for (const [field, label] of requiredFields) {

            if (!String(addressForm[field] || "").trim()) {

                setAddressValidationError(
                    `${label} is required.`
                );

                return false;

            }

        }

        return true;

    };

// =========================================
// OPEN ORDER CONFIRMATION MODAL
// =========================================

const handlePlaceOrder = () => {

       

    if (
        placingOrder ||
        payingWithWallet ||
        creatingRazorpayOrder ||
        verifyingRazorpayPayment
    ) {
        return;
    }

    if (items.length === 0) return;

    if (hasUnavailableItems) return;

    dispatch(clearPlaceOrderError());

    if (!validateAddress()) {
        return;
    }

    setShowOrderConfirmModal(true);
};










// =========================================
// OPEN RAZORPAY PAYMENT POPUP
// =========================================

const openRazorpayCheckout = (razorpayOrder, orderData,dispatch) => {

    return new Promise((resolve, reject) => {

        const razorpayOrderId = razorpayOrder.razorpay_order_id;

        const razorpayKey = razorpayOrder.razorpay_key_id;

        if (!razorpayOrderId || !razorpayKey) {

            reject(
                new Error("Razorpay order details are missing.")
            );

            return;

        }

        const options = {

            key: razorpayKey,

            amount: razorpayOrder.amount,

            currency: razorpayOrder.currency || "INR",

            name: "FRAGRANCE",

            description: "Purchase Payment",

            order_id: razorpayOrderId,

            prefill: {
                name: orderData.shipping_address.full_name,
                contact: orderData.shipping_address.phone_number,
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
                            "Payment window was closed. Please retry your payment."
                        )
                    );

                },

            },

        };

        const razorpay = new window.Razorpay(options);

            
    razorpay.on("payment.failed", async function (response) {

        try {



            const paymentId = response.error?.metadata?.payment_id;


            const failedOrderId = orderData.order_id;

            const failedRazorpayOrderId = razorpayOrderId;

            if (paymentId && failedOrderId && failedRazorpayOrderId) {

                await dispatch(
                    updateFailedRazorpayPayment({
                        order_id: failedOrderId,
                        razorpay_order_id: failedRazorpayOrderId,
                        razorpay_payment_id: paymentId
                    })
                ).unwrap();


            }

        } catch (error) {

            console.error(
                "Failed payment status update error:",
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

    };



const handleOpenCoupons = () => {
    dispatch(clearCouponError());
    setShowCouponsModal(true);
    dispatch(fetchUserCoupons());
};

const handleApplyCoupon = async (code = couponCode) => {
    const trimmedCode = code.trim();

    if (!trimmedCode || applyingCoupon || removingCoupon) {
        return;
    }

    try {
        await dispatch(applyCoupon(trimmedCode)).unwrap();

        setCouponCode("");
        setShowCouponsModal(false);

        dispatch(clearCouponApplyError());
    } catch (error) {
        console.error("Coupon apply error:", error);
    }
};

const handleRemoveCoupon = async () => {
    if (removingCoupon || applyingCoupon) {
        return;
    }

    try {
        await dispatch(removeAppliedCoupon()).unwrap();

        setCouponCode("");
        dispatch(clearCouponRemoveError());
    } catch (error) {
        console.error("Coupon remove error:", error);
    }
};

const handleCopyCoupon = async (code) => {
    try {
        await navigator.clipboard.writeText(code);
        setCopiedCode(code);

        setCouponCode(code);

        setTimeout(() => {
            setCopiedCode("");
        }, 2000);
    } catch (error) {
        console.error("Unable to copy coupon:", error);
    }
};


// =========================================
// CONFIRM AND PLACE ORDER
// =========================================

const handleConfirmOrder = async () => {

    if (
        placingOrder ||
        creatingRazorpayOrder ||
        verifyingRazorpayPayment
    ) {
        return;
    }



    // Get existing key or generate a new key for this attempt

    let idempotencyKey =
        idempotencyKeysRef.current[paymentMethod];

    if (!idempotencyKey) {

        idempotencyKey = generateIdempotencyKey();

        idempotencyKeysRef.current[paymentMethod] =
            idempotencyKey;

    }

    const orderData = {

        idempotencyKey,

        payment_method: paymentMethod,

        shipping_address: {
            full_name: addressForm.full_name.trim(),

            address_nickname:
                addressForm.address_nickname.trim(),

            phone_number:
                addressForm.phone_number.trim(),

            street_address:
                addressForm.street_address.trim(),

            city:
                addressForm.city.trim(),

            postal_code:
                addressForm.postal_code.trim(),

            country:
                addressForm.country.trim(),
        },

    };

    setRazorpayMessage("");

    // =====================================
    // COD PAYMENT
    // =====================================

    if (paymentMethod === "COD") {

        try {

            const result = await dispatch(
                placeOrder(orderData)
            ).unwrap();

            // Order successfully created
            idempotencyKeysRef.current.COD = null;

            await dispatch(fetchCart());

            setShowOrderConfirmModal(false);

            navigate("/checkout/order-success", {
                replace: true,
                state: {
                    order: {
                        ...result,
                        payment_method: paymentMethod,
                    },
                },
            });

        } catch (error) {

            await dispatch(fetchCheckoutDetails());

        }

        return;
    }


    // =====================================
    // WALLET PAYMENT
    // =====================================

    if (paymentMethod === "WALLET") {

        try {

            const result = await dispatch(
                payWithWallet(orderData)
            ).unwrap();

            // Payment successful
            idempotencyKeysRef.current.WALLET = null;

            // Refresh cart
            await dispatch(fetchCart());

            // Close confirmation modal
            setShowOrderConfirmModal(false);

            // Navigate to success page
            navigate("/checkout/order-success", {
                replace: true,
                state: {
                    order: {
                        ...result,
                        payment_method: "WALLET",
                    },
                },
            });

        } catch (error) {

            console.error("Wallet payment error:", error);

            await dispatch(fetchCheckoutDetails());

        }

        return;
    }

    // =====================================
    // RAZORPAY PAYMENT
    // =====================================

    if (paymentMethod === "RAZORPAY") {

        // Keep this outside try.
        // So catch block can access the created order.

        let createdRazorpayOrder = null;

        try {

            // 1. Load Razorpay script

            const scriptLoaded = await loadRazorpayScript();

            if (!scriptLoaded) {

                throw new Error(
                    "Unable to load Razorpay. Please try again."
                );

            }

            // 2. Create order in backend

            createdRazorpayOrder = await dispatch(
                createRazorpayOrder(orderData)
            ).unwrap();


            //new code
            sessionStorage.setItem(
    "fragrance_pending_razorpay_order",
    String(createdRazorpayOrder.order_id)
);

            orderData.order_id = createdRazorpayOrder.order_id;

            // 3. Close confirmation modal

            setShowOrderConfirmModal(false);

            // 4. Open Razorpay popup

            const paymentResponse = await openRazorpayCheckout(
                createdRazorpayOrder,
                orderData,
                dispatch
            );

            // 5. Verify payment

            const verifiedOrder = await dispatch(
                verifyRazorpayPayment({

                    order_id: createdRazorpayOrder.order_id,

                    razorpay_order_id:
                        paymentResponse.razorpay_order_id,

                    razorpay_payment_id:
                        paymentResponse.razorpay_payment_id,

                    razorpay_signature:
                        paymentResponse.razorpay_signature,

                })
            ).unwrap();

            // Payment successfully verified
            idempotencyKeysRef.current.RAZORPAY = null;


            //new code
            sessionStorage.removeItem(
    "fragrance_pending_razorpay_order"
);


            // 6. Refresh cart
            await dispatch(fetchCart());

            // 7. Navigate after successful verification only

            navigate("/checkout/order-success", {
                replace: true,
                state: {
                    order: {
                        ...verifiedOrder,
                        payment_method: paymentMethod,
                    },
                },
            });
        } catch (error) {

            console.error("Razorpay payment error:", error);

            // If order was created, go to Retry Payment page.
            // If order was not created, stay in Checkout.

            if (createdRazorpayOrder?.order_id) {
                 sessionStorage.removeItem(
            "fragrance_pending_razorpay_order"
        );

                navigate("/checkout/retry-payment", {

                    replace: true,

                    state: {

                         order: {
                            ...createdRazorpayOrder,
                            payment_method: paymentMethod,
                        },

                        message:
                            typeof error === "string"
                                ? error
                                : error?.message ||
                                  "Payment could not be completed. Please retry.",

                    },

                });

            } else {

                setRazorpayMessage(
                    typeof error === "string"
                        ? error
                        : error?.message ||
                          "Unable to create payment. Please try again."
                );

            }

        }

    }

};




      

    // =========================================
    // LOADING
    // =========================================

    if (loading) {

        return (

          <Loading/>
        );

    }

    // =========================================
    // CHECKOUT FETCH ERROR
    // =========================================

    if (error) {

        return (

            <div className="checkout-error-page">

                <h2>Unable to Load Checkout</h2>

                <p>{error}</p>

                <button
                    type="button"
                    onClick={() => navigate("/cart")}
                    className="checkout-secondary-btn"
                >
                    Go to Cart
                </button>

                <button
                    type="button"
                    onClick={() => {

                        dispatch(clearCheckoutError());

                        dispatch(fetchCheckoutDetails());

                    }}
                    className="checkout-primary-btn"
                >
                    Try Again
                </button>

            </div>

        );

    }

    // =========================================
    // RETURN UI
    // =========================================

    return (

        <div className="checkout-page">

            <div className="checkout-container">


                {/* =========================================
                    CHECKOUT BREADCRUMB
                ========================================= */}

                <div className="checkout-breadcrumb">

                    <span onClick={() => navigate("/")}>
                         Home
                    </span>

                    <span className="breadcrumb-separator">/</span>

                    <span onClick={() => navigate("/cart")}>
                        Cart
                    </span>

                    <span className="breadcrumb-separator">/</span>

                    <span className="breadcrumb-active">
                        Checkout
                    </span>

                </div>

                {/* =================================
                    PAGE HEADER
                ================================= */}

                <div className="checkout-header">

                    <div>

                        <p className="checkout-eyebrow">
                            FRAGRANCE
                        </p>

                        <h1>Checkout</h1>

                        <p>
                            Review your order and complete your purchase.
                        </p>

                    </div>

                    <button
                        type="button"
                        className="checkout-back-btn"
                        onClick={() => navigate("/cart")}
                    >
                        ← Back to Cart
                    </button>

                </div>

                <div className="checkout-layout">

                    {/* =================================
                        LEFT SECTION
                    ================================= */}

                    <div className="checkout-main">

                        {/* =================================
                            DELIVERY ADDRESS
                        ================================= */}

                        <section className="checkout-section">

                            <div className="checkout-section-heading">

                                <div>

                                    <span className="checkout-step">
                                        01
                                    </span>

                                    <h2>Delivery Address</h2>

                                </div>

                            </div>

                            {/* SAVED ADDRESS SELECTOR */}

                            <div className="checkout-address-selector">

                                <div className="checkout-address-selector-header">

                                    {addresses.length > 0 && (

                                        <label htmlFor="saved-address">
                                            Select a saved address
                                        </label>

                                    )}

                                    <button
                                        type="button"
                                        className="checkout-add-address-btn"
                                        onClick={handleOpenAddressModal}
                                    >
                                        + Add New Address
                                    </button>

                                </div>

                                {addresses.length > 0 && (

                                    <select
                                        id="saved-address"
                                        value={selectedAddress}
                                        onChange={handleAddressChange}
                                    >

                                        {addresses.map((address) => (

                                            <option
                                                key={address.id}
                                                value={String(address.id)}
                                            >

                                                {address.address_nickname ||
                                                    address.full_name ||
                                                    "Saved Address"}

                                                {address.is_default
                                                    ? " (Default)"
                                                    : ""}

                                            </option>

                                        ))}

                                    </select>

                                )}

                            </div>

                            {/* ADDRESS FORM */}

                            <div className="checkout-address-form">

                                <div className="checkout-address-form-heading">

                                    <h3>
                                        {addresses.length > 0
                                            ? "Edit Delivery Details"
                                            : "Enter Delivery Details"}
                                    </h3>

                                    <p>
                                        These details will be used only for this order.
                                    </p>

                                </div>

                                <div className="checkout-form-grid">

                                    {/* FULL NAME */}

                                    <div className="checkout-form-group">

                                        <label htmlFor="full_name">
                                            Full Name *
                                        </label>

                                        <input
                                            type="text"
                                            id="full_name"
                                            name="full_name"
                                            value={addressForm.full_name}
                                            onChange={handleAddressInputChange}
                                            placeholder="Enter full name"
                                            autoComplete="name"
                                        />

                                    </div>

                                    {/* ADDRESS NICKNAME */}

                                    <div className="checkout-form-group">

                                        <label htmlFor="address_nickname">
                                            Address Nickname
                                        </label>

                                        <input
                                            type="text"
                                            id="address_nickname"
                                            name="address_nickname"
                                            value={addressForm.address_nickname}
                                            onChange={handleAddressInputChange}
                                            placeholder="Home, Work, etc."
                                        />

                                    </div>

                                    {/* PHONE NUMBER */}

                                    <div className="checkout-form-group">

                                        <label htmlFor="phone_number">
                                            Phone Number *
                                        </label>

                                        <input
                                            type="tel"
                                            id="phone_number"
                                            name="phone_number"
                                            value={addressForm.phone_number}
                                            onChange={handleAddressInputChange}
                                            placeholder="Enter phone number"
                                            autoComplete="tel"
                                        />

                                    </div>

                                    {/* STREET ADDRESS */}

                                    <div className="checkout-form-group checkout-form-full">

                                        <label htmlFor="street_address">
                                            Street Address *
                                        </label>

                                        <textarea
                                            id="street_address"
                                            name="street_address"
                                            value={addressForm.street_address}
                                            onChange={handleAddressInputChange}
                                            placeholder="House name, street, area"
                                            rows="3"
                                            autoComplete="street-address"
                                        />

                                    </div>

                                    {/* CITY */}

                                    <div className="checkout-form-group">

                                        <label htmlFor="city">
                                            City *
                                        </label>

                                        <input
                                            type="text"
                                            id="city"
                                            name="city"
                                            value={addressForm.city}
                                            onChange={handleAddressInputChange}
                                            placeholder="Enter city"
                                            autoComplete="address-level2"
                                        />

                                    </div>

                                    {/* POSTAL CODE */}

                                    <div className="checkout-form-group">

                                        <label htmlFor="postal_code">
                                            Postal Code *
                                        </label>

                                        <input
                                            type="text"
                                            id="postal_code"
                                            name="postal_code"
                                            value={addressForm.postal_code}
                                            onChange={handleAddressInputChange}
                                            placeholder="Enter postal code"
                                            autoComplete="postal-code"
                                        />

                                    </div>

                                    {/* COUNTRY */}

                                    <div className="checkout-form-group">

                                        <label htmlFor="country">
                                            Country *
                                        </label>

                                        <input
                                            type="text"
                                            id="country"
                                            name="country"
                                            value={addressForm.country}
                                            onChange={handleAddressInputChange}
                                            placeholder="Enter country"
                                            autoComplete="country-name"
                                        />

                                    </div>

                                </div>

                                {/* ADDRESS VALIDATION ERROR */}

                                {addressValidationError && (

                                    <div className="checkout-order-error">
                                        {addressValidationError}
                                    </div>

                                )}

                            </div>

                        </section>

                        {/* =================================
                            ORDER ITEMS
                        ================================= */}

                        <section className="checkout-section">

                            <div className="checkout-section-heading">

                                <div>

                                    <span className="checkout-step">
                                        02
                                    </span>

                                    <h2>Order Summary</h2>

                                </div>

                                <span className="checkout-item-count">
                                    {items.length} Items
                                </span>

                            </div>

                            {items.length === 0 ? (

                                <div className="checkout-empty-items">

                                    <p>Your cart is empty.</p>

                                    <button
                                        type="button"
                                        className="checkout-primary-btn"
                                        onClick={() => navigate("/")}
                                    >
                                        Continue Shopping
                                    </button>

                                </div>

                            ) : (

                                <div className="checkout-items-list">

                                    {items.map((item) => {

                                        const product = item.product || {};

                                        const unavailable =
                                            item.is_out_of_stock;

                                        const productErrors = getProductStockErrors(item);

                                        const productImage =
                                            product.product_image ||
                                            product.image_url ||
                                            null;

                                        return (

                                            <div
                                                className="checkout-product"
                                                key={item.id}
                                            >

                                                {/* PRODUCT IMAGE */}

                                                <div className="checkout-product-image">

                                                    {productImage ? (

                                                        <img
                                                            src={productImage}
                                                            alt={
                                                                product.product_name ||
                                                                "Product"
                                                            }
                                                            loading="lazy"
                                                        />

                                                    ) : (

                                                        <div className="checkout-no-image">
                                                            No Image
                                                        </div>

                                                    )}

                                                </div>

                                                {/* PRODUCT DETAILS */}

                                                <div className="checkout-product-details">

                                                    <h3>
                                                        {product.product_name ||
                                                            "Unavailable Product"}
                                                    </h3>

                                                    {item.product_size && (

                                                        <p>
                                                            Size: {item.product_size}
                                                        </p>

                                                    )}

                                                    <p>
                                                        Quantity: {item.quantity}
                                                    </p>

                                                    {/* PRODUCT PRICE */}

                                                    <div className="checkout-product-prices">

                                                        <span className="checkout-current-price">
                                                            {formatPrice(item.unit_price)}
                                                        </span>

                                                        {Number(item.original_price) >
                                                            Number(item.unit_price) && (

                                                            <span className="checkout-original-price">
                                                                {formatPrice(item.original_price)}
                                                            </span>

                                                        )}

                                                    </div>

                                                    {/* DISCOUNT */}

                                                    {Number(item.discount_amount) > 0 && (

                                                        <p className="checkout-discount">
                                                            You save{" "}
                                                            {formatPrice(item.discount_amount)}
                                                        </p>

                                                    )}

                                                    {/* STOCK WARNING */}

                                                        {productErrors.length > 0 && (

                                                            <div className="checkout-stock-warning">

                                                                {productErrors.map((message, index) => (

                                                                    <p key={index}>
                                                                        {message}
                                                                    </p>

                                                                ))}

                                                            </div>

                                                        )}

                                                        {unavailable && productErrors.length === 0 && (

                                                            <p className="checkout-stock-warning">
                                                                This product is currently unavailable
                                                                or has insufficient stock.
                                                            </p>

                                                        )}

                                                </div>

                                                {/* ITEM TOTAL */}

                                                <div className="checkout-product-total">

                                                    <span>
                                                        Item Total
                                                    </span>

                                                    <strong>
                                                        {formatPrice(item.item_total)}
                                                    </strong>

                                                </div>

                                            </div>

                                        );

                                    })}

                                </div>

                            )}

                        </section>

                        {/* =================================
                            PAYMENT METHOD
                        ================================= */}

                        <section className="checkout-section">

                            <div className="checkout-section-heading">

                                <div>

                                    <span className="checkout-step">
                                        03
                                    </span>

                                    <h2>Payment Method</h2>

                                </div>

                            </div>

                            <div className="checkout-payment-options">

                                    {/* COD */}

                                    <label
                                        className={`checkout-payment-card ${
                                            paymentMethod === "COD" ? "selected" : ""
                                        }`}
                                    >

                                        <div className="checkout-payment-radio">

                                            <input
                                                type="radio"
                                                name="payment-method"
                                                value="COD"
                                                checked={paymentMethod === "COD"}
                                                onChange={() => setPaymentMethod("COD")}
                                            />

                                        </div>

                                        <div className="checkout-payment-details">

                                            <h3>Cash on Delivery</h3>

                                            <p>
                                                Pay when your order is delivered to you.
                                            </p>

                                        </div>

                                        <span className="checkout-cod-label">
                                            COD
                                        </span>

                                    </label>


                                    {/* RAZORPAY */}

                                    <label
                                        className={`checkout-payment-card ${
                                            paymentMethod === "RAZORPAY" ? "selected" : ""
                                        }`}
                                    >

                                        <div className="checkout-payment-radio">

                                            <input
                                                type="radio"
                                                name="payment-method"
                                                value="RAZORPAY"
                                                checked={paymentMethod === "RAZORPAY"}
                                                onChange={() => setPaymentMethod("RAZORPAY")}
                                            />

                                        </div>

                                        <div className="checkout-payment-details">

                                            <h3>Pay Online</h3>

                                            <p>
                                                Secure payment using Razorpay.
                                            </p>

                                        </div>

                                        <span className="checkout-cod-label">
                                            ONLINE
                                        </span>

                                    </label>


                                        {/* WALLET */}

                                            <label
                                                className={`checkout-payment-card ${
                                                    paymentMethod === "WALLET" ? "selected" : ""
                                                }`}
                                            >
                                                <div className="checkout-payment-radio">
                                                    <input
                                                        type="radio"
                                                        name="payment-method"
                                                        value="WALLET"
                                                        checked={paymentMethod === "WALLET"}
                                                        onChange={() => setPaymentMethod("WALLET")}
                                                        disabled={walletLoading || !wallet?.is_active}
                                                    />
                                                </div>

                                                <div className="checkout-payment-details">
                                                    <h3>Wallet Payment</h3>

                                                    <p>
                                                        Available Balance:{" "}
                                                        {walletLoading
                                                            ? "Loading..."
                                                            : formatPrice(walletBalance)}
                                                    </p>

                                                    {!walletLoading && !hasSufficientWalletBalance && (
                                                        <p className="checkout-stock-warning">
                                                            Insufficient wallet balance.
                                                        </p>
                                                    )}

                                                    {walletError && (
                                                        <p className="checkout-stock-warning">
                                                            Unable to load wallet balance.
                                                        </p>
                                                    )}
                                                </div>

                                                <span className="checkout-cod-label">
                                                    WALLET
                                                </span>
                                            </label>


                                </div>

                        </section>

                    </div>

                    {/* =================================
                        RIGHT SECTION - PRICE DETAILS
                    ================================= */}

                    <aside className="checkout-sidebar">

                        <div className="checkout-price-card">

                            <h2>Price Details</h2>

                            {/* COUPON SECTION */}

                            <div className="checkout-coupon-section">

                                {appliedCouponCode ? (

                                    <div className="checkout-applied-coupon">

                                        <div>
                                            <span>Applied Coupon</span>
                                            <strong>{appliedCouponCode}</strong>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleRemoveCoupon}
                                            disabled={removingCoupon || applyingCoupon}
                                        >
                                            {removingCoupon ? "Removing..." : "Remove"}
                                        </button>

                                    </div>

                                ) : (

                                    <>
                                        <div className="checkout-coupon-input">

                                            <input
                                                type="text"
                                                value={couponCode}
                                                onChange={(event) =>
                                                    setCouponCode(event.target.value.toUpperCase())
                                                }
                                                placeholder="Enter coupon code"
                                            />

                                            <button
                                                type="button"
                                                onClick={() => handleApplyCoupon()}
                                                disabled={
                                                    !couponCode.trim() ||
                                                    applyingCoupon ||
                                                    removingCoupon
                                                }
                                            >
                                                {applyingCoupon ? "Applying..." : "Apply"}
                                            </button>

                                        </div>

                                        <button
                                            type="button"
                                            className="checkout-view-coupons-btn"
                                            onClick={handleOpenCoupons}
                                        >
                                            View Available Coupons
                                        </button>
                                    </>

                                )}

                                {couponApplyError && (
                                    <p className="checkout-coupon-error">
                                        {couponApplyError}
                                    </p>
                                )}

                                {couponRemoveError && (
                                    <p className="checkout-coupon-error">
                                        {couponRemoveError}
                                    </p>
                                )}

                            </div>


                            {/* SUBTOTAL */}

                            <div className="checkout-price-row">

                                <span>Subtotal</span>

                                <span>
                                    {formatPrice(checkout?.subtotal_amount)}
                                </span>

                            </div>

                            {/* DISCOUNT */}

                            <div className="checkout-price-row discount-row">

                                <span>Product Discount</span>

                                <span>
                                    - {formatPrice(checkout?.discount_amount)}
                                </span>

                            </div>

                            <div className="checkout-price-row discount-row">
                                <span>Coupon Discount</span>

                                <span>
                                    - {formatPrice(couponDiscount)}
                                </span>
                            </div>

                                                                
                                    {/* SHIPPING */}
                                    <div className="checkout-price-row">
                                        <span>Shipping Fee</span>

                                        <span className="checkout-free">
                                            {Number(checkout?.shipping_fee || 0) === 0
                                                ? "Free"
                                                : formatPrice(checkout?.shipping_fee)}
                                        </span>
                                    </div>

                                    {/* WALLET */}
                                    <div className="checkout-price-row">
                                        <span>Wallet</span>

                                        <span className={walletDeduction > 0 ? "discount-row" : ""}>
                                            {walletLoading
                                                ? "Loading..."
                                                : walletDeduction > 0
                                                    ? `- ${formatPrice(walletDeduction)}`
                                                    : formatPrice(0)}
                                        </span>
                                    </div>

                                    <div className="checkout-price-divider"></div>

                                    {/* PAYABLE AMOUNT */}
                                    <div className="checkout-total-row">
                                        <span>Payable Amount</span>

                                        <strong>
                                            {formatPrice(amountPayable)}
                                        </strong>
                                    </div>


                            <p className="checkout-tax-note">

                                    {paymentMethod === "COD"
                                        ? "Pay the final amount when your order is delivered."
                                        : paymentMethod === "RAZORPAY"
                                            ? "Complete your payment securely through Razorpay."
                                            : "Your wallet balance will be used to pay for this order."}

                                </p>

                            {/* PLACE ORDER ERROR */}

                            {placeOrderError && (

                                <div className="checkout-order-error">
                                    {typeof placeOrderError === "string"
                                        ? placeOrderError
                                        : placeOrderError.detail || "Unable to place order."}
                                </div>

                            )}

                            {/* WALLET PAYMENT ERROR */}

                            {walletPaymentError && (

                                <div className="checkout-order-error">
                                    {typeof walletPaymentError === "string"
                                        ? walletPaymentError
                                        : walletPaymentError.detail ||
                                        walletPaymentError.message ||
                                        "Insufficient wallet balance. Please choose another payment method."}
                                </div>

                            )}

                            {/* UNAVAILABLE PRODUCTS */}

                            {hasUnavailableItems && (

                                <div className="checkout-order-error">

                                    Some products are unavailable, have insufficient stock,
                                    or exceed the maximum purchase quantity. Please update
                                    your cart before placing the order.

                                </div>

                            )}


                            {/* RAZORPAY ERROR */}

                            {razorpayMessage && (

                                <div className="checkout-order-error">
                                    {razorpayMessage}
                                </div>

                            )}

                            {razorpayOrderError && (

                                <div className="checkout-order-error">
                                    {razorpayOrderError}
                                </div>

                            )}

                            {razorpayVerificationError && (

                                <div className="checkout-order-error">
                                    {razorpayVerificationError}
                                </div>

                            )}

                            {/* PLACE ORDER BUTTON */}

                            <button
                                type="button"
                                className="checkout-place-order-btn"
                                onClick={handlePlaceOrder}
                               disabled={
                                    placingOrder ||
                                    payingWithWallet ||
                                    creatingRazorpayOrder ||
                                    verifyingRazorpayPayment ||
                                    items.length === 0 ||
                                    hasUnavailableItems
                                }
                            >

                                {placingOrder
                                    ? "Placing Order..."
                                    : payingWithWallet
                                        ? "Processing Wallet Payment..."
                                        : creatingRazorpayOrder
                                            ? "Creating Payment..."
                                            : verifyingRazorpayPayment
                                                ? "Verifying Payment..."
                                                : "Place Order"}

                            </button>

                            <p className="checkout-secure-note">
                                Your order will be confirmed after successful
                                placement.
                            </p>

                        </div>

                        {/* CONTINUE SHOPPING */}

                        <button
                            type="button"
                            className="checkout-continue-shopping"
                            onClick={() => navigate("/")}
                        >
                            Continue Shopping
                        </button>

                    </aside>

                </div>

            </div>


            {/* =================================
                ORDER CONFIRMATION MODAL
            ================================= */}

            {showOrderConfirmModal && (

                <div
                    className="checkout-confirm-overlay"
                    onClick={() => {
                        if (
                            !placingOrder &&
                            !creatingRazorpayOrder &&
                            !verifyingRazorpayPayment
                        ) {
                            setShowOrderConfirmModal(false);
                        }
                    }}
                >

                    <div
                        className="checkout-confirm-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="checkout-confirm-icon">
                            ✓
                        </div>

                        <h2>Confirm Your Order</h2>

                        <p>
                            Are you sure you want to place this order?
                        </p>

                        <div className="checkout-confirm-details">

                            <div>
                                <span>Payment Method</span>
                            <strong>
                            {paymentMethod === "COD"
                                ? "Cash on Delivery"
                                : paymentMethod === "RAZORPAY"
                                    ? "Razorpay Online Payment"
                                    : "Wallet Payment"}
                        </strong>
                            </div>

                            <div>
                                <span>Total Amount</span>
                                <strong>
                                    {formatPrice(checkout?.total_amount)}
                                </strong>
                            </div>

                            <div>
                                <span>Delivery Address</span>
                                <strong>
                                    {addressForm.address_nickname}
                                </strong>
                            </div>

                        </div>

                        <div className="checkout-confirm-actions">

                            <button
                                type="button"
                                className="checkout-secondary-btn"
                                onClick={() => setShowOrderConfirmModal(false)}
                                disabled={
                                    placingOrder ||
                                    creatingRazorpayOrder ||
                                    verifyingRazorpayPayment
                                }
                            >
                                Go Back
                            </button>

                            <button
                                type="button"
                                className="checkout-place-order-btn"
                                onClick={handleConfirmOrder}
                                disabled={
                                    placingOrder ||
                                    creatingRazorpayOrder ||
                                    verifyingRazorpayPayment
                                }          
                            >
                               {placingOrder || creatingRazorpayOrder
                                    ? "Processing..."
                                    : verifyingRazorpayPayment
                                        ? "Verifying Payment..."
                                        : "Confirm Order"}
                            </button>

                        </div>

                    </div>

                </div>

            )}


            {/* =================================
                ADD ADDRESS MODAL
            ================================= */}

            {showAddressModal && (

                <CheckoutAddressModal
                    onClose={handleCloseAddressModal}
                    onSubmit={handleAddAddress}
                    loading={savingAddress}
                    errors={addressModalErrors}
                />

            )}

            {showCouponsModal && (
            <AvailableCouponsModal
                coupons={coupons}
                loading={couponsLoading}
                error={couponsError}
                onClose={() => setShowCouponsModal(false)}
                onApply={handleApplyCoupon}
                onCopy={handleCopyCoupon}
                applyingCoupon={applyingCoupon}
                copiedCode={copiedCode}
                appliedCouponCode={appliedCouponCode}
            />
        )}

        </div>

    );

}

export default Checkout;
