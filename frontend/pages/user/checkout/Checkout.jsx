
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    fetchCheckoutDetails,
    placeOrder,
    clearCheckoutError,
    clearPlaceOrderError,
} from "../../../features/user/checkoutSlice";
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
        error,
        placeOrderError,
    } = useSelector((state) => state.checkout);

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

    // =========================================
    // CHECKOUT DATA
    // =========================================

    const addresses = checkout?.addresses || [];

    const items = checkout?.items || [];

    const hasUnavailableItems =
        checkout?.has_unavailable_items ?? false;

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

    useEffect(() => {

        dispatch(fetchCheckoutDetails());

    }, [dispatch]);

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

    if (placingOrder) return;

    if (items.length === 0) return;

    if (hasUnavailableItems) return;

    dispatch(clearPlaceOrderError());

    if (!validateAddress()) {
        return;
    }

    // Show confirmation popup
    setShowOrderConfirmModal(true);

};


// =========================================
// CONFIRM AND PLACE ORDER
// =========================================

const handleConfirmOrder = async () => {

    if (placingOrder) return;

    const orderData = {
        payment_method: "COD",

        shipping_address: {
            full_name: addressForm.full_name.trim(),

            address_nickname:
                addressForm.address_nickname.trim(),

            phone_number:
                addressForm.phone_number.trim(),

            street_address:
                addressForm.street_address.trim(),

            city: addressForm.city.trim(),

            postal_code:
                addressForm.postal_code.trim(),

            country: addressForm.country.trim(),
        },
    };

    try {

        const result = await dispatch(
            placeOrder(orderData)
        ).unwrap();
        await dispatch(fetchCart());
        setShowOrderConfirmModal(false);

        navigate("/checkout/order-success", {
            replace: true,
            state: {
                order: result,
            },
        });

    } catch (error) {

        // Refresh checkout data after order failure
        await dispatch(fetchCheckoutDetails());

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

                            <div className="checkout-payment-card selected">

                                <div className="checkout-payment-radio">

                                    <input
                                        type="radio"
                                        name="payment-method"
                                        value="COD"
                                        checked
                                        readOnly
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

                            </div>

                        </section>

                    </div>

                    {/* =================================
                        RIGHT SECTION - PRICE DETAILS
                    ================================= */}

                    <aside className="checkout-sidebar">

                        <div className="checkout-price-card">

                            <h2>Price Details</h2>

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

                            {/* SHIPPING */}

                            <div className="checkout-price-row">

                                <span>Shipping Fee</span>

                                <span className="checkout-free">

                                    {Number(checkout?.shipping_fee || 0) === 0
                                        ? 0
                                        : formatPrice(checkout?.shipping_fee)}

                                </span>

                            </div>

                            <div className="checkout-price-divider"></div>

                            {/* FINAL TOTAL */}

                            <div className="checkout-total-row">

                                <span>Total Amount</span>

                                <strong>
                                    {formatPrice(checkout?.total_amount)}
                                </strong>

                            </div>

                            <p className="checkout-tax-note">
                                Final amount payable on delivery.
                            </p>

                            {/* PLACE ORDER ERROR */}

                            {placeOrderError && (

                                <div className="checkout-order-error">
                                    {typeof placeOrderError === "string"
                                        ? placeOrderError
                                        : placeOrderError.detail || "Unable to place order."}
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

                            {/* PLACE ORDER BUTTON */}

                            <button
                                type="button"
                                className="checkout-place-order-btn"
                                onClick={handlePlaceOrder}
                                disabled={
                                    placingOrder ||
                                    items.length === 0 ||
                                    hasUnavailableItems
                                }
                            >

                                {placingOrder
                                    ? "Placing Order..."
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
                        if (!placingOrder) {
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
                                <strong>Cash on Delivery</strong>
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
                                disabled={placingOrder}
                            >
                                Go Back
                            </button>

                            <button
                                type="button"
                                className="checkout-place-order-btn"
                                onClick={handleConfirmOrder}
                                disabled={placingOrder}
                            >
                                {placingOrder
                                    ? "Placing Order..."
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

        </div>

    );

}

export default Checkout;
