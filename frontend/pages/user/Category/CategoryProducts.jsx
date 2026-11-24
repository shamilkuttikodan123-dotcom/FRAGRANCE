
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Heart } from "lucide-react";
import {
    fetchCategoryProducts,
    clearCategoryProducts
} from "../../../features/user/userProductSlice";
import {
    fetchWishlist,
    addToWishlist,
    removeFromWishlist
} from "../../../features/user/wishlistSlice";
import { addToCart } from "../../../features/user/cartSlice";
import "./CategoryProduct.css";
import Loading from "../../../components/Home page/Loading";
import { useToast } from "../../../components/Home page/common/ToastContext";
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
    const { addLoading } = useSelector(
            (state) => state.cartItem
        ); 
    const { wishlist, actionLoading } = useSelector(
            (state) => state.wishlist
        );

const [processingWishlistId, setProcessingWishlistId] = useState(null);

    const [addingProductId, setAddingProductId] = useState(null);


    // FILTER STATES

    const [search, setSearch] = useState("");
    const [nameSort, setNameSort] = useState("");
    const [priceSort, setPriceSort] = useState("");
    const [page, setPage] = useState(1);


    // FETCH PRODUCTS

    useEffect(() => {

        if (!categoryId) return;

        const timer = setTimeout(() => {

            dispatch(fetchCategoryProducts({
                categoryId,
                search,
                nameSort,
                priceSort,
                page
            }));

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
        setPriceSort(""); // Clear price sorting
        setPage(1);
    };


    // PRICE SORT

    const handlePriceSort = (event) => {
        setPriceSort(event.target.value);
        setNameSort(""); // Clear name sorting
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


            // PRIMARY IMAGE

            const primaryImage = product.images?.find(
                (image) => image.is_primary === true
            );


            // PRIMARY VARIANT PRICE

            const price = Number(primaryVariant?.price || 0);


            // PRODUCT OFFER

            const discount = product.is_product_offer_active
                ? Number(product.product_offer_percentage || 0)
                : 0;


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
                variant: primaryVariant,
                inStock: Number(
                    primaryVariant?.stock_quantity || 0
                ) > 0,
                maxPurchaseQuantity: product.max_purchase_quantity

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

    const totalPages = Math.ceil(count / 6);


    // LOADING

    if (loading && products.length === 0) {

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


    const handleAddToCart = async (product) => {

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







const handleWishlistToggle = async (productId) => {

    // Check whether product already exists in wishlist
    const isAlreadyWishlisted = wishlist?.items?.some(
        (item) => Number(item.product) === Number(productId)
    );

    try {

        setProcessingWishlistId(productId);

        if (isAlreadyWishlisted) {

            // Remove from wishlist
            await dispatch(
                removeFromWishlist(productId)
            ).unwrap();

        } else {

            // Add to wishlist
            await dispatch(
                addToWishlist(productId)
            ).unwrap();

        }

    } catch (error) {

        showToast(
            typeof error === "string"
                ? error
                : error?.message || "Unable to update wishlist.",
                'error'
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

            {!loading && formattedProducts.length === 0 ? (

                <div className="category-message">
                    No products available.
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

                                        const isWishlisted = wishlist?.items?.some(
                                            (item) => Number(item.product) === Number(product.id)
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
                                                disabled={processingWishlistId === product.id}
                                                onClick={() => {
                                                    if (!isAuthenticated) {
                                                        navigate("/login");
                                                        return;
                                                         }
                                                    handleWishlistToggle(product.id)}}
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


                                {/* PRIMARY VARIANT SIZE */}

                                {product.size && (

                                    <span className="product-size">
                                        {product.size} ml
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
                                        addingProductId === product.id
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


            {/* LOADING INDICATOR */}

            {loading && products.length > 0 && (

                <div className="category-message">
                    Updating products...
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

        </section>

    );

}

export default CategoryProducts;
