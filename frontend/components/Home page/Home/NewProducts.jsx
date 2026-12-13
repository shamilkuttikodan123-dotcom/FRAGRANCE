
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Heart, Star, ShoppingCart } from "lucide-react";
import { createPortal } from "react-dom";

import { fetchNewArrivals } from "../../../features/user/userProductSlice";
import {
    fetchWishlist,
    addToWishlist,
    removeFromWishlist
} from "../../../features/user/wishlistSlice";

import {
    addToCart,
    fetchCart
} from "../../../features/user/cartSlice";
import { useToast } from "../common/ToastContext";
import "./NewProducts.css";


function NewProducts() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { isAuthenticated } = useSelector((state) => state.auth);
    const { showToast } = useToast();
    
    // REDUX STATES

    const {
        newArrivals,
        newArrivalsLoading,
        newArrivalsError
    } = useSelector((state) => state.userProduct);


    const { wishlist } = useSelector(
        (state) => state.wishlist
    );

        const {
        cart,
        loading: cartLoading
    } = useSelector((state) => state.cartItem);


    // LOCAL STATES

    const [addingProductId, setAddingProductId] = useState(null);

    const [processingWishlistId, setProcessingWishlistId] = useState(null);


    const [showCartConfirm, setShowCartConfirm] = useState(false);
    const [selectedCartProduct, setSelectedCartProduct] = useState(null);


    // FETCH NEW ARRIVALS

    useEffect(() => {

        dispatch(fetchNewArrivals());

    }, [dispatch]);


    // FETCH WISHLIST

    useEffect(() => {

        dispatch(fetchWishlist());

    }, [dispatch]);

    // FETCH CART

    useEffect(() => {
        if (isAuthenticated) {
            dispatch(fetchCart());
        }
    }, [dispatch, isAuthenticated]);


    // FORMAT PRODUCTS

    const formattedProducts = useMemo(() => {

        return newArrivals.map((product) => {

            // PRIMARY ACTIVE VARIANT

            const primaryVariant = product.sizes?.find(
                (size) =>
                    size.is_primary === true &&
                    size.is_active === true
            );


            // CHECK OTHER ACTIVE VARIANTS
            const hasOtherVariants = product.sizes?.some(
                (size) =>
                    size.is_active === true &&
                    size.id !== primaryVariant?.id
            );


            // PRIMARY IMAGE

            const primaryImage =
                product.images?.find(
                    (image) => image.is_primary === true
                ) || product.images?.[0];


            // PRICE

            const price = Number(
                primaryVariant?.price || 0
            );


            // PRODUCT OFFER

            // HIGHEST APPLICABLE OFFER (PRODUCT OR CATEGORY)

            const discount = Number(
                product.discount_percentage || 0
            );


            // OFFER PRICE

            const offerPrice =
                price - (price * discount / 100);


            // STOCK

            const inStock =
                Number(primaryVariant?.stock_quantity || 0) > 0;


            return {

                id: product.id,

                categoryId: product.category,

                name: product.product_name,

                category: product.category_name,

                image: primaryImage?.image_url || "",

                size: primaryVariant?.size || "",

                price,

                discount,

                offerPrice,

                variant: primaryVariant,

                hasOtherVariants,

                inStock,

                maxPurchaseQuantity: product.max_purchase_quantity,

                                // REVIEW AND RATING
                averageRating: product.average_rating,
                totalReviews: product.total_reviews,

            };

        });

    }, [newArrivals]);




    // FORMAT PRICE

    const formatPrice = (price) => {

        return Number(price).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    };


    // CHECK WISHLIST

    const isWishlisted = (productSizeId) => {

        return wishlist?.items?.some(
            (item) =>
                Number(item.product_size) === Number(productSizeId)
        );

    };

    // ADD TO CART

    const handleAddToCart = (product) => {

        if (!product.variant) {
            showToast("Product variant not available.", "warning");
            return;
        }

        if (!product.inStock) {
            showToast("This product is out of stock.", "warning");
            return;
        }

        const existingCartItem = cart?.items?.find(
            (item) =>
                Number(item.product) === Number(product.id) &&
                Number(item.product_size) === Number(product.variant.id)
        );

        if (existingCartItem) {

            const currentQuantity = Number(existingCartItem.quantity);

            const maxQuantity = Math.min(
                Number(product.variant.stock_quantity),
                Number(
                    product.maxPurchaseQuantity ||
                    product.variant.stock_quantity
                )
            );

            if (currentQuantity + 1 > maxQuantity) {
                showToast(
                    `Maximum purchase quantity is ${maxQuantity}.`,
                    "warning"
                );
                return;
            }

            setSelectedCartProduct({
                ...product,
                currentQuantity
            });

            setShowCartConfirm(true);
            return;
        }

        performAddToCart(product);
    };


    // PERFORM ADD TO CART

    const performAddToCart = async (product) => {

        try {

            setAddingProductId(product.id);

            await dispatch(
                addToCart({
                    product_id: product.id,
                    product_size_id: product.variant.id,
                    quantity: 1
                })
            ).unwrap();

            showToast(
                "Product added to cart successfully!",
                "success"
            );

        } catch (error) {

            showToast(
                typeof error === "string"
                    ? error
                    : error?.message || "Unable to add product to cart.",
                "error"
            );

        } finally {
            setAddingProductId(null);
        }
    };


    // CONFIRM QUANTITY INCREASE

    const handleConfirmCartIncrease = async () => {

        if (!selectedCartProduct) return;

        setShowCartConfirm(false);

        await performAddToCart(selectedCartProduct);

        setSelectedCartProduct(null);
    };


    // CANCEL QUANTITY INCREASE

    const handleCancelCartIncrease = () => {

        setShowCartConfirm(false);
        setSelectedCartProduct(null);
    };


    // WISHLIST ADD / REMOVE

    // WISHLIST ADD / REMOVE

const handleWishlistToggle = async (product) => {

    const productSizeId = product.variant?.id;

    if (!productSizeId) {
        showToast("Product variant not available.", "warning");
        return;
    }

    const alreadyWishlisted = isWishlisted(productSizeId);

    try {

        setProcessingWishlistId(productSizeId);

        if (alreadyWishlisted) {

            await dispatch(
                removeFromWishlist(productSizeId)
            ).unwrap();

        } else {

            await dispatch(
                addToWishlist(productSizeId)
            ).unwrap();

        }

    } catch (error) {

        showToast(
            typeof error === "string"
                ? error
                : error?.message || "Unable to update wishlist.",
            "error"
        );

    } finally {

        setProcessingWishlistId(null);

    }

};


    // VIEW PRODUCT DETAILS

    const handleViewDetails = (product) => {

        if (!product.categoryId) return;

        navigate(
            `/category/${product.categoryId}/product/${product.id}`
        );

    };


    // LOADING

    if (newArrivalsLoading && formattedProducts.length === 0) {

        return (

            <section className="new-products">

                <div className="new-products-message">
                    Loading new arrivals...
                </div>

            </section>

        );

    }


    // ERROR

    if (newArrivalsError && formattedProducts.length === 0) {

        return (

            <section className="new-products">

                <div className="new-products-message">
                    {newArrivalsError}
                </div>

            </section>

        );

    }


    // EMPTY PRODUCTS

    if (!formattedProducts.length) {

        return (

            <section className="new-products">

                <div className="new-products-header">

                    <span className="new-products-eyebrow">
                        JUST ARRIVED
                    </span>

                    <h2>New Arrivals</h2>

                </div>

                <div className="new-products-message">
                    No new products available.
                </div>

            </section>

        );

    }


    return (

        <section className="new-products">


            {/* SECTION HEADER */}

            <div className="new-products-header">

                <span className="new-products-eyebrow">
                    JUST ARRIVED
                </span>

                <h2>New Arrivals</h2>

                <p>
                    Discover the latest additions to our fragrance collection.
                </p>

            </div>


            {/* ERROR MESSAGE */}

            {newArrivalsError && (

                <div className="new-products-message">
                    {newArrivalsError}
                </div>

            )}


            {/* PRODUCT GRID */}

            <div className="new-products-grid">

                {formattedProducts.map((product) => (

                    <article
                        className="new-product-card"
                        key={product.id}
                    >


                        {/* PRODUCT IMAGE */}

                        <div className="new-product-image">


                            {product.image ? (

                                <img
                                    src={product.image}
                                    alt={product.name}
                                    loading="lazy"
                                />

                            ) : (

                                <div className="new-product-no-image">
                                    No Image
                                </div>

                            )}



                            {/* WISHLIST BUTTON */}

                            <button
                                type="button"
                                className={`new-product-wishlist ${
                                    isWishlisted(product.variant?.id) ? "active" : ""
                                }`}
                                aria-label={
                                    isWishlisted(product.variant?.id)
                                        ? "Remove from wishlist"
                                        : "Add to wishlist"
                                }
                                title={
                                    isWishlisted(product.variant?.id)
                                        ? "Remove from wishlist"
                                        : "Add to wishlist"
                                }
                                disabled={
                                    !product.variant?.id ||
                                    processingWishlistId === product.variant?.id
                                }
                                onClick={() => {

                                    if (!isAuthenticated) {
                                        navigate("/login");
                                        return;
                                    }

                                    handleWishlistToggle(product);

                                }}
                            >

                                <Heart
                                    size={20}
                                    fill={
                                        isWishlisted(product.variant?.id)
                                            ? "#D4AF37"
                                            : "none"
                                    }
                                    color="#D4AF37"
                                />

                            </button>


                            {/* DISCOUNT BADGE */}

                            {product.discount > 0 && (

                                <span className="new-product-discount">
                                    {product.discount}% OFF
                                </span>

                            )}


                            {/* OUT OF STOCK */}

                            {!product.inStock && (

                                <span className="new-product-out-of-stock">
                                    OUT OF STOCK
                                </span>

                            )}

                        </div>


                        {/* PRODUCT DETAILS */}

                        <div className="new-product-details">


                            {/* CATEGORY */}

                            <span className="new-product-category">
                                {product.category}
                            </span>


                            {/* PRODUCT NAME */}

                            <h3>
                                {product.name}
                            </h3>

                                                {/* PRODUCT RATING */}
                    <div className="new-product-rating">

                        <div className="new-product-rating-stars">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    size={15}
                                    fill={
                                        star <= Math.round(product.averageRating || 0)
                                            ? "#D4AF37"
                                            : "none"
                                    }
                                    color="#D4AF37"
                                />
                            ))}
                        </div>

                        <span className="new-product-rating-number">
                            {Number(product.averageRating || 0).toFixed(1)}
                        </span>

                        <span className="new-product-rating-count">
                            ({product.totalReviews || 0} reviews)
                        </span>

                    </div>


                            {/* SIZE */}

                            {product.size && (

                                <span className="new-product-size">
                                    {product.size} ml
                                </span>

                            )}



                            {product.hasOtherVariants && (
                                    <span className="available-variants-tag">
                                       # Other Sizes Available
                                    </span>
                                )}


                            {/* PRICE */}

                            <div className="new-product-price">

                                {product.discount > 0 ? (

                                    <>

                                        <span className="new-product-original-price">
                                            ₹{formatPrice(product.price)}
                                        </span>

                                        <span className="new-product-offer-price">
                                            ₹{formatPrice(product.offerPrice)}
                                        </span>

                                    </>

                                ) : (

                                    <span className="new-product-offer-price">
                                        ₹{formatPrice(product.price)}
                                    </span>

                                )}

                            </div>


                            {/* ADD TO CART */}

                            <button
                                type="button"
                                className="new-product-add-cart"
                                disabled={
                                    !product.inStock ||
                                    !product.variant ||
                                    addingProductId === product.id||
                                    cartLoading
                                }
                                onClick={() =>{
                                    if (!isAuthenticated) {
                                            navigate("/login");
                                            return;
                                        }
                                     handleAddToCart(product)

                                }}
                            >

                                {addingProductId === product.id
                                    ? "ADDING..."
                                    : !product.inStock
                                        ? "OUT OF STOCK"
                                        : "ADD TO CART"}

                            </button>


                            {/* VIEW DETAILS */}

                            <button
                                type="button"
                                className="new-product-view-details"
                                onClick={() =>
                                     handleViewDetails(product)}
                            >
                                VIEW DETAILS →
                            </button>


                        </div>

                    </article>

                ))}

            </div>


            {/* LOADING INDICATOR */}

            {newArrivalsLoading && (

                <div className="new-products-message">
                    Updating new arrivals...
                </div>

            )}


            {/* CART CONFIRMATION MODAL */}

            {showCartConfirm && selectedCartProduct && createPortal(
                <div className="cart-confirm-overlay">

                    <div className="cart-confirm-modal">

                        <div className="cart-confirm-icon">
                            <span>
                                <ShoppingCart size={20} />
                            </span>
                        </div>

                        <span className="cart-confirm-subtitle">
                            FRAGRANCE COLLECTION
                        </span>

                        <h2>Increase Quantity</h2>

                        <p className="cart-confirm-description">
                            This product is already in your shopping bag.
                        </p>

                        <div className="cart-confirm-product">
                            <h3>{selectedCartProduct.name}</h3>
                            <span>{selectedCartProduct.size} ml</span>
                        </div>

                        <div className="cart-confirm-quantity">
                            <span>Current Quantity</span>
                            <strong>{selectedCartProduct.currentQuantity}</strong>
                        </div>

                        <div className="cart-confirm-quantity">
                            <span>Additional Quantity</span>
                            <strong>+1</strong>
                        </div>

                        <p className="cart-confirm-question">
                            Do you want to increase the quantity?
                        </p>

                        <div className="cart-confirm-actions">

                            <button
                                type="button"
                                className="cart-confirm-cancel"
                                onClick={handleCancelCartIncrease}
                            >
                                CANCEL
                            </button>

                            <button
                                type="button"
                                className="cart-confirm-yes"
                                disabled={addingProductId === selectedCartProduct.id}
                                onClick={handleConfirmCartIncrease}
                            >
                                {addingProductId === selectedCartProduct.id
                                    ? "ADDING..."
                                    : "YES, INCREASE"}
                            </button>

                        </div>

                        <span className="cart-confirm-footer">
                            ELEVATE YOUR EVERYDAY EXPERIENCE
                        </span>

                    </div>

                </div>,
                document.body
            )}


        </section>

    );

}

export default NewProducts;
