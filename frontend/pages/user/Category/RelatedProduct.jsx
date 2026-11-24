
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { useToast } from "../../../components/Home page/common/ToastContext";
import {
    fetchWishlist,
    addToWishlist,
    removeFromWishlist
} from "../../../features/user/wishlistSlice";

import { addToCart } from "../../../features/user/cartSlice";

import "./RelatedProduct.css";

function RelatedProduct({ products = [], categoryId }) {

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const {showToast}=useToast()

    const { isAuthenticated } = useSelector(
        (state) => state.auth
    );

    const { wishlist } = useSelector(
        (state) => state.wishlist
    );

    const [addingProductId, setAddingProductId] = useState(null);
    const [processingWishlistId, setProcessingWishlistId] = useState(null);

    // FETCH WISHLIST
    useEffect(() => {
        if (isAuthenticated) {
            dispatch(fetchWishlist());
        }
    }, [dispatch, isAuthenticated]);

    // FORMAT RELATED PRODUCTS
    const formattedProducts = useMemo(() => {

        return products.map((product) => {

            const primaryVariant = product.sizes?.find(
                (size) =>
                    size.is_primary === true &&
                    size.is_active === true
            );

            const primaryImage = product.images?.find(
                (image) => image.is_primary === true
            );

            const price = Number(primaryVariant?.price || 0);

            const discount = product.is_product_offer_active
                ? Number(product.product_offer_percentage || 0)
                : 0;

            const offerPrice = price - (price * discount / 100);

            return {
                id: product.id,
                name: product.product_name,
                category: product.category_name,
                image: primaryImage?.image_url ||
                    product.images?.[0]?.image_url ||
                    "",
                size: primaryVariant?.size || "",
                price,
                discount,
                offerPrice,
                variant: primaryVariant,
                inStock: Number(
                    primaryVariant?.stock_quantity || 0
                ) > 0
            };

        });

    }, [products]);

    // PRICE FORMAT
    const formatPrice = (price) => {

        return Number(price).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    };

    // ADD TO CART
    const handleAddToCart = async (product) => {

        if (!isAuthenticated) {
            navigate("/login");
            return;
        }

        if (!product.variant) {
        showToast(
            "Product variant not available.",
            "warning"
        );        
            return;
        }

        if (!product.inStock) {
        showToast(
            "This product is out of stock.",
            "warning"
        );
        return;
        }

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

    // WISHLIST TOGGLE
    const handleWishlistToggle = async (productId) => {

        if (!isAuthenticated) {
            navigate("/login");
            return;
        }

        const isAlreadyWishlisted = wishlist?.items?.some(
            (item) => Number(item.product) === Number(productId)
        );

        try {

            setProcessingWishlistId(productId);

            if (isAlreadyWishlisted) {

                await dispatch(
                    removeFromWishlist(productId)
                ).unwrap();

            } else {

                await dispatch(
                    addToWishlist(productId)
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

    // NO RELATED PRODUCTS
    if (!products.length) {
        return null;
    }

    return (

        <section className="related-products-section">

            <div className="related-products-heading">
                <span>YOU MAY ALSO LIKE</span>
                <h2>Related Products</h2>
                <p>Discover more fragrances you may love.</p>
            </div>

            <div className="related-products-grid">

                {formattedProducts.map((product) => {

                    const isWishlisted = wishlist?.items?.some(
                        (item) =>
                            Number(item.product) === Number(product.id)
                    );

                    return (

                        <article
                            className="related-product-card"
                            key={product.id}
                        >

                            {/* PRODUCT IMAGE */}
                            <div className="related-product-image">

                                {product.image ? (

                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        loading="lazy"
                                    />

                                ) : (

                                    <div className="related-no-image">
                                        No Image
                                    </div>

                                )}

                                {/* WISHLIST */}
                                <button
                                    type="button"
                                    className={`related-wishlist-button ${
                                        isWishlisted ? "active" : ""
                                    }`}
                                    disabled={
                                        processingWishlistId === product.id
                                    }
                                    onClick={() =>
                                        handleWishlistToggle(product.id)
                                    }
                                    aria-label={
                                        isWishlisted
                                            ? "Remove from wishlist"
                                            : "Add to wishlist"
                                    }
                                >

                                    <Heart
                                        size={20}
                                        fill={
                                            isWishlisted
                                                ? "#D4AF37"
                                                : "none"
                                        }
                                        color="#D4AF37"
                                    />

                                </button>

                                {!product.inStock && (

                                    <span className="related-out-of-stock">
                                        OUT OF STOCK
                                    </span>

                                )}

                            </div>

                            {/* PRODUCT DETAILS */}
                            <div className="related-product-details">

                                <span className="related-product-category">
                                    {product.category}
                                </span>

                                <h3>{product.name}</h3>

                                {product.size && (
                                    <span className="related-product-size">
                                        {product.size} ml
                                    </span>
                                )}

                                {/* PRICE */}
                                <div className="related-product-price">

                                    {product.discount > 0 ? (

                                        <>
                                            <span className="related-original-price">
                                                ₹{formatPrice(product.price)}
                                            </span>

                                            <span className="related-offer-price">
                                                ₹{formatPrice(product.offerPrice)}
                                            </span>

                                            <span className="related-discount">
                                                {product.discount}% OFF
                                            </span>
                                        </>

                                    ) : (

                                        <span className="related-offer-price">
                                            ₹{formatPrice(product.price)}
                                        </span>

                                    )}

                                </div>

                                {/* ADD TO CART */}
                                <button
                                    type="button"
                                    className="related-add-to-cart"
                                    disabled={
                                        !product.inStock ||
                                        addingProductId === product.id
                                    }
                                    onClick={() => handleAddToCart(product)}
                                >
                                    {addingProductId === product.id
                                        ? "Adding..."
                                        : "ADD TO CART"}
                                </button>

                                {/* VIEW DETAILS */}
                                <button
                                    type="button"
                                    className="related-view-details"
                                    onClick={() =>
                                        navigate(
                                            `/category/${categoryId}/product/${product.id}`
                                        )
                                    }
                                >
                                    VIEW DETAILS →
                                </button>

                            </div>

                        </article>

                    );

                })}

            </div>

        </section>

    );
}

export default RelatedProduct;
