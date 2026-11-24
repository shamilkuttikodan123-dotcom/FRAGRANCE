
import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { createProduct,clearProductError } from "../../../features/adminfeatures/productSlice";
import Cropper from "react-easy-crop";
import { getCroppedImg } from "../../../src/utils/cropImage";
import { fetchCategories } from "../../../features/adminfeatures/categorySlice";
import "./AddProduct.css";

function AddProduct() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const { submitting, error, successMessage } = useSelector(
        (state) => state.product
    );

    // ------------------------------------------
    // FORM STATES
    // ------------------------------------------

    const [categories, setCategories] = useState([]);
    const [categoryLoading, setCategoryLoading] = useState(false);
    const [categoryError, setCategoryError] = useState("");

    const [productName, setProductName] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");

    const [isActive, setIsActive] = useState("true");

    const [offerActive, setOfferActive] = useState(false);
    const [offerPercentage, setOfferPercentage] = useState("");

    const [maxPurchaseQuantity, setMaxPurchaseQuantity] = useState("5");

    const [ImageError,setImageError]=useState('')
    const [VariantError,setVariantError]=useState('')


    const [images, setImages] = useState([
        { file: null, is_primary: true },
        { file: null, is_primary: false },
        { file: null, is_primary: false }
    ]);

    const [sizes, setSizes] = useState([
        {
            size: "",
            price: "",
            stock_quantity: "",
            is_primary: true,
            is_active: true
        }
    ]);

    // ------------------------------------------
    // IMAGE CROPPING STATES
    // ------------------------------------------

    const [cropImage, setCropImage] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [activeImageIndex, setActiveImageIndex] = useState(null);

    // ------------------------------------------
    // BACKEND ERRORS
    // ------------------------------------------

    const backendErrors = error?.error || {};
        const clearErrors = () => {
        dispatch(clearProductError());
        setImageError("");
        setVariantError("");
    };

    // ------------------------------------------
    // FETCH CATEGORIES
    // ------------------------------------------

    useEffect(() => {
        const getCategories = async () => {
            setCategoryLoading(true);
            setCategoryError("");

            try {
                const response = await dispatch(
                    fetchCategories({
                        page: 1,
                        page_size: 50
                    })
                ).unwrap();

                setCategories(response.results || []);
            } catch (err) {
                setCategoryError(
                    err?.message || "Failed to load categories."
                );
            } finally {
                setCategoryLoading(false);
            }
        };

        getCategories();
    }, [dispatch]);

    // ------------------------------------------
    // IMAGE CROPPING
    // ------------------------------------------

    const handleCropComplete = (_, croppedPixels) => {
        setCroppedAreaPixels(croppedPixels);
    };

    const handleCropSave = async () => {
        try {
            if (!croppedAreaPixels || activeImageIndex === null) {
                return;
            }

            const croppedBlob = await getCroppedImg(
                cropImage.url,
                croppedAreaPixels,
                800
            );

            const croppedFile = new File(
                [croppedBlob],
                cropImage.name.replace(/\.[^/.]+$/, "") + ".jpg",
                {
                    type: "image/jpeg"
                }
            );

            setImages((previousImages) =>
                previousImages.map((image, index) => {
                    if (index === activeImageIndex) {
                        return {
                            ...image,
                            file: croppedFile
                        };
                    }

                    return image;
                })
            );

            URL.revokeObjectURL(cropImage.url);

            setCropImage(null);
            setActiveImageIndex(null);
            setCroppedAreaPixels(null);

        } catch (err) {
            console.error("Image cropping failed:", err);
        }
    };

    const handleImageChange = (index, file) => {
        if (!file) return;

        const imageUrl = URL.createObjectURL(file);

        setActiveImageIndex(index);

        setCropImage({
            url: imageUrl,
            name: file.name
        });

        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCroppedAreaPixels(null);
    };

    const handleAddImage = () => {
        clearErrors();
        setImages((previousImages) => [
            ...previousImages,
            {
                file: null,
                is_primary: false
            }
        ]);
    };

    const handleRemoveImage = (index) => {

            // Minimum 3 image boxes must remain
            if (images.length <= 3) {
                return setImageError('Must contain three images')
            }
        setImages((previousImages) => {
            const updatedImages = previousImages.filter(
                (_, imageIndex) => imageIndex !== index
            );

            const hasUploadedPrimary = updatedImages.some(
                (image) => image.file && image.is_primary
            );

            if (!hasUploadedPrimary) {
                const firstUploadedIndex = updatedImages.findIndex(
                    (image) => image.file !== null
                );

                return updatedImages.map((image, imageIndex) => ({
                    ...image,
                    is_primary: imageIndex === firstUploadedIndex
                }));
            }

            return updatedImages;
        });
    };

    const handleSetPrimary = (index) => {
        setImages((previousImages) =>
            previousImages.map((image, imageIndex) => ({
                ...image,
                is_primary: imageIndex === index
            }))
        );
    };

    // ------------------------------------------
    // VARIANT HANDLERS
    // ------------------------------------------

    const handleSizeChange = (index, field, value) => {
        setSizes((previousSizes) => {
            const updatedSizes = [...previousSizes];

            updatedSizes[index] = {
                ...updatedSizes[index],
                [field]: value
            };

            return updatedSizes;
        });
    };

        const handleAddSize = () => {
            clearErrors();

            setSizes((previousSizes) => [
                ...previousSizes,
                {
                    size: "",
                    price: "",
                    stock_quantity: "",
                    is_primary: false,
                    is_active: true
                }
            ]);
        };
        const handleRemoveSize = (index) => {
            if (sizes.length <= 1) {
                return setVariantError("At least one variant is required.");
            }

            setSizes((previousSizes) => {
                const updatedSizes = previousSizes.filter(
                    (_, sizeIndex) => sizeIndex !== index
                );

                const hasPrimary = updatedSizes.some(
                    (variant) => variant.is_primary
                );

                if (!hasPrimary) {
                    const firstActiveIndex = updatedSizes.findIndex(
                        (variant) => variant.is_active
                    );

                    const primaryIndex =
                        firstActiveIndex !== -1 ? firstActiveIndex : 0;

                    return updatedSizes.map((variant, variantIndex) => ({
                        ...variant,
                        is_primary: variantIndex === primaryIndex
                    }));
                }

                return updatedSizes;
            });

            clearErrors();
        };


    const handleSetPrimaryVariant = (index) => {
    setSizes((previousSizes) =>
        previousSizes.map((variant, variantIndex) => ({
            ...variant,
            is_primary: variantIndex === index
        }))
    );

    clearErrors();
};

    // ------------------------------------------
    // FORM SUBMIT
    // ------------------------------------------

    const handleSubmit = async (event) => {
        event.preventDefault();
        setImageError('')
        setVariantError('')

        const formData = new FormData();

        // Basic information
        formData.append("product_name", productName);
        formData.append("category", category);
        formData.append("description", description);

        // Product offer
        formData.append(
            "is_product_offer_active",
            String(offerActive)
        );

        formData.append(
            "product_offer_percentage",
            offerActive ? offerPercentage : "0"
        );

        // Product status
        formData.append("is_active", isActive);
        formData.append("max_purchase_quantity", maxPurchaseQuantity);

        // Images
        const uploadedImages = images.filter(
            (image) => image.file !== null
        );

        const imageData = uploadedImages.map((item, index) => ({
            is_primary: item.is_primary,
            image_key: `image_${index}`
        }));

        formData.append("images", JSON.stringify(imageData));

        uploadedImages.forEach((item, index) => {
            formData.append(`image_${index}`, item.file);
        });

        // Variants
        const variantData = sizes.map((variant) => ({
            size: String(variant.size ?? "").trim(),
            price: variant.price,
            stock_quantity: variant.stock_quantity,
            is_primary: variant.is_primary,
            is_active: variant.is_active
        }));

        formData.append("sizes", JSON.stringify(variantData));

        // Send to backend
        try {
            await dispatch(createProduct(formData)).unwrap();

            navigate("/admin/products");

        } catch (err) {
            console.error("Product creation failed:", err);
        }
    };

    // ------------------------------------------
    // JSX
    // ------------------------------------------

    return (
        <div className="add-product-page">

            {/* IMAGE CROP MODAL */}

            {cropImage && (
                <div className="crop-modal-overlay">
                    <div className="crop-modal">

                        <h2>Crop Product Image</h2>

                        <div className="crop-container">
                            <Cropper
                                image={cropImage.url}
                                crop={crop}
                                zoom={zoom}
                                aspect={1}
                                onCropChange={setCrop}
                                onZoomChange={setZoom}
                                onCropComplete={handleCropComplete}
                            />
                        </div>

                        <div className="crop-zoom-control">
                            <label>Zoom</label>

                            <input
                                type="range"
                                min={1}
                                max={3}
                                step={0.1}
                                value={zoom}
                                onChange={(event) =>
                                    setZoom(Number(event.target.value))
                                }
                            />
                        </div>

                        <div className="crop-actions">

                            <button
                                type="button"
                                onClick={() => {
                                    URL.revokeObjectURL(cropImage.url);
                                    setCropImage(null);
                                    setActiveImageIndex(null);
                                    setCroppedAreaPixels(null);
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleCropSave}
                            >
                                Crop & Save
                            </button>

                        </div>
                    </div>
                </div>
            )}

            {/* HEADER */}

            <div className="add-product-header">

                <div>
                    <h1>Add Product</h1>
                    <p>Add a new product to your store</p>
                </div>

                <button
                    type="button"
                    className="back-product-btn"
                    onClick={() => navigate("/admin/products")}
                >
                    ← Back to Products
                </button>

            </div>

            <form onSubmit={handleSubmit} noValidate>

                {/* SUCCESS MESSAGE */}

                {successMessage && (
                    <div className="add-product-success">
                        {successMessage}
                    </div>
                )}

                {/* GENERAL BACKEND ERROR */}

                {typeof error?.error === "string" && (
                    <div className="field-error">
                        {error.error}
                    </div>
                )}

                {/* BASIC INFORMATION */}

                <section className="add-product-section">

                    <div className="add-section-heading">
                        <h2>Basic Information</h2>
                        <p>Enter the basic details of your product.</p>
                    </div>

                    <div className="add-product-form-grid">

                        {/* PRODUCT NAME */}

                        <div className="add-form-group">

                            <label>
                                Product Name <span>*</span>
                            </label>

                            <input
                                type="text"
                                value={productName}
                                onChange={(event) =>{
                                    setProductName(event.target.value);
                                    clearErrors()
                                }}
                                placeholder="Enter product name"
                            />

                            {backendErrors.product_name?.[0] && (
                                <small className="field-error">
                                    {backendErrors.product_name[0]}
                                </small>
                            )}

                        </div>

                        {/* CATEGORY */}

                        <div className="add-form-group">

                            <label>
                                Category <span>*</span>
                            </label>

                            <select
                                value={category}
                                onChange={(event) =>{
                                    setCategory(event.target.value);
                                     clearErrors()
                                }}
                            >

                                <option value="">
                                    {categoryLoading
                                        ? "Loading categories..."
                                        : "Select category"}
                                </option>

                                {categories.map((item) => (
                                    <option
                                        key={item.id}
                                        value={item.id}
                                    >
                                        {item.category_name}
                                    </option>
                                ))}

                            </select>

                            {backendErrors.category?.[0] && (
                                <small className="field-error">
                                    {backendErrors.category[0]}
                                </small>
                            )}

                            {categoryError && (
                                <small className="field-error">
                                    {categoryError}
                                </small>
                            )}

                        </div>

                        {/* DESCRIPTION */}

                        <div className="add-form-group full-width">

                            <label>
                                Description <span>*</span>
                            </label>

                            <textarea
                                value={description}
                                onChange={(event) =>{
                                    setDescription(event.target.value)
                                     clearErrors()
                                }}
                                placeholder="Write product description..."
                                rows="5"
                            />

                            {backendErrors.description?.[0] && (
                                <small className="field-error">
                                    {backendErrors.description[0]}
                                </small>
                            )}

                        </div>

                        {/* MAX PURCHASE QUANTITY */}

                        <div className="add-form-group">

                            <label>
                                Max Purchase Quantity <span>*</span>
                            </label>

                            <input
                                type="number"
                                min="1"
                                value={maxPurchaseQuantity}
                                onChange={(event) => {
                                    setMaxPurchaseQuantity(event.target.value);
                                    clearErrors();
                                }}
                                placeholder="Enter maximum quantity"
                            />

                            {backendErrors.max_purchase_quantity?.[0] && (
                                <small className="field-error">
                                    {backendErrors.max_purchase_quantity[0]}
                                </small>
                            )}

                        </div>

                    </div>
                </section>

                {/* PRODUCT IMAGES */}

                <section className="add-product-section">

                    <div className="add-section-heading">
                        <h2>Product Images</h2>
                        <p>
                            Upload at least 3 images and select one primary image.
                        </p>
                    </div>

                    <div className="image-upload-grid">

                        {images.map((image, index) => (
                            <div
                                className="image-upload-card"
                                key={index}
                            >

                                <div className="image-preview">

                                    {image.file ? (
                                        <img
                                            src={URL.createObjectURL(image.file)}
                                            alt={`Product ${index + 1}`}
                                        />
                                    ) : (
                                        <div className="image-placeholder">
                                            <span>＋</span>
                                            <p>Upload Image</p>
                                        </div>
                                    )}

                                </div>

                                <label className="image-file-label">
                                    Choose Image

                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(event) => {
                                            handleImageChange(
                                                index,
                                                event.target.files[0]
                                            );

                                            event.target.value = "";
                                             clearErrors()
                                        }}
                                    />
                                </label>

                                <label className="primary-image-label">

                                    <input
                                        type="radio"
                                        name="primaryImage"
                                        checked={image.is_primary}
                                        disabled={!image.file}
                                        onChange={() =>{
                                            handleSetPrimary(index);
                                             clearErrors()
                                        }}
                                    />

                                    Primary Image

                                </label>

                                {image.is_primary && (
                                    <span className="primary-image-badge">
                                        Primary
                                    </span>
                                )}

                                <button
                                    type="button"
                                    className="remove-image-btn"
                                    onClick={() =>{ handleRemoveImage(index)}}
                                >
                                    Remove
                                </button>

                            </div>
                        ))}

                    </div>


                    {/* IMAGE ERRORS */}

                    {backendErrors.images?.non_field_errors?.[0] && (
                        <small className="field-error">
                            {backendErrors.images.non_field_errors[0]}
                        </small>
                    )}
                    {
                        ImageError&&(
                             <small className="field-error">
                            {ImageError}
                        </small>
                        )
                    }

                    <button
                        type="button"
                        className="add-more-image-btn"
                        onClick={handleAddImage}
                    >
                        + Add More Images
                    </button>

                </section>

                {/* PRODUCT VARIANTS */}

                <section className="add-product-section">

                    <div className="add-section-heading">
                        <h2>Product Variants</h2>
                        <p>
                            Add sizes, prices and stock quantities.
                        </p>
                    </div>

                    {sizes.map((variant, index) => (
                        <div
                            className="variant-row"
                            key={index}
                        >

                            <div className="variant-number">
                                Variant {index + 1}
                            </div>

                            <div className="variant-fields">

                                {/* SIZE */}

                                <div className="add-form-group">

                                    <label>
                                        Size <span>*</span>
                                    </label>

                                    <input
                                        type="text"
                                        value={variant.size}
                                        onChange={(event) =>{
                                            handleSizeChange(
                                                index,
                                                "size",
                                                event.target.value
                                            );
                                             clearErrors()
                                        }}
                                        placeholder="e.g. 50 ml"
                                    />

                                    {backendErrors.sizes?.[index]?.size?.[0] && (
                                        <small className="field-error">
                                            {backendErrors.sizes[index].size[0]}
                                        </small>
                                    )}

                                </div>

                                {/* PRICE */}

                                <div className="add-form-group">

                                    <label>
                                        Price (₹) <span>*</span>
                                    </label>

                                    <input
                                        type="number"
                                        value={variant.price}
                                        onChange={(event) =>{
                                            handleSizeChange(
                                                index,
                                                "price",
                                                event.target.value
                                            );
                                             clearErrors()
                                        }}
                                        placeholder="Enter price"
                                    />

                                    {backendErrors.sizes?.[index]?.price?.[0] && (
                                        <small className="field-error">
                                            {backendErrors.sizes[index].price[0]}
                                        </small>
                                    )}

                                </div>

                                {/* STOCK QUANTITY */}

                                <div className="add-form-group">

                                    <label>
                                        Stock Quantity <span>*</span>
                                    </label>

                                    <input
                                        type="number"
                                        value={variant.stock_quantity}
                                        onChange={(event) =>{
                                            handleSizeChange(
                                                index,
                                                "stock_quantity",
                                                event.target.value
                                            );
                                             clearErrors()
                                        }}
                                        placeholder="Enter stock"
                                    />

                                    {backendErrors.sizes?.[index]?.stock_quantity?.[0] && (
                                        <small className="field-error">
                                            {backendErrors.sizes[index].stock_quantity[0]}
                                        </small>
                                    )}

                                </div>

                                {/* ACTIVE */}

                                <div className="variant-active">

                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={variant.is_active}
                                            onChange={(event) =>{
                                                handleSizeChange(
                                                    index,
                                                    "is_active",
                                                    event.target.checked
                                                );
                                                 clearErrors()
                                            }}
                                        />

                                        Active
                                    </label>

                                </div>

                                {/* PRIMARY VARIANT */}

                                    <div className="variant-primary">

                                        <label>
                                            <input
                                                type="radio"
                                                name="primaryVariant"
                                                checked={variant.is_primary}
                                                disabled={!variant.is_active}
                                                onChange={() => handleSetPrimaryVariant(index)}
                                            />

                                            Primary Variant
                                        </label>

                                        {variant.is_primary && (
                                            <span className="primary-image-badge">
                                                Primary
                                            </span>
                                        )}

                                    </div>

                            </div>

                            <button
                                type="button"
                                className="remove-variant-btn"
                                onClick={() => {handleRemoveSize(index)}}
                            >
                                Remove Variant
                            </button>

                        </div>
                    ))}


                      {/* DUPLICATE SIZE / GENERAL SIZE ERRORS */}

                        {Array.isArray(backendErrors.sizes) &&
                            typeof backendErrors.sizes[0] === "string" && (
                                <small className="field-error">
                                    {backendErrors.sizes[0]}
                                </small>
                            )}

                        {backendErrors.sizes?.non_field_errors?.[0] && (
                            <small className="field-error">
                                {backendErrors.sizes.non_field_errors[0]}
                            </small>
                        )}

                        {VariantError && (
                            <small className="field-error">
                                {VariantError}
                            </small>
                        )}
                        
                    <button
                        type="button"
                        className="add-variant-btn"
                        onClick={handleAddSize}
                    >
                        + Add Variant
                    </button>

                </section>

                {/* PRODUCT OFFER */}

                <section className="add-product-section">

                    <div className="add-section-heading">
                        <h2>Product Offer</h2>
                        <p>
                            Enable an offer for this product.
                        </p>
                    </div>

                    <div className="offer-toggle-row">

                        <label className="offer-toggle">

                            <input
                                type="checkbox"
                                checked={offerActive}
                                onChange={(event) =>{
                                    setOfferActive(event.target.checked);
                                    clearErrors();

                                }}
                            />

                            <span className="toggle-slider"></span>

                        </label>

                        <div>
                            <strong>Enable Product Offer</strong>

                            <p>
                                {offerActive
                                    ? "Product offer is enabled."
                                    : "Product offer is disabled."}
                            </p>
                        </div>

                    </div>

                    {offerActive && (
                        <div className="add-form-group offer-percentage-field">

                            <label>
                                Offer Percentage (%) <span>*</span>
                            </label>

                            <input
                                type="number"
                                value={offerPercentage}
                                onChange={(event) =>{
                                    setOfferPercentage(event.target.value);
                                     clearErrors()
                                }}
                                placeholder="Enter offer percentage"
                            />

                            {backendErrors.product_offer_percentage?.[0] && (
                                <small className="field-error">
                                    {backendErrors.product_offer_percentage[0]}
                                </small>
                            )}

                        </div>
                    )}

                </section>

                {/* PRODUCT STATUS */}

                <section className="add-product-section">

                    <div className="add-section-heading">
                        <h2>Product Status</h2>
                        <p>
                            Choose whether this product is active in your store.
                        </p>
                    </div>

                    <div className="add-form-group product-status-field">

                        <label>Status</label>

                        <select
                            value={isActive}
                            onChange={(event) =>{
                                setIsActive(event.target.value);
                                 clearErrors()
                            }}
                        >
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>

                        {backendErrors.is_active?.[0] && (
                            <small className="field-error">
                                {backendErrors.is_active[0]}
                            </small>
                        )}

                    </div>

                </section>

                {/* FORM ACTIONS */}

                <div className="add-product-footer">

                    <button
                        type="button"
                        className="cancel-product-btn"
                        onClick={() => navigate("/admin/products")}
                        disabled={submitting}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="save-product-btn"
                        disabled={submitting}
                    >
                        {submitting
                            ? "Creating Product..."
                            : "Create Product"}
                    </button>

                </div>

            </form>

        </div>
    );
}

export default AddProduct;



