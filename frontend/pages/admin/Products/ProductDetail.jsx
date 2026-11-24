
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
    fetchProductDetails,
    clearSelectedProduct,
    clearProductError,
    toggleProductStatus

} from "../../../features/adminfeatures/productSlice";
import './ProductDetails.css'
function ProductDetail() {

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { productId } = useParams();

    const {
        selectedProduct,
        detailsLoading,
        error,
        statusError

    } = useSelector((state) => state.product);

    // Selected image
    const [selectedImage, setSelectedImage] = useState(null);


    const [showStatusPopup, setShowStatusPopup] = useState(false);
    const [statusUpdating, setStatusUpdating] = useState(false);


    const handleToggleProductStatus = async () => {

            try {
                setStatusUpdating(true);

                await dispatch(
                    toggleProductStatus({
                        productId: product.id,
                        is_active: !product.is_active
                    })
                ).unwrap();

                setShowStatusPopup(false);

            } catch (error) {
                console.error("Product status update failed:", error);
            } finally {
                setStatusUpdating(false);
            }

        };

    // Backend response:
        const product = selectedProduct;
    // Fetch product details
    useEffect(() => {

        dispatch(clearSelectedProduct());
        dispatch(clearProductError());

        dispatch(fetchProductDetails(productId));

    }, [dispatch, productId]);

    // Set primary image as selected image
    useEffect(() => {

        if (product?.images?.length > 0) {

            const primaryImage = product.images.find(
                (image) => image.is_primary
            );

            setSelectedImage(
                primaryImage?.image_url ||
                product.images[0].image_url
            );

        }

    }, [product]);

    // Currency formatting
    const formatPrice = (price) => {

        if (price === null || price === undefined) {
            return "—";
        }

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(Number(price));

    };

    // Date formatting
    const formatDate = (date) => {

        if (!date) return "—";

        return new Date(date).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

    };

    // Calculate offer price
    const getOfferPrice = (price) => {

        if (!product?.is_product_offer_active) {
            return null;
        }

        const percentage = Number(
            product.product_offer_percentage
        );

        return Number(price) -
            (Number(price) * percentage / 100);

    };

    // Loading
    if (detailsLoading) {

        return (
            <div className="product-detail-page">
                <div className="product-detail-loading">
                    <div className="product-detail-spinner"></div>
                    <p>Loading product details...</p>
                </div>
            </div>
        );

    }

    // Error
    if (error) {

        return (
            <div className="product-detail-page">

                <button
                    className="detail-back-btn"
                    onClick={() => navigate("/admin/products")}
                >
                    ← Back to Products
                </button>

                <div className="product-detail-error">
                    <h2>Unable to load product</h2>
                    <p>{error}</p>

                    <button
                        onClick={() => {
                            dispatch(clearProductError());
                            dispatch(fetchProductDetails(productId));
                        }}
                    >
                        Try Again
                    </button>
                </div>

            </div>
        );

    }

    if (!product) {
        return null;
    }

    // Active variants
    const activeSizes = product.sizes?.filter(
        (size) => size.is_active
    ) || [];

    // Total stock
    const totalStock = activeSizes.reduce(
        (total, size) => total + Number(size.stock_quantity),
        0
    );

    return (

        <div className="product-detail-page">

            {/* HEADER */}
            <div className="product-detail-header">

                <div>
                    <button
                        className="detail-back-btn"
                        onClick={() => navigate("/admin/products")}
                    >
                        ← Back to Products
                    </button>

                    <h1>Product Details</h1>

                    <p>
                        View complete information about this product
                    </p>
                </div>

                <div className="product-detail-header-actions">

                {/* ACTIVATE / DEACTIVATE BUTTON */}
              <button
                    type="button"
                    className={`product-toggle-btn ${
                        product.is_active ? "deactivate" : "activate"
                    }`}
                    onClick={() => setShowStatusPopup(true)}
                >
                    {product.is_active
                        ? "Deactivate Product"
                        : "Activate Product"}
                </button>

                {/* EDIT BUTTON */}
                <button
                    className="detail-edit-btn"
                    onClick={() =>
                        navigate(`/admin/products/${product.id}/edit/`)
                    }
                >
                    Edit Product
                </button>

                </div>

            </div>


            {/* PRODUCT MAIN SECTION */}
            <div className="product-detail-main">

                {/* IMAGE SECTION */}
                <div className="product-detail-image-section">

                    <div className="product-main-image">

                        {selectedImage ? (

                            <img
                                src={selectedImage}
                                alt={product.product_name}
                            />

                        ) : (

                            <div className="no-product-image">
                                No Image Available
                            </div>

                        )}

                    </div>


                    {/* IMAGE THUMBNAILS */}
                    <div className="product-image-gallery">

                        {product.images?.map((image) => (

                            <button
                                key={image.id}
                                type="button"
                                className={`product-thumbnail ${
                                    selectedImage === image.image_url
                                        ? "selected"
                                        : ""
                                }`}
                                onClick={() =>
                                    setSelectedImage(image.image_url)
                                }
                            >

                                <img
                                    src={image.image_url}
                                    alt={product.product_name}
                                />

                                {image.is_primary && (
                                    <span className="primary-image-label">
                                        Primary
                                    </span>
                                )}

                            </button>

                        ))}

                    </div>

                </div>


                {/* PRODUCT INFORMATION */}
                <div className="product-detail-info">

                    <div className="product-detail-title-row">

                        <div>
                            <span className="product-id">
                                PRODUCT ID: #{product.id}
                            </span>

                            <h2>{product.product_name}</h2>

                            <p className="product-detail-category">
                                {product.category_name || "No Category"}
                            </p>
                        </div>

                        <span
                            className={`detail-active-badge ${
                                product.is_active
                                    ? "active"
                                    : "inactive"
                            }`}
                        >
                            {product.is_active ? "Active" : "Inactive"}
                        </span>

                    </div>


                    <div className="product-detail-divider"></div>


                    {/* DESCRIPTION */}
                    <div className="detail-info-block">

                        <h3>Description</h3>

                        <p>
                            {product.description || "No description available."}
                        </p>

                    </div>


                    {/* OFFER */}
                    <div className="detail-info-block">

                        <h3>Product Offer</h3>

                        {product.is_product_offer_active ? (

                            <div className="detail-offer-info">

                                <span className="offer-active-label">
                                    Offer Active
                                </span>

                                <strong>
                                    {product.product_offer_percentage}% OFF
                                </strong>

                            </div>

                        ) : (

                            <span className="offer-inactive-label">
                                No active offer
                            </span>

                        )}

                    </div>


                    <div className="product-detail-divider"></div>


                    {/* STOCK SUMMARY */}
                    <div className="detail-stock-summary">

                        <div>
                            <span>Total Stock</span>
                            <strong>{totalStock}</strong>
                        </div>

                        <div>
                            <span>Stock Status</span>

                            <strong
                                className={
                                    product.status === "In Stock"
                                        ? "stock-in"
                                        : "stock-out"
                                }
                            >
                                {product.status}
                            </strong>
                        </div>

                        <div>
                            <span>Total Images</span>
                            <strong>{product.images?.length || 0}</strong>
                        </div>

                    </div>

                </div>

            </div>


            {/* VARIANTS SECTION */}
            <div className="product-variants-card">

                <div className="detail-section-header">
                    <div>
                        <h2>Product Variants</h2>
                        <p>Available sizes, prices and stock quantities</p>
                    </div>

                    <span className="variant-count">
                        {product.sizes?.length || 0} Variants
                    </span>
                </div>


                {product.sizes?.length > 0 ? (

                    <div className="variant-table-wrapper">

                        <table className="variant-table">

                            <thead>
                                <tr>
                                    <th>SIZE</th>
                                    <th>PRICE</th>
                                    <th>OFFER PRICE</th>
                                    <th>STOCK</th>
                                    <th>STATUS</th>
                                </tr>
                            </thead>

                            <tbody>

                                {product.sizes.map((variant) => {

                                    const offerPrice = getOfferPrice(
                                        variant.price
                                    );

                                    return (

                                        <tr key={variant.id}>

                                        <td>
                                            <div className="variant-size-cell">
                                                <strong>{variant.size}</strong>

                                                {variant.is_primary && (
                                                    <span className="primary-variant-badge">
                                                        Primary
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                            <td>
                                                {formatPrice(variant.price)}
                                            </td>

                                            <td>

                                                {offerPrice !== null ? (

                                                    <div className="variant-offer-price">
                                                        <strong>
                                                            {formatPrice(offerPrice)}
                                                        </strong>

                                                        <small>
                                                            {product.product_offer_percentage}% OFF
                                                        </small>
                                                    </div>

                                                ) : (
                                                    "—"
                                                )}

                                            </td>

                                            <td>
                                                {variant.stock_quantity}
                                            </td>

                                            <td>

                                                <span
                                                    className={`variant-status ${
                                                        variant.is_active
                                                            ? "active"
                                                            : "inactive"
                                                    }`}
                                                >
                                                    {variant.is_active
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>

                                            </td>

                                        </tr>

                                    );

                                })}

                            </tbody>

                        </table>

                    </div>

                ) : (

                    <div className="variant-empty">
                        No variants available.
                    </div>

                )}

            </div>


            {/* PRODUCT IMAGE DETAILS */}
            <div className="product-variants-card">

                <div className="detail-section-header">
                    <div>
                        <h2>Product Information</h2>
                        <p>Product creation and modification details</p>
                    </div>
                </div>

                <div className="product-meta-grid">

                    <div>
                        <span>Product ID</span>
                        <strong>#{product.id}</strong>
                    </div>

                    <div>
                        <span>Category</span>
                        <strong>{product.category_name || "—"}</strong>
                    </div>

                    <div>
                        <span>Created At</span>
                        <strong>{formatDate(product.created_at)}</strong>
                    </div>

                    <div>
                        <span>Last Updated</span>
                        <strong>{formatDate(product.updated_at)}</strong>
                    </div>

                </div>

            </div>



            {/* ACTIVATE / DEACTIVATE CONFIRMATION POPUP */}
                {showStatusPopup && (

                    <div className="status-popup-overlay">

                        <div className="status-popup">

                            <div className="status-popup-icon">
                                {product.is_active ? "!" : "✓"}
                            </div>

                            <h2>
                                {product.is_active
                                    ? "Deactivate Product?"
                                    : "Activate Product?"}
                            </h2>

                            <p>
                                {product.is_active
                                    ? "Are you sure you want to deactivate this product? It will no longer be available as an active product."
                                    : "Are you sure you want to activate this product again?"}
                            </p>

                            {statusError && (
                                <p className="status-popup-error">
                                    {typeof statusError === "string"
                                        ? statusError
                                        : statusError.message || "Something went wrong."}
                                </p>
                            )}

                            <div className="status-popup-actions">

                                <button
                                    type="button"
                                    className="status-cancel-btn"
                                    onClick={() => {
                                        setShowStatusPopup(false);
                                    }}
                                    disabled={statusUpdating}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className={`status-confirm-btn ${
                                        product.is_active ? "deactivate" : "activate"
                                    }`}
                                    onClick={handleToggleProductStatus}
                                    disabled={statusUpdating}
                                >
                                    {statusUpdating
                                        ? "Please wait..."
                                        : product.is_active
                                            ? "Yes, Deactivate"
                                            : "Yes, Activate"}
                                </button>

                            </div>

                        </div>

                    </div>

                )}

        </div>

    );

}

export default ProductDetail;
