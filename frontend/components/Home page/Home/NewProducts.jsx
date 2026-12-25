



import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Heart,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { createPortal } from "react-dom";
import WishlistHeart from "../common/WishlistHeart";
import { fetchNewArrivals } from "../../../features/user/userProductSlice";

import {
  fetchWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../../../features/user/wishlistSlice";

import {
  addToCart,
  fetchCart,
} from "../../../features/user/cartSlice";

import { useToast } from "../common/ToastContext";

import "./BestSellers.css";

function NewProducts() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { isAuthenticated } = useSelector((state) => state.auth);
  const { showToast } = useToast();

  // REDUX STATES

  const {
    newArrivals,
    newArrivalsLoading,
    newArrivalsError,
    newArrivalsCurrentPage,
    newArrivalsTotalPages,
    newArrivalsHasNext,
    newArrivalsHasPrevious,
  } = useSelector((state) => state.userProduct);

  const { wishlist } = useSelector((state) => state.wishlist);

  const {
    cart,
    loading: cartLoading,
  } = useSelector((state) => state.cartItem);

  // LOCAL STATES

  const [addingProductId, setAddingProductId] = useState(null);
  const [processingWishlistId, setProcessingWishlistId] = useState(null);

  const [showCartConfirm, setShowCartConfirm] = useState(false);
  const [selectedCartProduct, setSelectedCartProduct] = useState(null);

  const [pageSize, setPageSize] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 768px)").matches
      ? 2
      : 4
  );

  const currentPage = newArrivalsCurrentPage || 1;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)");

    const handleResize = () => {
      setPageSize(mediaQuery.matches ? 2 : 4);
    };

    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, []);

  // PAGINATION

  const handlePageChange = (page) => {
    if (
      page < 1 ||
      page > newArrivalsTotalPages ||
      newArrivalsLoading
    ) {
      return;
    }

    dispatch(
      fetchNewArrivals({
        page,
        pageSize,
      })
    );
  };

  // FETCH NEW ARRIVALS

  useEffect(() => {
    dispatch(
      fetchNewArrivals({
        page: 1,
        pageSize,
      })
    );
  }, [dispatch, pageSize]);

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
    return (newArrivals || []).map((product) => {
      const activeVariants = (product.sizes || []).filter(
        (size) => size.is_active === true
      );

      const primaryVariant =
        activeVariants.find((size) => size.is_primary === true) ||
        activeVariants[0];

      const variantCount = activeVariants.length;

      const primaryImage =
        product.images?.find(
          (image) => image.is_primary === true
        ) || product.images?.[0];

      const price = Number(primaryVariant?.price || 0);
      const discount = Number(product.discount_percentage || 0);

      const offerPrice = price - (price * discount) / 100;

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
        variantCount,
        inStock,

        maxPurchaseQuantity: product.max_purchase_quantity,
        averageRating: product.average_rating,
        totalReviews: product.total_reviews,
      };
    });
  }, [newArrivals]);

  // FORMAT PRICE

  const formatPrice = (price) => {
    return Number(price).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });
  };

  // CHECK WISHLIST

  const isWishlisted = (productSizeId) => {
    return wishlist?.items?.some(
      (item) =>
        Number(item.product_size) === Number(productSizeId)
    );
  };

  // VIEW PRODUCT DETAILS

  const handleViewDetails = (product) => {
    if (!product.categoryId) return;

    navigate(
      `/category/${product.categoryId}/product/${product.id}`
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
        currentQuantity,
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
          quantity: 1,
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

  // LOADING

  if (newArrivalsLoading && formattedProducts.length === 0) {
    return null;
  }

  // ERROR

  if (newArrivalsError && formattedProducts.length === 0) {
    return (
      <section className="best-sellers-section">
        <div className="best-sellers-message">
          {newArrivalsError}
        </div>
      </section>
    );
  }

  // EMPTY PRODUCTS

  if (!newArrivalsLoading && formattedProducts.length === 0) {
    return (
      <section className="best-sellers-section">

        <div className="best-sellers-header">
          <h2>New Arrivals</h2>

          <p>
            Discover the latest additions to our fragrance collection.
          </p>
        </div>

        <div className="best-sellers-message">
          No new products available.
        </div>

      </section>
    );
  }

  return (
    <section className="best-sellers-section">

      {/* SECTION HEADER */}

      <div className="best-sellers-header">
        <h2>New Arrivals</h2>

        <p>
          Discover the latest additions to our fragrance collection.
        </p>
      </div>

      {/* ERROR MESSAGE */}

      {newArrivalsError && (
        <div className="best-sellers-message">
          {newArrivalsError}
        </div>
      )}

      {/* PRODUCT CAROUSEL */}

      <div className="best-sellers-carousel">

        {/* LEFT ARROW */}

        <button
          type="button"
          className="best-sellers-arrow best-sellers-arrow-left"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={
            !newArrivalsHasPrevious ||
            newArrivalsLoading
          }
          aria-label="Previous new arrivals"
        >
          <ChevronLeft size={23} />
        </button>

        {/* PRODUCT GRID */}

        <div className="best-sellers-grid">

          {formattedProducts.map((product) => (

            <article
              className="best-seller-card"
              key={product.id}
            >

              {/* PRODUCT IMAGE */}

              <div className="best-seller-image">

                <button
                  type="button"
                  className="best-seller-image-link"
                  onClick={() => handleViewDetails(product)}
                  aria-label={`View ${product.name} details`}
                >
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                    />
                  ) : (
                    <div className="best-seller-no-image">
                      No Image
                    </div>
                  )}
                </button>

                {/* WISHLIST */}

                <button
                  type="button"
                  className="best-seller-wishlist"
                  aria-label={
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
                  {/* <Heart
                    size={18}
                    fill={
                      isWishlisted(product.variant?.id)
                        ? "#D4AF37"
                        : "none"
                    }
                    color="#D4AF37"
                  /> */}
                    <WishlistHeart
                    isWishlisted={isWishlisted(product.variant?.id)}
                    size={20}
                  />
                </button>

                {/* DISCOUNT */}

                {product.discount > 0 && (
                  <span className="best-seller-discount">
                    {product.discount}% OFF
                  </span>
                )}

                {/* OUT OF STOCK */}

                {!product.inStock && (
                  <span className="best-seller-out-of-stock">
                    OUT OF STOCK
                  </span>
                )}

              </div>

              {/* PRODUCT DETAILS */}

              <div className="best-seller-details">

                <h3
                  onClick={() => handleViewDetails(product)}
                  title={product.name}
                >
                  {product.name}
                </h3>

                {/* VARIANT DETAILS */}

                <div className="best-seller-variant-row">

                  {product.size && (
                    <span className="best-seller-size">
                      {product.size} ml
                    </span>
                  )}

                  {product.variantCount > 1 && (
                    <span className="best-seller-variant-info">
                      Other Sizes Available
                    </span>
                  )}

                </div>

                {/* PRICE AND CART */}

                <div className="best-seller-bottom">

                  <div className="best-seller-price">

                    {product.discount > 0 ? (
                      <>
                        <span className="best-seller-original-price">
                          ₹{formatPrice(product.price)}
                        </span>

                        <span className="best-seller-offer-price">
                          ₹{formatPrice(product.offerPrice)}
                        </span>
                      </>
                    ) : (
                      <span className="best-seller-offer-price">
                        ₹{formatPrice(product.price)}
                      </span>
                    )}

                  </div>

                  {/* ADD TO CART */}

                  <button
                    type="button"
                    className="best-seller-cart-button"
                    disabled={
                      !product.inStock ||
                      !product.variant ||
                      addingProductId === product.id ||
                      cartLoading
                    }
                    aria-label={`Add ${product.name} to cart`}
                    onClick={() => {
                      if (!isAuthenticated) {
                        navigate("/login");
                        return;
                      }

                      handleAddToCart(product);
                    }}
                  >
                    <ShoppingCart size={17} />
                  </button>

                </div>

              </div>

            </article>

          ))}

        </div>

        {/* RIGHT ARROW */}

        <button
          type="button"
          className="best-sellers-arrow best-sellers-arrow-right"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={
            !newArrivalsHasNext ||
            newArrivalsLoading
          }
          aria-label="Next new arrivals"
        >
          <ChevronRight size={23} />
        </button>

      </div>

      {/* LOADING INDICATOR */}

      {newArrivalsLoading && (
        <div className="best-sellers-message">
          Updating new arrivals...
        </div>
      )}

      {/* CART CONFIRMATION MODAL */}

      {showCartConfirm &&
        selectedCartProduct &&
        createPortal(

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
                <strong>
                  {selectedCartProduct.currentQuantity}
                </strong>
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
                  disabled={
                    addingProductId === selectedCartProduct.id
                  }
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
