
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import Loading from "../../../components/Home page/Loading";

import {
    fetchWishlist,
    removeFromWishlist
} from "../../../features/user/wishlistSlice";

import { addToCart } from "../../../features/user/cartSlice";

import { useToast } from "../../../components/Home page/common/ToastContext";

import "./Wishlist.css";

import { Heart } from "lucide-react";


function Wishlist() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { showToast } = useToast();


    // REDUX STATES

    const {
        wishlist,
        loading,
        error
    } = useSelector((state) => state.wishlist);


    const {
        addLoading
    } = useSelector((state) => state.cartItem);


    // LOCAL STATES

    const [addingVariantId, setAddingVariantId] = useState(null);

    const [removingVariantId, setRemovingVariantId] = useState(null);


    // FETCH WISHLIST

    useEffect(() => {

        dispatch(fetchWishlist());

    }, [dispatch]);


    // FORMAT WISHLIST VARIANTS

    const formattedProducts = useMemo(() => {

        const items = wishlist?.items || [];

        return items.map((item) => {

            const product = item.product_details;

            if (!product) {
                return null;
            }


            // SELECTED WISHLIST VARIANT

            const selectedVariantId = item.product_size;

            const selectedSize = item.product_size_name;

            const price = Number(item.product_price || 0);


            // PRIMARY IMAGE

            const primaryImage = product.images?.find(
                (image) => image.is_primary === true
            );


            // DISCOUNT

            const discount = Number(
                product.discount_percentage || 0
            );


            // OFFER PRICE

            const offerPrice = price - (
                price * discount / 100
            );


            // SELECTED VARIANT STOCK

            const selectedVariant = product.sizes?.find(
                (size) => size.id === selectedVariantId
            );


            const inStock =
                Boolean(selectedVariant) &&
                selectedVariant.is_active === true &&
                Number(selectedVariant.stock_quantity || 0) > 0;


            return {

                id: selectedVariantId,

                wishlistItemId: item.id,

                productId: product.id,

                name: item.product_name,

                category: product.category_name,

                categoryId: product.category,

                image: item.product_image || primaryImage?.image_url || "",

                size: selectedSize,

                price,

                discount,

                offerPrice,

                variant: selectedVariant,

                isProductUnavailable: product.is_product_unavailable,

                inStock,

                maxPurchaseQuantity: product.max_purchase_quantity,

            };

        }).filter(Boolean);

    }, [wishlist]);


    // PRICE FORMAT

    const formatPrice = (price) => {

        return Number(price).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    };


    // ADD TO CART

    const handleAddToCart = async (product) => {

        if (!product.variant) {

            showToast(
                "Product variant is not available.",
                "warning"
            );

            return;
        }


        if (product.isProductUnavailable) {

            showToast(
                "This product is currently unavailable.",
                "warning"
            );

            return;
        }


        if (!product.inStock) {

            showToast(
                "This variant is out of stock.",
                "warning"
            );

            return;
        }


        try {

            setAddingVariantId(product.id);


            // ADD THE SAME WISHLIST VARIANT TO CART

            await dispatch(
                addToCart({
                    product_id: product.productId,
                    product_size_id: product.id,
                    quantity: 1
                })
            ).unwrap();


            // REMOVE THE SAME VARIANT FROM WISHLIST

            try {

                await dispatch(
                    removeFromWishlist(product.id)
                ).unwrap();

                showToast(
                    "Product added to cart successfully!",
                    "success"
                );

            } catch (removeError) {

                console.error(
                    "Wishlist removal after cart addition failed:",
                    removeError
                );

                showToast(
                    "Added to cart successfully, but could not remove it from wishlist.",
                    "warning"
                );

            }

        } catch (error) {

            console.error(
                "Wishlist Add To Cart Error:",
                error
            );

            const errorMessage =
                typeof error === "string"
                    ? error
                    : error?.message ||
                      error?.detail ||
                      error?.error ||
                      "Unable to add product to cart.";

            showToast(
                errorMessage,
                "error"
            );

        } finally {

            setAddingVariantId(null);

        }

    };


    // REMOVE FROM WISHLIST

    const handleRemoveFromWishlist = async (productSizeId) => {

        try {

            setRemovingVariantId(productSizeId);


            await dispatch(
                removeFromWishlist(productSizeId)
            ).unwrap();


            showToast(
                "Product variant removed from wishlist!",
                "success"
            );

        } catch (error) {

            console.error(
                "Remove From Wishlist Error:",
                error
            );

            const errorMessage =
                typeof error === "string"
                    ? error
                    : error?.message ||
                      error?.detail ||
                      error?.error ||
                      "Unable to remove variant from wishlist.";

            showToast(
                errorMessage,
                "error"
            );

        } finally {

            setRemovingVariantId(null);

        }

    };


    // LOADING

    if (loading) {

        return <Loading />;

    }


    // ERROR

    if (error) {

        return (

            <div className="category-message">

                {error}

                <button
                    type="button"
                    onClick={() => dispatch(fetchWishlist())}
                >
                    TRY AGAIN
                </button>

            </div>

        );

    }


    // EMPTY WISHLIST

    if (!formattedProducts.length) {

        return (

            <section className="category-products">

                {/* BREADCRUMB */}

                <div className="category-breadcrumb">

                    <span onClick={() => navigate("/")}>
                        Home
                    </span>

                    <span className="breadcrumb-separator">
                        /
                    </span>

                    <span className="breadcrumb-active">
                        Wishlist
                    </span>

                </div>


                {/* EMPTY WISHLIST */}

                <div className="empty-wishlist">

                    <div className="empty-wishlist-icon">

                        <Heart
                            size={38}
                            strokeWidth={1.5}
                        />

                    </div>

                    <h2>Your Wishlist is Empty</h2>

                    <p>
                        You haven't added any variants to your wishlist yet.
                        Explore our collection and save your favorite scents.
                    </p>

                    <button
                        type="button"
                        className="continue-shopping-btn"
                        onClick={() => navigate("/")}
                    >
                        Continue Shopping
                    </button>

                </div>

            </section>

        );

    }


    return (

        <section className="category-products">


            {/* BREADCRUMB */}

            <div className="category-breadcrumb">

                <span onClick={() => navigate("/")}>
                    Home
                </span>

                <span className="breadcrumb-separator">
                    /
                </span>

                <span className="breadcrumb-active">
                    Wishlist
                </span>

            </div>


            {/* WISHLIST HEADING */}

            <div className="wishlist-heading">

                <h2>My Wishlist</h2>

                <p>
                    {formattedProducts.length}{" "}
                    {formattedProducts.length === 1
                        ? "Variant"
                        : "Variants"}
                </p>

            </div>


            {/* PRODUCT GRID */}

            <div className="category-product-grid">

                {formattedProducts.map((product) => (

                    <article
                        className="category-product-card"
                        key={product.id}
                    >


                        {/* PRODUCT IMAGE */}

                        <div className="category-product-image">

                            {product.image ? (

                                <img
                                    src={product.image}
                                    alt={product.name}
                                    loading="lazy"
                                />

                            ) : (

                                <div className="no-product-image">
                                    No Image
                                </div>

                            )}


                            {/* AVAILABILITY STATUS */}

                            {product.isProductUnavailable ? (

                                <span className="out-of-stock">
                                    UNAVAILABLE
                                </span>

                            ) : !product.inStock && (

                                <span className="out-of-stock">
                                    OUT OF STOCK
                                </span>

                            )}

                        </div>


                        {/* PRODUCT DETAILS */}

                        <div className="category-product-details">


                            {/* CATEGORY */}

                            <span className="product-category">
                                {product.category}
                            </span>


                            {/* PRODUCT NAME */}

                            <h3>
                                {product.name}
                            </h3>


                            {/* SELECTED VARIANT SIZE */}

                            {product.size && (

                                <span className="product-size">

                                    {product.size}

                                    {!String(product.size)
                                        .toLowerCase()
                                        .includes("ml") && " ml"}

                                </span>

                            )}


                            {/* SELECTED VARIANT PRICE */}

                            <div className="product-price">

                                {product.discount > 0 ? (

                                    <>

                                        <span className="original-price">
                                            ₹{formatPrice(product.price)}
                                        </span>

                                        <span className="offer-price">
                                            ₹{formatPrice(product.offerPrice)}
                                        </span>

                                        <span className="discount">
                                            {product.discount}% OFF
                                        </span>

                                    </>

                                ) : (

                                    <span className="offer-price">
                                        ₹{formatPrice(product.price)}
                                    </span>

                                )}

                            </div>


                            {/* ADD TO CART */}

                            <button
                                type="button"
                                className="add-to-cart"
                                disabled={
                                    product.isProductUnavailable ||
                                    !product.inStock ||
                                    addingVariantId === product.id ||
                                    addLoading
                                }
                                onClick={() => handleAddToCart(product)}
                            >

                                {addingVariantId === product.id
                                    ? "Adding..."
                                    : "ADD TO CART"}

                            </button>


                            {/* REMOVE FROM WISHLIST */}

                            <button
                                type="button"
                                className="wishlist-remove-button"
                                disabled={
                                    removingVariantId === product.id ||
                                    addingVariantId === product.id
                                }
                                onClick={() =>
                                    handleRemoveFromWishlist(product.id)
                                }
                            >

                                {removingVariantId === product.id
                                    ? "Removing..."
                                    : "REMOVE FROM WISHLIST"}

                            </button>


                        </div>

                    </article>

                ))}

            </div>


        </section>

    );

}


export default Wishlist;
