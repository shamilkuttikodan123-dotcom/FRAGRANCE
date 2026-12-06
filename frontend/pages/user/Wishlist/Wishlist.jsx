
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


    // REDUX STATES

    const {
        wishlist,
        loading,
        error,
        actionLoading
    } = useSelector((state) => state.wishlist);


    const {
        addLoading
    } = useSelector((state) => state.cartItem);


    // LOCAL STATES

    const [addingProductId, setAddingProductId] = useState(null);

    const [removingProductId, setRemovingProductId] = useState(null);

    const {showToast}=useToast()


    // FETCH WISHLIST

    useEffect(() => {

        dispatch(fetchWishlist());

    }, [dispatch]);


    // FORMAT WISHLIST PRODUCTS

    const formattedProducts = useMemo(() => {

        const items = wishlist?.items || [];

        return items.map((item) => {

            const product = item.product_details;

            if (!product) {
                return null;
            }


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


            // PRICE

            const price = Number(
                primaryVariant?.price || 0
            );


            // PRODUCT OFFER

            const discount = product.is_product_offer_active
                ? Number(product.product_offer_percentage || 0)
                : 0;


            // OFFER PRICE

            const offerPrice = price - (
                price * discount / 100
            );


            return {

                id: product.id,

                name: product.product_name,

                category: product.category_name,

                isProductUnavailable: product.is_product_unavailable,

                categoryId: product.category,

                image: primaryImage?.image_url || "",

                size: primaryVariant?.size || "",

                price,

                discount,

                offerPrice,

                variant: primaryVariant,

                inStock:
                    Boolean(primaryVariant) &&
                    Number(primaryVariant.stock_quantity || 0) > 0,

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

        // Add to cart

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

        console.error("Wishlist Add To Cart Error:", error);

        const errorMessage =
            typeof error === "string"
                ? error
                : error?.message ||
                  error?.detail ||
                  error?.error ||
                  "Unable to add product to cart.";

        showToast(errorMessage, "error");

    } finally {

        setAddingProductId(null);

    }

};


    // REMOVE FROM WISHLIST

    const handleRemoveFromWishlist = async (productId) => {

        try {

            setRemovingProductId(productId);


            await dispatch(
                removeFromWishlist(productId)
            ).unwrap();


        showToast(
            "Product removed from wishlist!",
            "success"
        );


        } catch (error) {


            showToast(errorMessage, "error");


        } finally {

            setRemovingProductId(null);

        }

    };


    // LOADING

    if (loading) {

        return <Loading/>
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
                            <Heart size={38} strokeWidth={1.5} />
                        </div>

                        <h2>Your Wishlist is Empty</h2>

                        <p>
                            You haven't added any products to your wishlist yet.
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
                        ? "Product"
                        : "Products"}
                </p>

            </div>


            {/* PRODUCT GRID */}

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


                            {/* OUT OF STOCK */}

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


                            {/* PRIMARY VARIANT SIZE */}

                            {product.size && (

                                <span className="product-size">
                                    {product.size}
                                    {!String(product.size).toLowerCase().includes("ml")
                                        ? " ml"
                                        : ""}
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


                            {/* ADD TO CART */}

                            <button
                                type="button"
                                className="add-to-cart"
                                disabled={
                                    product.isProductUnavailable ||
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
                                className="view-details"
                                onClick={() =>
                                    navigate(
                                        `/category/${product.categoryId}/product/${product.id}`
                                    )
                                }
                            >

                                VIEW DETAILS →

                            </button>


                            {/* REMOVE FROM WISHLIST */}

                            <button
                                type="button"
                                className="wishlist-remove-button"
                                disabled={
                                    removingProductId === product.id ||
                                    addingProductId === product.id
                                }
                                onClick={() =>
                                    handleRemoveFromWishlist(product.id)
                                }
                            >

                                {removingProductId === product.id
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
