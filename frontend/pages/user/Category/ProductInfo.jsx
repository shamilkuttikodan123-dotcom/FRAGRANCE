
import React, { useEffect, useState } from "react";

import { useParams, useNavigate } from "react-router-dom";
import RelatedProduct from "./RelatedProduct";
import { useDispatch, useSelector } from "react-redux";
import { addToCart,fetchCart } from "../../../features/user/cartSlice";
import {
    fetchProductDetail,
    clearProductDetail
} from "../../../features/user/userProductSlice";
import "./ProductInfo.css";
import { useToast } from "../../../components/Home page/common/ToastContext";
import Loading from "../../../components/Home page/Loading";
import {
    TransformWrapper,
    TransformComponent
} from "react-zoom-pan-pinch";
import ProductReviews from "./ProductReviews";
import { Heart } from "lucide-react";

import {
    fetchWishlist,
    addToWishlist,
    removeFromWishlist
} from "../../../features/user/wishlistSlice";
import { ShoppingCart } from "lucide-react";
function ProductInfo() {

    const { categoryId, productId } = useParams();
    const { isAuthenticated } = useSelector((state) => state.auth);


    const dispatch = useDispatch();

    const navigate = useNavigate();

    const {showToast}=useToast()


    // REDUX STATE

    const {
        productDetail,
        detailLoading,
        detailError,
        relatedProducts
    } = useSelector((state) => state.userProduct);

    const {
        cart,
        addLoading,
        loading: cartLoading
    } = useSelector((state) => state.cartItem);


    const {
    wishlist,
    actionLoading
} = useSelector((state) => state.wishlist);

const [processingWishlistId, setProcessingWishlistId] = useState(null);


    // LOCAL STATE

    const [selectedImage, setSelectedImage] = useState(null);

    const [selectedSize, setSelectedSize] = useState(null);

    const [quantity, setQuantity] = useState(1);

    const [showZoom, setShowZoom] = useState(false);


    // CART CONFIRMATION STATES

    const [showCartConfirm, setShowCartConfirm] = useState(false);

    const [selectedCartProduct, setSelectedCartProduct] = useState(null);


    // FETCH PRODUCT DETAILS

    useEffect(() => {

        dispatch(fetchProductDetail(productId));

        return () => {
            dispatch(clearProductDetail());
        };

    }, [dispatch, productId]);


    // FETCH CART

    useEffect(() => {

        if (isAuthenticated) {
            dispatch(fetchCart());
        }

    }, [dispatch, isAuthenticated]);


    // FETCH WISHLIST

    useEffect(() => {

        if (isAuthenticated) {
            dispatch(fetchWishlist());
        }

    }, [dispatch, isAuthenticated]);


    // SET DEFAULT IMAGE AND SIZE

    useEffect(() => {

        if (productDetail) {

            const primaryImage = productDetail.images?.find(
                (image) => image.is_primary
            );

            const primarySize = productDetail.sizes?.find(
                (size) => size.is_primary
            );

            setSelectedImage(
                primaryImage?.image_url ||
                productDetail.images?.[0]?.image_url ||
                null
            );

            setSelectedSize(
                primarySize?.id ||
                productDetail.sizes?.[0]?.id ||
                null
            );

            setQuantity(1);

        }

    }, [productDetail]);


    // LOADING

    if (detailLoading) {

        return (
           <Loading/>
        );

    }


    // PRODUCT NOT AVAILABLE

    if (detailError || !productDetail) {

        return (
            <div className="product-info-error">

                <h2>Product Unavailable</h2>

                <p>
                    {detailError || "This product is not available."}
                </p>

                <button onClick={() => navigate(-1)}>
                    Go Back
                </button>

            </div>
        );

    }


    // PRODUCT DATA

    const product = productDetail;

    const images = product.images || [];

    const sizes = product.sizes || [];


    // SELECTED SIZE DETAILS

    const currentSize = sizes.find(
        (size) => size.id === selectedSize
    );



    
    // OFFER PRICE

    const originalPrice = Number(currentSize?.price || 0);

    // Backend already calculates the highest applicable offer
    const offerPercentage = Number(
        product.discount_percentage || 0
    );

    const offerPrice = originalPrice -
        (originalPrice * offerPercentage / 100);



    // STOCK VALIDATION

    const availableStock = currentSize?.stock_quantity || 0;

    const maxQuantity = Math.min(
        availableStock,
        product.max_purchase_quantity || availableStock
    );


    // QUANTITY HANDLERS

    const decreaseQuantity = () => {

        setQuantity((prev) => Math.max(1, prev - 1));

    };


    const increaseQuantity = () => {

        setQuantity((prev) => Math.min(maxQuantity, prev + 1));

    };



// CHECK CART AND DECIDE WHETHER CONFIRMATION IS NEEDED

const handleAddToCart = () => {

    if (!currentSize) {
        showToast("Please select a product size.", "warning");
        return;
    }

    if (availableStock <= 0) {
        showToast("This product is out of stock.", "warning");
        return;
    }

    if (quantity > maxQuantity) {
        showToast("Maximum purchase quantity exceeded.", "warning");
        return;
    }

    // CHECK SAME PRODUCT AND SAME SIZE

    const existingCartItem = cart?.items?.find(
        (item) =>
            Number(item.product) === Number(product.id) &&
            Number(item.product_size) === Number(currentSize.id)
    );

    if (existingCartItem) {

        const currentQuantity = Number(existingCartItem.quantity);

        // CHECK COMBINED QUANTITY

        if (currentQuantity + quantity > maxQuantity) {

            showToast(
                `Only ${maxQuantity - currentQuantity} more quantity can be added.`,
                "warning"
            );

            return;
        }

        setSelectedCartProduct({

            productId: product.id,
            productSizeId: currentSize.id,


            currentQuantity: currentQuantity,

            requestedQuantity: quantity,

            productName: product.product_name,
            size: currentSize.size

        });

        setShowCartConfirm(true);

        return;
    }

    // FIRST TIME ADDING

    performAddToCart(
        product.id,
        currentSize.id,
        quantity
    );

};


// ADD PRODUCT TO CART

const performAddToCart = async (
    productId,
    productSizeId,
    requestedQuantity
) => {

    try {

        await dispatch(
            addToCart({
                product_id: productId,
                product_size_id: productSizeId,
                quantity: requestedQuantity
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

    }

};



// ADD / REMOVE SELECTED VARIANT FROM WISHLIST

const handleWishlistToggle = async () => {

    if (!currentSize) {
        showToast("Please select a product size.", "warning");
        return;
    }

    const productSizeId = currentSize.id;

    // Check whether selected variant already exists
    const isAlreadyWishlisted = wishlist?.items?.some(
        (item) =>
            Number(item.product_size) === Number(productSizeId)
    );

    try {

        setProcessingWishlistId(productSizeId);

        if (isAlreadyWishlisted) {

            await dispatch(
                removeFromWishlist(productSizeId)
            ).unwrap();

            showToast(
                "Product removed from wishlist.",
                "success"
            );

        } else {

            await dispatch(
                addToWishlist(productSizeId)
            ).unwrap();

            showToast(
                "Product added to wishlist successfully!",
                "success"
            );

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
// CONFIRM QUANTITY INCREASE

const handleConfirmCartIncrease = async () => {

    if (!selectedCartProduct) return;

    const selectedProduct = selectedCartProduct;

    setShowCartConfirm(false);

    await performAddToCart(
        selectedProduct.productId,
        selectedProduct.productSizeId,
        selectedProduct.requestedQuantity
    );

    setSelectedCartProduct(null);

};


// CANCEL QUANTITY INCREASE

const handleCancelCartIncrease = () => {

    setShowCartConfirm(false);

    setSelectedCartProduct(null);

};



    return (

        <div className="product-info-container">


            {/* BREADCRUMB */}

            <div className="product-breadcrumb">

                <span onClick={() => navigate("/")}>
                    Home
                </span>

                <span>/</span>

                <span
                    onClick={() => navigate(`/category/${categoryId}`)}
                >
                    {product.category_name}
                </span>

                <span>/</span>

                <span className="breadcrumb-active">
                    {product.product_name}
                </span>

            </div>



            {/* PRODUCT DETAILS */}

            <div className="product-info-content">


                {/* LEFT - PRODUCT IMAGES */}

                <div className="product-image-section">


                    {/* MAIN IMAGE */}


                    <div className="product-main-image">

                        {selectedImage ? (

                            <img
                                src={selectedImage}
                                alt={product.product_name}
                                onClick={() => setShowZoom(true)}
                            />

                        ) : (

                            <p>No Image Available</p>

                        )}

                    </div>



                   {/* THUMBNAIL IMAGES */}

                    <div className="product-thumbnail-list">

                        {images.map((image) => (

                            <div
                                key={image.id}
                                className={`product-thumbnail ${
                                    selectedImage === image.image_url
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => setSelectedImage(image.image_url)}
                            >

                                <img
                                    src={image.image_url}
                                    alt={product.product_name}
                                />

                            </div>

                        ))}

                    </div>


                    {/* ZOOM OVERLAY */}

                    {showZoom && (
                        <div
                            className="product-zoom-overlay"
                            onClick={() => setShowZoom(false)}
                        >
                            <button
                                className="zoom-close-btn"
                                onClick={() => setShowZoom(false)}
                            >
                                ×
                            </button>

                            <TransformWrapper
                                initialScale={1}
                                minScale={1}
                                maxScale={4}
                                wheel={{ step: 0.2 }}
                                doubleClick={{ mode: "toggle" }}
                            >
                                {({ zoomIn, zoomOut, resetTransform }) => (
                                    <>
                                        <div className="zoom-controls">
                                            <button onClick={(e) => {
                                                e.stopPropagation();
                                                zoomIn();
                                            }}>+</button>

                                            <button onClick={(e) => {
                                                e.stopPropagation();
                                                zoomOut();
                                            }}>−</button>

                                            <button onClick={(e) => {
                                                e.stopPropagation();
                                                resetTransform();
                                            }}>Reset</button>
                                        </div>

                                        <TransformComponent>
                                            <img
                                                src={selectedImage}
                                                alt={product.product_name}
                                                onClick={(e) => e.stopPropagation()}
                                            />
                                        </TransformComponent>
                                    </>
                                )}
                            </TransformWrapper>
                        </div>
                    )}
                </div>



                {/* RIGHT - PRODUCT INFORMATION */}

                <div className="product-details-section">


                    <p className="product-category">
                        {product.category_name}
                    </p>


                    <h1 className="product-title">
                        {product.product_name}
                    </h1>


                    <p className="product-description">
                        {product.description}
                    </p>



                    {/* PRICE */}

                    {currentSize && (

                        <div className="product-price-section">

                            <h2 className="product-offer-price">
                                ₹{offerPrice.toFixed(2)}
                            </h2>

                            {offerPercentage > 0 && (

                                <>
                                    <span className="product-original-price">
                                        ₹{originalPrice.toFixed(2)}
                                    </span>

                                    <span className="product-offer-badge">
                                        {offerPercentage}% OFF
                                    </span>
                                </>

                            )}

                        </div>

                    )}



                    {/* SIZE SELECTION */}

                    <div className="product-size-section">

                        <h3>Select Size</h3>

                        <div className="product-size-options">

                            {sizes.map((size) => (

                                <button
                                    key={size.id}
                                    disabled={size.stock_quantity <= 0}
                                    className={`product-size-btn ${
                                        selectedSize === size.id
                                            ? "selected"
                                            : ""
                                    }`}
                                    onClick={() => {

                                        setSelectedSize(size.id);

                                        setQuantity(1);

                                    }}
                                >

                                    {size.size}

                                </button>

                            ))}

                        </div>

                    </div>

                  



                    {/* STOCK STATUS */}

                    {currentSize && (

                        <div className="product-stock-status">

                            {currentSize.stock_quantity > 0 ? (

                                <span className="in-stock">
                                    In Stock
                                </span>

                            ) : (

                                <span className="out-of-stock">
                                    Out of Stock
                                </span>

                            )}

                        </div>

                    )}



                    {/* QUANTITY */}

                    <div className="product-quantity-section">

                        <h3>Quantity</h3>

                        <div className="quantity-control">

                            <button
                                onClick={decreaseQuantity}
                                disabled={quantity <= 1}
                            >
                                -
                            </button>

                            <span>{quantity}</span>

                            <button
                                onClick={increaseQuantity}
                                disabled={
                                    !currentSize ||
                                    quantity >= maxQuantity
                                }
                            >
                                +
                            </button>

                        </div>

                    </div>



                    {/* TOTAL PRICE */}

                    {currentSize && (

                        <div className="product-total-price">

                            Total: ₹{(offerPrice * quantity).toFixed(2)}

                        </div>

                    )}



                    {/* ADD TO CART */}



                    <button
                        className="add-to-cart-btn"
                        onClick={() => {
                                if (!isAuthenticated) {
                                    navigate("/login");
                                    return;
                                }

                                handleAddToCart();
                            }}               
                                disabled={
                            !currentSize ||
                            availableStock <= 0 ||
                            addLoading ||
                            cartLoading
                        }
                    >
                        {addLoading ? "Adding..." : "Add To Cart"}
                    </button>


                      {/* ADD TO WISHLIST */}

                                
            {(() => {
                const productSizeId = currentSize?.id;

                const isWishlisted = wishlist?.items?.some(
                    (item) =>
                        Number(item.product_size) === Number(productSizeId)
                );

                return (
                    <button
                        type="button"
                        className={`wishlist-button ${
                            isWishlisted ? "active" : ""
                        }`}
                        aria-label={
                            isWishlisted
                                ? "Remove from wishlist"
                                : "Add to wishlist"
                        }
                        title={
                            isWishlisted
                                ? "Remove from wishlist"
                                : "Add to wishlist"
                        }
                        disabled={
                            !currentSize ||
                            processingWishlistId === productSizeId
                        }
                        onClick={() => {
                            if (!isAuthenticated) {
                                navigate("/login");
                                return;
                            }

                            handleWishlistToggle();
                        }}
                    >
                        <Heart
                            size={20}
                            fill={isWishlisted ? "#D4AF37" : "none"}
                            color="#D4AF37"
                        />
                    </button>
                );
            })()}



                </div>

            </div>


            {/* PRODUCT REVIEWS AND RATINGS */}

            <ProductReviews
                productId={productId}
                isAuthenticated={isAuthenticated}
            />

            <RelatedProduct
                products={relatedProducts}
                categoryId={categoryId}
            />





            {/* CART CONFIRMATION POPUP */}

                        
            {/* CART CONFIRMATION POPUP */}

            {showCartConfirm && selectedCartProduct && (

                <div className="cart-confirm-overlay">

                    <div className="cart-confirm-modal">

                        <div className="cart-confirm-icon">
                            <span><ShoppingCart size={20}/></span>
                        </div>

                        <span className="cart-confirm-subtitle">
                            FRAGRANCE COLLECTION
                        </span>

                        <h2>Increase Quantity</h2>

                        <p className="cart-confirm-description">
                            This product is already in your shopping bag.
                        </p>

                        {/* PRODUCT DETAILS */}

                        <div className="cart-confirm-product">

                            <h3>
                                {selectedCartProduct.productName}
                            </h3>

                            <span>
                                {selectedCartProduct.size} ml
                            </span>

                        </div>

                        {/* CURRENT QUANTITY */}

                        <div className="cart-confirm-quantity">

                            <span>Current Quantity</span>

                            <strong>
                                {selectedCartProduct.currentQuantity}
                            </strong>

                        </div>

                        {/* ADDITIONAL QUANTITY */}

                        <div className="cart-confirm-quantity">

                            <span>Additional Quantity</span>

                            <strong>
                                +{selectedCartProduct.requestedQuantity}
                            </strong>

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
                                disabled={addLoading}
                                onClick={handleConfirmCartIncrease}
                            >
                                {addLoading ? "ADDING..." : "YES, INCREASE"}
                            </button>

                        </div>

                        <span className="cart-confirm-footer">
                            ELEVATE YOUR EVERYDAY EXPERIENCE
                        </span>

                    </div>

                </div>

            )}



        </div>

    );

}

export default ProductInfo;
