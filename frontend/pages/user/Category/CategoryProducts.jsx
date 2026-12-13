
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Heart, Star,ShoppingCart } from "lucide-react";
import {
    fetchCategoryProducts,
    clearCategoryProducts
} from "../../../features/user/userProductSlice";
import {
    fetchWishlist,
    addToWishlist,
    removeFromWishlist
} from "../../../features/user/wishlistSlice";
import { addToCart,fetchCart } from "../../../features/user/cartSlice";
import "./CategoryProduct.css";
import Loading from "../../../components/Home page/Loading";
import { useToast } from "../../../components/Home page/common/ToastContext";
import { PackageSearch } from "lucide-react";
import { createPortal } from "react-dom";
function CategoryProducts() {

    const { categoryId } = useParams();

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { isAuthenticated } = useSelector((state) => state.auth);
    const { showToast } = useToast();

    const {
        products,
        count,
        next,
        previous,
        loading,
        error
    } = useSelector((state) => state.userProduct);
    


        const {
            cart,
            addLoading,
            loading: cartLoading
        } = useSelector((state) => state.cartItem);

    const { wishlist, actionLoading } = useSelector(
            (state) => state.wishlist
        );

    const [processingWishlistId, setProcessingWishlistId] = useState(null);
    const [addingProductId, setAddingProductId] = useState(null);


    const [showCartConfirm, setShowCartConfirm] = useState(false);
    const [selectedCartProduct, setSelectedCartProduct] = useState(null);

    const [hasLoaded, setHasLoaded] = useState(false);


    // FILTER STATES

    const [search, setSearch] = useState("");
    const [nameSort, setNameSort] = useState("");
    const [priceSort, setPriceSort] = useState("");
    const [page, setPage] = useState(1);


    // FETCH PRODUCTS

        useEffect(() => {

            if (!categoryId) return;

            setHasLoaded(false);

            const timer = setTimeout(async () => {

                try {
                    await dispatch(fetchCategoryProducts({
                        categoryId,
                        search,
                        nameSort,
                        priceSort,
                        page
                    })).unwrap();

                } catch (error) {
                    console.error("Failed to fetch category products:", error);
                } finally {
                    setHasLoaded(true);
                }

            }, 400);

            return () => clearTimeout(timer);

        }, [
            dispatch,
            categoryId,
            search,
            nameSort,
            priceSort,
            page
        ]);




            
        useEffect(() => {
        dispatch(fetchWishlist());
    }, [dispatch]);


    useEffect(() => {
    if (isAuthenticated) {
        dispatch(fetchCart());
    }
}, [dispatch, isAuthenticated]);


    // CLEAR PRODUCTS WHEN CATEGORY CHANGES

    useEffect(() => {

        return () => {
            dispatch(clearCategoryProducts());
        };

    }, [dispatch, categoryId]);


    // CLEAR FILTERS

    const handleClearFilters = () => {

        setSearch("");
        setNameSort("");
        setPriceSort("");
        setPage(1);

    };


    // SEARCH

    const handleSearch = (event) => {

        setSearch(event.target.value);
        setPage(1);

    };


    // NAME SORT

    const handleNameSort = (event) => {
        setNameSort(event.target.value);
        setPage(1);
    };


    // PRICE SORT

    const handlePriceSort = (event) => {
        setPriceSort(event.target.value);
        setPage(1);
    };


    // PREVIOUS PAGE

    const handlePreviousPage = () => {

        if (previous && page > 1 && !loading) {
            setPage((currentPage) => currentPage - 1);
        }

    };


    // NEXT PAGE

    const handleNextPage = () => {

        if (next && !loading) {
            setPage((currentPage) => currentPage + 1);
        }

    };


    // FORMAT PRODUCTS

    const formattedProducts = useMemo(() => {

        return products.map((product) => {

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

            const primaryImage = product.images?.find(
                (image) => image.is_primary === true
            );


            // PRIMARY VARIANT PRICE

            const price = Number(primaryVariant?.price || 0);


            // PRODUCT OFFER

            // FINAL DISCOUNT (PRODUCT OFFER OR CATEGORY OFFER)

            const discount = Number(product.discount_percentage || 0);


            // OFFER PRICE

            const offerPrice = price - (price * discount / 100);


            return {

                id: product.id,
                name: product.product_name,
                category: product.category_name,
                image: primaryImage?.image_url || "",
                size: primaryVariant?.size || "",
                price,
                discount,
                offerPrice,
                hasOtherVariants,
                variant: primaryVariant,
                inStock: Number(
                    primaryVariant?.stock_quantity || 0
                ) > 0,
                maxPurchaseQuantity: product.max_purchase_quantity,
                    // REVIEW AND RATING
                averageRating: product.average_rating,
                totalReviews: product.total_reviews

            };

        });

    }, [products]);


    // PRICE FORMAT

    const formatPrice = (price) => {

        return Number(price).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    };


    // TOTAL PAGES

    const totalPages = Math.ceil(count / 8);


    // LOADING

    if ((loading || !hasLoaded)  && products.length === 0) {

        return (
            <Loading/>
        );

    }


    // ERROR

    if (error && products.length === 0) {

        return (
            <div className="category-message">
                {error}
            </div>
        );

    }


  // Check cart and decide whether confirmation is needed
    const handleAddToCart = (product) => {

        if (!product.variant) {
            showToast("Product variant not available.", "warning");
            return;
        }

        if (!product.inStock) {
            showToast("This product is out of stock.", "warning");
            return;
        }

        // Check same product and same size
        const existingCartItem = cart?.items?.find(
            (item) =>
                Number(item.product) === Number(product.id) &&
                Number(item.product_size) === Number(product.variant.id)
        );

        if (existingCartItem) {
            setSelectedCartProduct({
                ...product,
                currentQuantity: existingCartItem.quantity
            });

            setShowCartConfirm(true);
            return;
        }


        // First time adding: no confirmation
        performAddToCart(product);
    };


    // Add product to cart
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


    // Confirm quantity increase
    const handleConfirmCartIncrease = async () => {

        if (!selectedCartProduct) return;

        setShowCartConfirm(false);

        await performAddToCart(selectedCartProduct);

        setSelectedCartProduct(null);
    };


    // Cancel confirmation
    const handleCancelCartIncrease = () => {

        setShowCartConfirm(false);
        setSelectedCartProduct(null);
    };





const handleWishlistToggle = async (product) => {

    const productSizeId = product.variant?.id;

    if (!productSizeId) {
        showToast("Product variant not available.", "warning");
        return;
    }

    // Check whether the same variant exists in wishlist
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


    return (

        <section className="category-products">
            {/* BREADCRUMB */}

        <div className="category-breadcrumb">

            <span onClick={() => navigate("/")}>
                Home
            </span>

            <span className="breadcrumb-separator">/</span>

            <span className="breadcrumb-active">
                {products[0]?.category_name || "Category"}
            </span>

        </div>


            {/* SEARCH AND FILTER */}

            <div className="category-filters">

                {/* SEARCH */}

                <input
                    type="text"
                    placeholder="Search products..."
                    value={search}
                    onChange={handleSearch}
                />


                {/* NAME SORT */}

                <select
                    value={nameSort}
                    onChange={handleNameSort}
                >

                    <option value="">
                        Name: Default
                    </option>

                    <option value="az">
                        A to Z
                    </option>

                    <option value="za">
                        Z to A
                    </option>

                </select>


                {/* PRICE SORT */}

                <select
                    value={priceSort}
                    onChange={handlePriceSort}
                >

                    <option value="">
                        Price: Default
                    </option>

                    <option value="low">
                        Low to High
                    </option>

                    <option value="high">
                        High to Low
                    </option>

                </select>


                {/* CLEAR FILTERS */}

                <button
                    type="button"
                    onClick={handleClearFilters}
                >
                    CLEAR FILTERS
                </button>

            </div>


            {/* ERROR MESSAGE */}

            {error && (
                <div className="category-message">
                    {error}
                </div>
            )}


            {/* PRODUCT GRID */}

            {hasLoaded && !loading&& formattedProducts.length === 0 ? (

               <div className="empty-category">

                <div className="empty-category-icon">
                    <PackageSearch size={38} strokeWidth={1.5} />
                </div>

                <h2>No Products Available</h2>

                <p>
                    We couldn't find any products in this category.
                    Please check back later for new arrivals.
                </p>

            </div>

            ) : (

                <div className="category-product-grid">

                    {formattedProducts.map((product) => (

                        <article
                            className="category-product-card"
                            key={product.id}
                        >


                            {/* PRIMARY IMAGE */}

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

                                   {/* WISHLIST BUTTON */}

                                    {(() => {

                                        const productSizeId = product.variant?.id;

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
                                                    !productSizeId ||
                                                    processingWishlistId === productSizeId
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
                                                    fill={isWishlisted ? "#D4AF37" : "none"}
                                                    color="#D4AF37"
                                                />

                                            </button>

                                        );

                                    })()}


                                {!product.inStock && (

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


                                {/* PRODUCT RATING */}

                                    {/* PRODUCT RATING */}

                                        <div className="product-rating">

                                            <div className="product-rating-stars">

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

                                            <span className="rating-number">
                                                {Number(product.averageRating || 0).toFixed(1)}
                                            </span>

                                            <span className="rating-count">
                                                ({product.totalReviews || 0} reviews)
                                            </span>

                                        </div>

                                {/* PRIMARY VARIANT SIZE */}

                                {product.size && (

                                    <span className="product-size">
                                        {product.size} ml
                                    </span>

                                )}


                                {product.hasOtherVariants && (
                                    <span className="available-variants-tag">
                                       # Other Sizes Available
                                    </span>
                                )}


                                {/* PRICE */}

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

                                <button
                                    type="button"
                                    className="add-to-cart"
                                    disabled={
                                        !product.inStock ||
                                        addingProductId === product.id ||
                                        cartLoading
                                    }
                                    onClick={() =>{
                                    if (!isAuthenticated) {
                                            navigate("/login");
                                            return;
                                        }
                                         handleAddToCart(product)}}
                                >
                                    {addingProductId === product.id
                                        ? "Adding..."
                                        : "ADD TO CART"}
                                </button>


                                {/* VIEW DETAILS */}

                                <button
                                    type="button"
                                    className="view-details"
                                    onClick={() =>
                                        navigate(`/category/${categoryId}/product/${product.id}`)
                                    }
                                >
                                    VIEW DETAILS →
                                </button>

                                   


                            </div>

                        </article>

                    ))}

                </div>

            )}




            {/* PAGINATION */}

            {count > 0 && (

                <div className="category-pagination">

                    <button
                        type="button"
                        onClick={handlePreviousPage}
                        disabled={!previous || loading}
                    >
                        ← PREVIOUS
                    </button>


                    <span>
                        Page {page} of {totalPages}
                    </span>


                    <button
                        type="button"
                        onClick={handleNextPage}
                        disabled={!next || loading}
                    >
                        NEXT →
                    </button>

                </div>

            )}


   
{showCartConfirm && selectedCartProduct && createPortal(
    <div className="cart-confirm-overlay">

        <div className="cart-confirm-modal">

            {/* ICON */}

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

            {/* PRODUCT DETAILS */}

            <div className="cart-confirm-product">

                <h3>
                    {selectedCartProduct.name}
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
                    +1
                </strong>

            </div>

            <p className="cart-confirm-question">
                Do you want to increase the quantity?
            </p>

            {/* ACTION BUTTONS */}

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

export default CategoryProducts;
