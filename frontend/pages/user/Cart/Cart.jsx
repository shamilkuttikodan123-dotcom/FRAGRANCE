
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useToast } from "../../../components/Home page/common/ToastContext";
import {
    fetchCart,
    updateCartItem,
    removeCartItem,
    clearCartError,
    clearCartMessage,
} from "../../../features/user/cartSlice";
import Loading from "../../../components/Home page/Loading";
import "./Cart.css";
import { ShoppingBag } from "lucide-react";
function Cart() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const {
        cart,
        loading,
        error,
        message,
        updateLoading,
        removeLoading,
    } = useSelector((state) => state.cartItem);

    const {showToast}=useToast()

    // Fetch cart when the page opens
    useEffect(() => {
        dispatch(fetchCart());
    }, [dispatch]);

    const items = cart?.items || [];

    // Check whether any cart item is unavailable
    const hasUnavailableItems = items.some(
        (item) =>
            item.is_out_of_stock ||
            item.is_product_unavailable
    );

    // Original subtotal (without discount)
    const subtotal = items.reduce((total, item) => {
        return total + Number(item.price) * item.quantity;
    }, 0);

    // Total discount amount
    const totalDiscount = items.reduce((total, item) => {
        return total + Number(item.discount_amount || 0);
    }, 0);

    // Final total after discount
    const total = subtotal - totalDiscount;


    // Convert backend error into readable text
    const getErrorMessage = (value) => {
        if (!value) return "";

        if (typeof value === "string") {
            return value;
        }

        return (
            value.response?.data?.message ||
            value.response?.data?.detail ||
            value.response?.data?.error ||
            value.message ||
            "Something went wrong. Please try again."
        );
    };

// INCREASE OR DECREASE QUANTITY
const handleQuantityChange = async (item, newQuantity) => {

    if (newQuantity < 1) return;

    try {

        dispatch(clearCartError());
        dispatch(clearCartMessage());

        await dispatch(
            updateCartItem({
                itemId: item.id,
                quantity: newQuantity,
            })
        ).unwrap();

        showToast(
            "Cart quantity updated successfully!",
            "success"
        );

    } catch (error) {

        showToast(
            getErrorMessage(error),
            "error"
        );

    }
};

// REMOVE ITEM FROM CART
const handleRemoveItem = async (itemId) => {

    try {

        dispatch(clearCartError());
        dispatch(clearCartMessage());

        await dispatch(
            removeCartItem(itemId)
        ).unwrap();

        showToast(
            "Product removed from cart!",
            "success"
        );

    } catch (error) {

        showToast(
            getErrorMessage(error),
            "error"
        );

    }
};

    // Navigate to product listing
    const handleContinueShopping = () => {
        navigate("/");
    };

    // Loading state
    if (loading && !cart) {
        return <Loading/>
    }

    return (
        <div className="cart-page">

            <div className="cart-container">

                {/* BREADCRUMB */}

                <div className="cart-breadcrumb">

                    <span onClick={() => navigate("/")}>
                        Home
                    </span>

                    <span className="breadcrumb-separator">/</span>

                    <span className="breadcrumb-active">
                        Shopping Cart
                    </span>

                </div>



            {/* Page Heading - Show only when cart has products */}

            {items.length > 0 && (
                <div className="cart-heading">
                    <div>
                        <p className="cart-subtitle">
                            YOUR SHOPPING BAG
                        </p>

                        <h1>Shopping Cart</h1>

                        <p className="cart-item-count">
                            {cart?.total_items || 0} items in your cart
                        </p>
                    </div>
                </div>
            )}

                        

               

             
                {/* Empty Cart */}

                {items.length === 0 ? (
                    <div className="empty-cart">

                        <div className="empty-cart-icon">
                            <ShoppingBag size={38} strokeWidth={1.5} />
                        </div>

                        <h2>Your Cart is Empty</h2>

                        <p>
                            You haven't added any products to your cart yet.
                            Explore our collection and find your signature scent.
                        </p>

                        <button
                            className="continue-shopping-btn"
                            onClick={handleContinueShopping}
                        >
                            Continue Shopping
                        </button>

                    </div>
                ) : (

                    <div className="cart-layout">

                  
                        {/* Cart Items */}

                        <div className="cart-items-section">

                            <div className="cart-items-header">
                                <h2>Your Items</h2>
                                <span>
                                    {cart?.total_items || 0} items
                                </span>
                            </div>

                            {items.map((item) => {

                                const isOutOfStock =
                                    item.stock_quantity <= 0;

                                const isQuantityExceeded =
                                    item.is_quantity_exceeded;

                                const isProductUnavailable =
                                    item.is_product_unavailable;

                                return (

                                    <div
                                        className="cart-item"
                                        key={item.id}
                                    >

                                        {/* Product Image */}

                                        <div className="cart-product-image">

                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.product_name}
                                                />
                                            ) : (
                                                <div className="cart-no-image">
                                                    <i className="fa-regular fa-image"></i>
                                                </div>
                                            )}

                                        </div>

                                        {/* Product Details */}

                                        <div className="cart-product-details">

                                            <h3>{item.product_name}</h3>

                                            <p className="cart-product-size">
                                                Size: {item.product_size_name}
                                            </p>

                                           <div className="cart-product-price">

                                                {Number(item.offer_percentage) > 0 ? (
                                                    <>
                                                        <span className="cart-original-price">
                                                            ₹{Number(item.price).toFixed(2)}
                                                        </span>

                                                        <span className="cart-discounted-price">
                                                            ₹{Number(item.discounted_price).toFixed(2)}
                                                        </span>

                                                        <span className="cart-offer-badge">
                                                            {Number(item.offer_percentage)}% OFF
                                                        </span>
                                                    </>
                                                ) : (
                                                    <span className="cart-discounted-price">
                                                        ₹{Number(item.price).toFixed(2)}
                                                    </span>
                                                )}

                                            </div>

                                            {/* Stock Availability */}

                                            {item.is_out_of_stock && (
                                                <div className="cart-stock-warning">

                                                    <p className="out-of-stock-text">
                                                        Out of Stock
                                                    </p>

                                                    {!isOutOfStock && (
                                                        <p className="available-stock-text">
                                                            Currently Available: {item.stock_quantity}
                                                        </p>
                                                    )}

                                                </div>
                                            )}

                                            {isProductUnavailable && (
                                            <div className="cart-stock-warning">
                                                <p className="out-of-stock-text">
                                                    This product is currently unavailable.
                                                </p>
                                            </div>
                                        )}


                                        {/* STOCK LIMIT MESSAGE */}

                                            {item.stock_quantity > 0 &&
                                                item.quantity >= item.stock_quantity && (
                                                    <p className="cart-stock-limit-message">
                                                        Only {item.stock_quantity} quantities are available for this size.
                                                    </p>
                                                )
                                            }

                                

                                            {/* Quantity Controls */}

                                            <div className="cart-item-actions">

                                                <div className="quantity-control">

                                                    {/* Decrease Button */}

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleQuantityChange(
                                                                item,
                                                                item.quantity - 1
                                                            )
                                                        }
                                                        disabled={
                                                            updateLoading ||
                                                            isOutOfStock ||
                                                            item.quantity <= 1
                                                        }
                                                    >
                                                        −
                                                    </button>

                                                    <span>
                                                        {item.quantity}
                                                    </span>

                                                    {/* Increase Button */}

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleQuantityChange(
                                                                item,
                                                                item.quantity + 1
                                                            )
                                                        }
                                                        disabled={
                                                            updateLoading ||
                                                            isOutOfStock ||
                                                            isProductUnavailable ||
                                                            (
                                                                !isQuantityExceeded &&
                                                                item.quantity >= item.stock_quantity
                                                            )
                                                        }
                                                    >
                                                        +
                                                    </button>

                                                </div>

                                                {/* Remove Button */}

                                                <button
                                                    type="button"
                                                    className="remove-item-btn"
                                                    onClick={() =>
                                                        handleRemoveItem(item.id)
                                                    }
                                                    disabled={removeLoading}
                                                >
                                                    <i className="fa-regular fa-trash-can"></i>
                                                    Remove
                                                </button>

                                            </div>

                                        </div>

                                        {/* Item Total */}

                                       <div className="cart-item-total">
                                        ₹{Number(item.item_total).toFixed(2)}
                                    </div>

                                    </div>

                                );
                            })}

                            <button
                                className="back-to-shop-btn"
                                onClick={handleContinueShopping}
                            >
                                <i className="fa-solid fa-arrow-left"></i>
                                Continue Shopping
                            </button>

                        </div>

                        {/* Order Summary */}

                      
                        <div className="cart-summary">

                            <h2>Order Summary</h2>

                            <div className="summary-row">
                                <span>Subtotal</span>
                                <span>₹{subtotal.toFixed(2)}</span>
                            </div>

                            <div className="summary-row">
                                <span>Discount</span>
                                <span className="cart-summary-discount">
                                    - ₹{totalDiscount.toFixed(2)}
                                </span>
                            </div>

                            <div className="summary-row">
                                <span>Shipping</span>
                                <span className="shipping-text">
                                   0
                                </span>
                            </div>

                            <div className="summary-divider"></div>

                            <div className="summary-total">
                                <span>Total</span>
                                <span>₹{total.toFixed(2)}</span>
                            </div>

                            <p className="summary-note">
                                Shipping charges will be calculated at checkout.
                            </p>

                            <button
                                className="checkout-btn"
                                onClick={() => navigate("/checkout")}
                                disabled={hasUnavailableItems}
                            >
                                Proceed to Checkout
                                <i className="fa-solid fa-arrow-right"></i>
                            </button>

                            {hasUnavailableItems && (
                                <p className="checkout-warning">
                                    Please update unavailable products before checkout.
                                </p>
                            )}

                            <div className="secure-checkout">
                                <i className="fa-solid fa-lock"></i>
                                Secure Checkout
                            </div>

                        </div>


                    </div>
                )}

            </div>

        </div>
    );
}

export default Cart;
