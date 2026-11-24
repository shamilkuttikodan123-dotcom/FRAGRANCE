
import React, { useEffect, useState } from "react";

import { useParams, useNavigate } from "react-router-dom";
import RelatedProduct from "./RelatedProduct";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../../../features/user/cartSlice";
import {
    fetchProductDetail,
    clearProductDetail
} from "../../../features/user/userProductSlice";
import "./ProductInfo.css";
import { useToast } from "../../../components/Home page/common/ToastContext";
import Loading from "../../../components/Home page/Loading";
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

    const { addLoading } = useSelector(
        (state) => state.cartItem
    );


    // LOCAL STATE

    const [selectedImage, setSelectedImage] = useState(null);

    const [selectedSize, setSelectedSize] = useState(null);

    const [quantity, setQuantity] = useState(1);

    const [showZoom, setShowZoom] = useState(false);


    // FETCH PRODUCT DETAILS

    useEffect(() => {

        dispatch(fetchProductDetail(productId));

        return () => {
            dispatch(clearProductDetail());
        };

    }, [dispatch, productId]);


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

    const offerPercentage =
        product.is_product_offer_active
            ? Number(product.product_offer_percentage || 0)
            : 0;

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




    const handleAddToCart = async () => {

    if (!currentSize) {
        return;
    }

    if (quantity > maxQuantity) {
        return;
    }

    try {

        await dispatch(
            addToCart({
                product_id: product.id,
                product_size_id: currentSize.id,
                quantity: quantity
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

                            <img
                                src={selectedImage}
                                alt={product.product_name}
                                onClick={(e) => e.stopPropagation()}
                            />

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
                            addLoading
                        }
                    >
                        {addLoading ? "Adding..." : "Add To Cart"}
                    </button>


                </div>

            </div>
            <RelatedProduct
                products={relatedProducts}
                categoryId={categoryId}
            />

        </div>

    );

}

export default ProductInfo;
