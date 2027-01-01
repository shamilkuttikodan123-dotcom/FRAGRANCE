




import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import {
  Heart,
  Star,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  fetchCategoryProducts,
  clearCategoryProducts,
} from "../../../features/user/userProductSlice";
import {
  fetchWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../../../features/user/wishlistSlice";
import { addToCart, fetchCart } from "../../../features/user/cartSlice";
import "./CategoryProduct.css";
import Loading from "../../../components/Home page/Loading";
import { useToast } from "../../../components/Home page/common/ToastContext";
import { PackageSearch } from "lucide-react";
import { createPortal } from "react-dom";
import { fetchUserCategories } from "../../../features/user/userCategorySlice";
import GlideSelect from "../../../components/Home page/common/GlideSelect";
import WishlistHeart from "../../../components/Home page/common/WishlistHeart";
function CategoryProducts() {
  const { categoryId } = useParams();

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { showToast } = useToast();

  const { products, count, next, previous, loading, error } = useSelector(
    (state) => state.userProduct,
  );

  const {
    categories: categoriesList = []
  } = useSelector((state) => state.userCategory || {});
console.log("Categories List:", categoriesList);

  const {
    cart,
    addLoading,
    loading: cartLoading,
  } = useSelector((state) => state.cartItem);

  const { wishlist, actionLoading } = useSelector((state) => state.wishlist);

  const [processingWishlistId, setProcessingWishlistId] = useState(null);
  const [addingProductId, setAddingProductId] = useState(null);

  const [showCartConfirm, setShowCartConfirm] = useState(false);
  const [selectedCartProduct, setSelectedCartProduct] = useState(null);

  const [initialLoading, setInitialLoading] = useState(true);

  // FILTER STATES

  const [search, setSearch] = useState("");
  const [nameSort, setNameSort] = useState("");
  const [priceSort, setPriceSort] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState([]);

  // FILTER POPUP

  const [showFilterPopup, setShowFilterPopup] = useState(false);

  // DRAFT FILTER VALUES

  const [draftNameSort, setDraftNameSort] = useState("");
  const [draftPriceSort, setDraftPriceSort] = useState("");
  const [draftMinPrice, setDraftMinPrice] = useState("");
  const [draftMaxPrice, setDraftMaxPrice] = useState("");
  const [draftCategories, setDraftCategories] = useState([]);

  // CATEGORY MAXIMUM PRICE

  const [categoryMaxPrice, setCategoryMaxPrice] = useState(0);

  useEffect(() => {
  dispatch(fetchUserCategories());
}, [dispatch]);

  // FETCH PRODUCTS
  useEffect(() => {
    if (!categoryId) return;

    const timer = setTimeout(async () => {
      try {
        await dispatch(
          fetchCategoryProducts({
            categoryId,
            search,
            nameSort,
            priceSort,
            categories,
            minPrice,
            maxPrice,
            page,
          }),
        ).unwrap();
      } catch (error) {
        console.error("Failed to fetch category products:", error);
      } finally {
        setInitialLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [
    dispatch,
    categoryId,
    search,
    nameSort,
    priceSort,
     categories,
    minPrice,
    maxPrice,
    page,
  ]);

  // ADD THIS NEW useEffect

  useEffect(() => {
    setInitialLoading(true);
  }, [categoryId]);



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

  // CLOSE FILTER MODAL ON ESCAPE KEY

  useEffect(() => {
    if (!showFilterPopup) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setShowFilterPopup(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showFilterPopup]);

  // OPEN FILTER POPUP

  const handleOpenFilter = () => {
    setDraftNameSort(nameSort);
    setDraftPriceSort(priceSort);
    setDraftMinPrice(minPrice);
    setDraftMaxPrice(maxPrice);

    setDraftCategories(
      categories.length > 0
        ? categories
        : [Number(categoryId)]
    );

    setShowFilterPopup(true);
  };
  // APPLY FILTERS

  const handleApplyFilters = () => {
    setNameSort(draftNameSort);
    setPriceSort(draftPriceSort);
    setCategories(draftCategories);
    setMinPrice(draftMinPrice);
    setMaxPrice(draftMaxPrice);
    setPage(1);
    setShowFilterPopup(false);
  };

  // CLEAR FILTERS

  const handleClearFilters = () => {
    setSearch("");
    setNameSort("");
    setPriceSort("");
    setMinPrice("");
    setMaxPrice("");
    setCategories([]);
    setDraftCategories([]);

    setDraftNameSort("");
    setDraftPriceSort("");
    setDraftMinPrice("");
    setDraftMaxPrice("");

    setPage(1);
  };

  // SEARCH

  const handleSearch = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  // DRAFT PRICE INPUTS

  const handleDraftMinPrice = (event) => {
    const value = event.target.value;

    if (value === "") {
      setDraftMinPrice("");
      return;
    }

    setDraftMinPrice(value);
  };

  const handleDraftMaxPrice = (event) => {
    const value = event.target.value;

    if (value === "") {
      setDraftMaxPrice("");
      return;
    }

    setDraftMaxPrice(value);
  };

  // DUAL RANGE SLIDER

  const handleMinSlider = (event) => {
    const value = Number(event.target.value);
    const currentMax = Number(draftMaxPrice || categoryMaxPrice);

    if (value <= currentMax) {
      setDraftMinPrice(String(value));
    }
  };

  const handleMaxSlider = (event) => {
    const value = Number(event.target.value);
    const currentMin = Number(draftMinPrice || 0);

    if (value >= currentMin) {
      setDraftMaxPrice(String(value));
    }
  };

  // SORT DRAFT VALUES

  const handleNameSort = (value) => {
    setDraftNameSort(value);
  };

  const handlePriceSort = (value) => {
    setDraftPriceSort(value);
  };


  const handleCategoryChange = (id) => {
  const selectedId = Number(id);

  if (selectedId === Number(categoryId)) return;

  setDraftCategories((prev) =>
    prev.includes(selectedId)
      ? prev.filter((item) => item !== selectedId)
      : [...prev, selectedId]
  );
};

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
        (size) => size.is_primary === true && size.is_active === true,
      );

      // CHECK OTHER ACTIVE VARIANTS
      const hasOtherVariants = product.sizes?.some(
        (size) => size.is_active === true && size.id !== primaryVariant?.id,
      );

      // PRIMARY IMAGE

      const primaryImage = product.images?.find(
        (image) => image.is_primary === true,
      );

      // PRIMARY VARIANT PRICE

      const price = Number(primaryVariant?.price || 0);

      // PRODUCT OFFER

      // FINAL DISCOUNT (PRODUCT OFFER OR CATEGORY OFFER)

      const discount = Number(product.discount_percentage || 0);

      // OFFER PRICE

      const offerPrice = price - (price * discount) / 100;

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
        inStock: Number(primaryVariant?.stock_quantity || 0) > 0,
        maxPurchaseQuantity: product.max_purchase_quantity,
        // REVIEW AND RATING
        averageRating: product.average_rating,
        totalReviews: product.total_reviews,
      };
    });
  }, [products]);

  // PRICE FORMAT

  const formatPrice = (price) => {
    return Number(price).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    });
  };

  // TOTAL PAGES

  const totalPages = Math.ceil(count / 8);


  // ERROR

  if (error && products.length === 0) {
    return <div className="category-message">{error}</div>;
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
        Number(item.product_size) === Number(product.variant.id),
    );

    if (existingCartItem) {
      setSelectedCartProduct({
        ...product,
        currentQuantity: existingCartItem.quantity,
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
          quantity: 1,
        }),
      ).unwrap();

      showToast("Product added to cart successfully!", "success");
    } catch (error) {
      showToast(
        typeof error === "string"
          ? error
          : error?.message || "Unable to add product to cart.",
        "error",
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
      (item) => Number(item.product_size) === Number(productSizeId),
    );

    try {
      setProcessingWishlistId(productSizeId);

      if (isAlreadyWishlisted) {
        await dispatch(removeFromWishlist(productSizeId)).unwrap();
      } else {
        await dispatch(addToWishlist(productSizeId)).unwrap();
      }
    } catch (error) {
      showToast(
        typeof error === "string"
          ? error
          : error?.message || "Unable to update wishlist.",
        "error",
      );
    } finally {
      setProcessingWishlistId(null);
    }
  };
  // STABLE CURRENT CATEGORY NAME (NEVER CHANGES ON EMPTY SEARCH RESULTS)

  const currentCategoryName = useMemo(() => {
    const matched = categoriesList?.find(
      (cat) => Number(cat.id) === Number(categoryId),
    );
    if (matched?.category_name) return matched.category_name;
    return products[0]?.category_name || "Category";
  }, [categoriesList, categoryId, products]);

  // INITIAL PAGE LOADING

  if (initialLoading) {
    return <Loading />;
  }

  return (
    <section className="category-products">
      {/* BREADCRUMB */}

      <div className="category-breadcrumb">
        <span onClick={() => navigate("/")}>Home</span>

        <span className="breadcrumb-separator">/</span>

        <span className="breadcrumb-active">
          {currentCategoryName}
        </span>
      </div>

        {/* SEARCH AND FILTER */}

            <div className="category-filters">

              {/* SEARCH */}

                <div className="category-search-box">

                  <span className="category-search-name">
                    {currentCategoryName}
                  </span>

                  <span className="category-search-divider"></span>

                  <input
                    type="text"
                    placeholder="Search products..."
                    value={search}
                    onChange={handleSearch}
                  />

                </div>

              <div className="category-toolbar-actions">

                {/* FILTER BUTTON */}

                <button
                  type="button"
                  onClick={handleOpenFilter}
                  className="category-filter-button"
                >
                  <SlidersHorizontal size={16} />
                  FILTER
                </button>

                {/* CLEAR BUTTON */}

                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="category-clear-button"
                >
                  CLEAR
                </button>

              </div>

            </div>




      {/* ERROR MESSAGE */}

      {error && <div className="category-message">{error}</div>}

      {/* PRODUCT GRID */}

      {!loading && formattedProducts.length === 0 ? (
        <div className="empty-category">
          <div className="empty-category-icon">
            <PackageSearch size={38} strokeWidth={1.5} />
          </div>

          <h2>No Products Available</h2>

          <p>
            We couldn't find any products in this category. Please check back
            later for new arrivals.
          </p>
        </div>
      ) : (
        <div className="category-product-grid">
          {formattedProducts.map((product) => (
            <article className="category-product-card" key={product.id}>
              {/* PRIMARY IMAGE */}

              <div className="category-product-image">
                {product.image ? (
                  <img src={product.image} alt={product.name} loading="lazy" />
                ) : (
                  <div className="no-product-image">No Image</div>
                )}

                {/* WISHLIST BUTTON */}

                {(() => {
                  const productSizeId = product.variant?.id;

                  const isWishlisted = wishlist?.items?.some(
                    (item) =>
                      Number(item.product_size) === Number(productSizeId),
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
                        !productSizeId || processingWishlistId === productSizeId
                      }
                      onClick={() => {
                        if (!isAuthenticated) {
                          navigate("/login");
                          return;
                        }

                        handleWishlistToggle(product);
                      }}
                    >
                     

                      <WishlistHeart isWishlisted={isWishlisted} />
                    </button>
                  );
                })()}

                {!product.inStock && (
                  <span className="out-of-stock">OUT OF STOCK</span>
                )}
              </div>

              {/* PRODUCT DETAILS */}

              <div className="category-product-details">
                {/* CATEGORY */}

                <span className="product-category">{product.category}</span>

                {/* PRODUCT NAME */}

                <h3>{product.name}</h3>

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
                  <span className="product-size">{product.size} ml</span>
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

                      <span className="discount">{product.discount}% OFF</span>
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
                  onClick={() => {
                    if (!isAuthenticated) {
                      navigate("/login");
                      return;
                    }
                    handleAddToCart(product);
                  }}
                >
                  {addingProductId === product.id ? "Adding..." : "ADD TO CART"}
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

      {showCartConfirm &&
        selectedCartProduct &&
        createPortal(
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
                <h3>{selectedCartProduct.name}</h3>

                <span>{selectedCartProduct.size} ml</span>
              </div>

              {/* CURRENT QUANTITY */}

              <div className="cart-confirm-quantity">
                <span>Current Quantity</span>

                <strong>{selectedCartProduct.currentQuantity}</strong>
              </div>

              {/* ADDITIONAL QUANTITY */}

              <div className="cart-confirm-quantity">
                <span>Additional Quantity</span>

                <strong>+1</strong>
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
          document.body,
        )}


        
            {/* FILTER POPUP */}

              {showFilterPopup &&
                createPortal(
                  <div
                    className="category-filter-overlay"
                    onClick={() => setShowFilterPopup(false)}
                  >
                    <div
                      className="category-filter-popup"
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="filter-modal-title"
                      onClick={(e) => e.stopPropagation()}
                    >

                      {/* POPUP HEADER */}

                      <div className="filter-popup-header">
                        <h3 id="filter-modal-title">Filter Products</h3>

                        <button
                          type="button"
                          aria-label="Close filter modal"
                          onClick={() => setShowFilterPopup(false)}
                        >
                          <X size={18} />
                        </button>
                      </div>


                      {/* CATEGORY FILTER */}

                        <div className="filter-popup-group">
                          <label>Category</label>

                          <div className="category-checkbox-list">
                            {categoriesList?.map((category) => {
                              const isCurrentCategory =
                                Number(category.id) === Number(categoryId);

                              const isChecked =
                                draftCategories.includes(Number(category.id));

                              return (
                                <label
                                  key={category.id}
                                  className={`category-checkbox-item ${
                                    isCurrentCategory ? "locked" : ""
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isCurrentCategory}
                                    disabled={true}
                                    onChange={() => handleCategoryChange(category.id)}
                                  />

                                  <span>{category.category_name}</span>

                                  {isCurrentCategory && (
                                    <span className="category-lock-label">LOCKED</span>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        </div>

                      {/* NAME & PRICE SORT */}

                      <div className="filter-popup-sort-row">
                        <div className="filter-popup-group">
                          <label>Name Sort</label>

                          <GlideSelect
                            options={[
                              { value: "", label: "Name: Default" },
                              { value: "az", label: "A to Z" },
                              { value: "za", label: "Z to A" },
                            ]}
                            value={draftNameSort}
                            onChange={handleNameSort}
                            ariaLabel="Sort by name"
                            showTags={false}
                            accentColor="#D4AF37"
                            surfaceColor="#1c1b1c"
                            highlightColor="#35301f"
                            textColor="#e5e2e3"
                            size="md"
                            radius={12}
                            menuWidth={190}
                            placement="bottom"
                            align="left"
                            popDuration={200}
                            glideDuration={250}
                          />
                        </div>

                        <div className="filter-popup-group">
                          <label>Price Sort</label>

                          <GlideSelect
                            options={[
                              { value: "", label: "Price: Default" },
                              { value: "low", label: "Low to High" },
                              { value: "high", label: "High to Low" },
                            ]}
                            value={draftPriceSort}
                            onChange={handlePriceSort}
                            ariaLabel="Sort by price"
                            showTags={false}
                            accentColor="#D4AF37"
                            surfaceColor="#1c1b1c"
                            highlightColor="#35301f"
                            textColor="#e5e2e3"
                            size="md"
                            radius={12}
                            menuWidth={190}
                            placement="bottom"
                            align="left"
                            popDuration={200}
                            glideDuration={250}
                          />
                        </div>
                      </div>

                      {/* PRICE RANGE */}

                        <div className="filter-popup-group">
                          <label>Price Range</label>

                          <div className="price-range-inputs">
                            <input
                              type="number"
                              placeholder="Min Price"
                              value={draftMinPrice}
                              onChange={handleDraftMinPrice}
                              min="0"
                            />

                            <input
                              type="number"
                              placeholder="Max Price"
                              value={draftMaxPrice}
                              onChange={handleDraftMaxPrice}
                              min="0"
                            />
                          </div>
                        </div>

                      
                      {/* POPUP ACTIONS */}

                      <div className="filter-popup-actions">

                        <button
                          type="button"
                          onClick={() => {
                            setDraftNameSort("");
                            setDraftPriceSort("");
                            setDraftMinPrice("");
                            setDraftMaxPrice("");
                            setNameSort("");
                            setPriceSort("");
                            setMinPrice("");
                            setMaxPrice("");
                            setPage(1);
                            setShowFilterPopup(false);
                          }}
                        >
                          CLEAR
                        </button>

                        <button
                          type="button"
                          onClick={handleApplyFilters}
                        >
                          APPLY FILTERS
                        </button>

                      </div>

                    </div>
                  </div>,
                  document.body,
                )}
    </section>
  );
}

export default CategoryProducts;
