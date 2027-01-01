import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";

// export const fetchCategoryProducts = createAsyncThunk(
//   "userProduct/fetchCategoryProducts",

//   async (
//     { categoryId, search = "", nameSort = "", priceSort = "", page = 1 },
//     { dispatch, rejectWithValue },
//   ) => {
//     try {
//       if (!categoryId) {
//         return rejectWithValue("Category ID is required.");
//       }

//       // QUERY PARAMETERS

//       const params = new URLSearchParams();

//       if (search.trim()) {
//         params.append("search", search.trim());
//       }

//       if (nameSort) {
//         params.append("name_sort", nameSort);
//       }

//       if (priceSort) {
//         params.append("price_sort", priceSort);
//       }

//       if (page > 1) {
//         params.append("page", page);
//       }

//       // API URL

//       const queryString = params.toString();

//       const url = `/user/category/${categoryId}/products/${
//         queryString ? `?${queryString}` : ""
//       }`;

//       // API REQUEST

//       const response = await apiRequest(
//         url,
//         {
//           method: "GET",
//         },
//         dispatch,
//       );

//       return response;
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.detail ||
//           error.response?.data?.error ||
//           error.message ||
//           "Failed to fetch category products.",
//       );
//     }
//   },
// );


export const fetchCategoryProducts = createAsyncThunk(
  "userProduct/fetchCategoryProducts",

  async (
    {
      categoryId,
      search = "",
      nameSort = "",
      priceSort = "",
      categories = [],
      minPrice = "",
      maxPrice = "",
      page = 1,
    },
    { dispatch, rejectWithValue },
  ) => {
    try {
      if (!categoryId) {
        return rejectWithValue("Category ID is required.");
      }

      const params = new URLSearchParams();

      // Search
      if (search.trim()) {
        params.append("search", search.trim());
      }

      // Name Sorting
      if (nameSort) {
        params.append("name_sort", nameSort);
      }

      // Price Sorting
      if (priceSort) {
        params.append("price_sort", priceSort);
      }

      // Multiple Category Filter
      if (categories.length > 0) {
        params.append("categories", categories.join(","));
      }

      // Minimum Price
      if (minPrice !== "") {
        params.append("min_price", minPrice);
      }

      // Maximum Price
      if (maxPrice !== "") {
        params.append("max_price", maxPrice);
      }

      // Pagination
      if (page > 1) {
        params.append("page", page);
      }

      const queryString = params.toString();

      const url = `/user/category/${categoryId}/products/${
        queryString ? `?${queryString}` : ""
      }`;

      const response = await apiRequest(
        url,
        {
          method: "GET",
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.message ||
          "Failed to fetch category products.",
      );
    }
  },
);


export const fetchProductDetail = createAsyncThunk(
  "userProduct/fetchProductDetail",

  async (productId, { dispatch, rejectWithValue }) => {
    try {
      if (!productId) {
        return rejectWithValue("Product ID is required.");
      }

      const response = await apiRequest(
        `/user/products/${productId}/`,
        {
          method: "GET",
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch product details.",
      );
    }
  },
);

export const fetchNewArrivals = createAsyncThunk(
  "userProduct/fetchNewArrivals",

  async (
    { page = 1, pageSize = 4 } = {},
    { dispatch, rejectWithValue }
  ) => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
      });

      const response = await apiRequest(
        `/user/products/new-arrivals/?${params.toString()}`,
        {
          method: "GET",
        },
        dispatch
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch new arrivals."
      );
    }
  }
);
export const fetchBestSellers = createAsyncThunk(
  "userProduct/fetchBestSellers",

  async (
    { page = 1, pageSize = 4 } = {},
    { dispatch, rejectWithValue }
  ) => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
      });

      const response = await apiRequest(
        `/user/products/best-sellers/?${params.toString()}`,
        {
          method: "GET",
        },
        dispatch
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to fetch best sellers."
      );
    }
  }
);
//review section
// FETCH PRODUCT RATING SUMMARY

export const fetchProductRating = createAsyncThunk(
  "userProduct/fetchProductRating",

  async (productId, { dispatch, rejectWithValue }) => {
    try {
      if (!productId) {
        return rejectWithValue("Product ID is required.");
      }

      const response = await apiRequest(
        `/user/products/${productId}/rating/`,
        {
          method: "GET",
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.message ||
          "Failed to fetch product rating.",
      );
    }
  },
);

// FETCH PRODUCT REVIEWS

export const fetchProductReviews = createAsyncThunk(
  "userProduct/fetchProductReviews",

  async (
    { productId, sortBy = "newest", page = 1, pageSize = 5 },
    { dispatch, rejectWithValue },
  ) => {
    try {
      if (!productId) {
        return rejectWithValue("Product ID is required.");
      }

      const params = new URLSearchParams();

      params.append("sort_by", sortBy);
      params.append("page", page);
      params.append("page_size", pageSize);

      const response = await apiRequest(
        `/user/products/${productId}/reviews/?${params.toString()}`,
        {
          method: "GET",
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.message ||
          "Failed to fetch product reviews.",
      );
    }
  },
);

// FETCH REVIEW ELIGIBILITY

export const fetchReviewEligibility = createAsyncThunk(
  "userProduct/fetchReviewEligibility",

  async (productId, { dispatch, rejectWithValue }) => {
    try {
      if (!productId) {
        return rejectWithValue("Product ID is required.");
      }

      const response = await apiRequest(
        `/user/products/${productId}/review-eligibility/`,
        {
          method: "GET",
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.message ||
          "Failed to check review eligibility.",
      );
    }
  },
);

// CREATE PRODUCT REVIEW

export const createProductReview = createAsyncThunk(
  "userProduct/createProductReview",

  async ({ productId, rating, review }, { dispatch, rejectWithValue }) => {
    try {
      if (!productId) {
        return rejectWithValue("Product ID is required.");
      }

      const response = await apiRequest(
        `/user/products/${productId}/reviews/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rating,
            review,
          }),
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to submit review.",
      );
    }
  },
);

// UPDATE PRODUCT REVIEW

export const updateProductReview = createAsyncThunk(
  "userProduct/updateProductReview",

  async ({ reviewId, rating, review }, { dispatch, rejectWithValue }) => {
    try {
      if (!reviewId) {
        return rejectWithValue("Review ID is required.");
      }

      const response = await apiRequest(
        `/user/products/reviews/${reviewId}/edit/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rating,
            review,
          }),
        },
        dispatch,
      );
      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to update review.",
      );
    }
  },
);

export const deleteProductReview = createAsyncThunk(
  "userProduct/deleteProductReview",

  async (reviewId, { dispatch, rejectWithValue }) => {
    try {
      const response = await apiRequest(
        `/user/products/reviews/${reviewId}/delete/`,
        {
          method: "DELETE",
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to delete review.",
      );
    }
  },
);


export const fetchGlobalProducts = createAsyncThunk(
  "userProduct/fetchGlobalProducts",

  async (
    {
      search = "",
      nameSort = "",
      priceSort = "",
      categories = [],
      minPrice = "",
      maxPrice = "",
      page = 1,
    },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const params = new URLSearchParams();

      if (search.trim()) {
        params.append("search", search.trim());
      }

      if (nameSort) {
        params.append("name_sort", nameSort);
      }

      if (priceSort) {
        params.append("price_sort", priceSort);
      }

      if (categories.length > 0) {
        params.append("categories", categories.join(","));
      }

      if (minPrice !== "") {
        params.append("min_price", minPrice);
      }

      if (maxPrice !== "") {
        params.append("max_price", maxPrice);
      }

      if (page > 1) {
        params.append("page", page);
      }

      const queryString = params.toString();

      const url = `/user/products/${
        queryString ? `?${queryString}` : ""
      }`;

      const response = await apiRequest(
        url,
        {
          method: "GET",
        },
        dispatch,
      );

      return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
          error.response?.data?.error ||
          error.message ||
          "Failed to fetch global products.",
      );
    }
  },
);

const initialState = {
  products: [],
  count: 0,
  next: null,
  previous: null,
  loading: false,
  error: null,

  // Product Detail
  productDetail: null,
  detailLoading: false,
  detailError: null,
  relatedProducts: [],

  // New Arrivals
  newArrivals: [],
  newArrivalsLoading: false,
  newArrivalsError: null,
  newArrivalsCount: 0,
  newArrivalsCurrentPage: 1,
  newArrivalsTotalPages: 1,
  newArrivalsHasNext: false,
  newArrivalsHasPrevious: false,
  newArrivalsPageSize: 4,
  // Best Sellers
  bestSellers: [],
  bestSellersLoading: false,
  bestSellersError: null,
  bestSellersCount: 0,
  bestSellersCurrentPage: 1,
  bestSellersTotalPages: 1,
  bestSellersHasNext: false,
  bestSellersHasPrevious: false,
  bestSellersPageSize: 4,

  // PRODUCT REVIEWS AND RATINGS

  productRating: null,
  ratingLoading: false,
  ratingError: null,

  productReviews: [],
  reviewsCount: 0,
  reviewsNext: null,
  reviewsPrevious: null,
  reviewsLoading: false,
  reviewsError: null,

  reviewEligibility: null,
  eligibilityLoading: false,
  eligibilityError: null,

  reviewSubmitLoading: false,
  reviewSubmitError: null,
  reviewSubmitSuccess: null,

  reviewUpdateLoading: false,
  reviewUpdateError: null,
  reviewUpdateSuccess: null,

  // DELETE PRODUCT REVIEW

  reviewDeleteLoading: false,
  reviewDeleteError: null,
  reviewDeleteSuccess: null,



  // GLOBAL SEARCH PRODUCTS

  globalProducts: [],
  globalCount: 0,
  globalNext: null,
  globalPrevious: null,
  globalLoading: false,
  globalError: null,

};

const userProductSlice = createSlice({
  name: "userProduct",

  initialState,

  reducers: {
    clearUserProductError: (state) => {
      state.error = null;
    },

    clearCategoryProducts: (state) => {
      state.products = [];
      state.count = 0;
      state.next = null;
      state.previous = null;
      state.error = null;
    },

    clearProductDetail: (state) => {
      state.productDetail = null;
      state.detailLoading = false;
      state.relatedProducts = [];
      state.detailError = null;
    },

    clearProductDetailError: (state) => {
      state.detailError = null;
    },

    clearProductReviews: (state) => {
      state.productReviews = [];
      state.reviewsCount = 0;
      state.reviewsNext = null;
      state.reviewsPrevious = null;
      state.reviewsError = null;
    },

    clearReviewErrors: (state) => {
      state.ratingError = null;
      state.reviewsError = null;
      state.eligibilityError = null;
      state.reviewSubmitError = null;
      state.reviewUpdateError = null;
      state.reviewDeleteError = null;
    },

    clearReviewSubmitStatus: (state) => {
      state.reviewSubmitError = null;
      state.reviewSubmitSuccess = null;
      state.reviewUpdateError = null;
      state.reviewUpdateSuccess = null;
      state.reviewDeleteError = null;
      state.reviewDeleteSuccess = null;
    },

    clearGlobalProducts: (state) => {
      state.globalProducts = [];
      state.globalCount = 0;
      state.globalNext = null;
      state.globalPrevious = null;
      state.globalError = null;
    },

  },

  extraReducers: (builder) => {
    builder

      // PENDING

      .addCase(fetchCategoryProducts.pending, (state) => {
        state.loading = true;

        state.error = null;
      })

      // SUCCESS

      .addCase(fetchCategoryProducts.fulfilled, (state, action) => {
        state.loading = false;

        state.products = action.payload.results || [];
        state.count = action.payload.count || 0;
        state.next = action.payload.next || null;
        state.previous = action.payload.previous || null;
      })

      // ERROR

      .addCase(fetchCategoryProducts.rejected, (state, action) => {
        state.loading = false;

        state.error = action.payload || "Something went wrong.";
      })
      .addCase(fetchProductDetail.pending, (state) => {
        state.detailLoading = true;

        state.detailError = null;

        state.productDetail = null;
      })

      .addCase(fetchProductDetail.fulfilled, (state, action) => {
        state.detailLoading = false;

        state.productDetail = action.payload.product;

        state.relatedProducts = action.payload.related_products;
      })

      .addCase(fetchProductDetail.rejected, (state, action) => {
        state.detailLoading = false;

        state.productDetail = null;

        state.relatedProducts = [];

        state.detailError =
          action.payload || "Failed to fetch product details.";
      })

      
       // NEW ARRIVALS

      .addCase(fetchNewArrivals.pending, (state) => {
        state.newArrivalsLoading = true;
        state.newArrivalsError = null;
      })

      .addCase(fetchNewArrivals.fulfilled, (state, action) => {
        state.newArrivalsLoading = false;

        state.newArrivals = action.payload.results || [];
        state.newArrivalsCount = action.payload.count || 0;

        const page = action.meta.arg?.page || 1;
        const pageSize = action.meta.arg?.pageSize || 4;

        state.newArrivalsCurrentPage = page;
        state.newArrivalsPageSize = pageSize;

        state.newArrivalsTotalPages = Math.ceil(
          state.newArrivalsCount / pageSize
        );

        state.newArrivalsHasNext = Boolean(action.payload.next);
        state.newArrivalsHasPrevious = Boolean(action.payload.previous);
      })

      .addCase(fetchNewArrivals.rejected, (state, action) => {
        state.newArrivalsLoading = false;

        state.newArrivalsError =
          action.payload || "Failed to fetch new arrivals.";
      })

        // BEST SELLERS

      .addCase(fetchBestSellers.pending, (state) => {
        state.bestSellersLoading = true;
        state.bestSellersError = null;
      })

      .addCase(fetchBestSellers.fulfilled, (state, action) => {
        state.bestSellersLoading = false;

        state.bestSellers = action.payload.results || [];
        state.bestSellersCount = action.payload.count || 0;

        const page = action.meta.arg?.page || 1;
        const pageSize = action.meta.arg?.pageSize || 4;

        state.bestSellersCurrentPage = page;
        state.bestSellersPageSize = pageSize;

        state.bestSellersTotalPages = Math.ceil(
          state.bestSellersCount / pageSize
        );

        state.bestSellersHasNext = Boolean(action.payload.next);
        state.bestSellersHasPrevious = Boolean(action.payload.previous);
      })

      .addCase(fetchBestSellers.rejected, (state, action) => {
        state.bestSellersLoading = false;

        state.bestSellersError =
          action.payload || "Failed to fetch best sellers.";
      })

      // PRODUCT RATING SUMMARY

      .addCase(fetchProductRating.pending, (state) => {
        state.ratingLoading = true;
        state.ratingError = null;
      })

      .addCase(fetchProductRating.fulfilled, (state, action) => {
        state.ratingLoading = false;
        state.productRating = action.payload;
      })

      .addCase(fetchProductRating.rejected, (state, action) => {
        state.ratingLoading = false;

        state.ratingError = action.payload || "Failed to fetch product rating.";
      })

      // PRODUCT REVIEWS

      .addCase(fetchProductReviews.pending, (state) => {
        state.reviewsLoading = true;
        state.reviewsError = null;
      })

      .addCase(fetchProductReviews.fulfilled, (state, action) => {
        state.reviewsLoading = false;

        state.productReviews = action.payload.results || [];
        state.reviewsCount = action.payload.count || 0;
        state.reviewsNext = action.payload.next || null;
        state.reviewsPrevious = action.payload.previous || null;
      })

      .addCase(fetchProductReviews.rejected, (state, action) => {
        state.reviewsLoading = false;

        state.reviewsError =
          action.payload || "Failed to fetch product reviews.";
      })

      // REVIEW ELIGIBILITY

      .addCase(fetchReviewEligibility.pending, (state) => {
        state.eligibilityLoading = true;
        state.eligibilityError = null;
      })

      .addCase(fetchReviewEligibility.fulfilled, (state, action) => {
        state.eligibilityLoading = false;
        state.reviewEligibility = action.payload;
      })

      .addCase(fetchReviewEligibility.rejected, (state, action) => {
        state.eligibilityLoading = false;

        state.eligibilityError =
          action.payload || "Failed to check review eligibility.";
      })

      // CREATE PRODUCT REVIEW

      .addCase(createProductReview.pending, (state) => {
        state.reviewSubmitLoading = true;
        state.reviewSubmitError = null;
        state.reviewSubmitSuccess = null;
      })

      .addCase(createProductReview.fulfilled, (state, action) => {
        state.reviewSubmitLoading = false;
        state.reviewSubmitSuccess = action.payload.message;
      })

      .addCase(createProductReview.rejected, (state, action) => {
        state.reviewSubmitLoading = false;

        state.reviewSubmitError = action.payload || "Failed to submit review.";
      })

      // UPDATE PRODUCT REVIEW

      .addCase(updateProductReview.pending, (state) => {
        state.reviewUpdateLoading = true;
        state.reviewUpdateError = null;
        state.reviewUpdateSuccess = null;
      })

      .addCase(updateProductReview.fulfilled, (state, action) => {
        state.reviewUpdateLoading = false;
        state.reviewUpdateSuccess = action.payload.message;
      })

      .addCase(updateProductReview.rejected, (state, action) => {
        state.reviewUpdateLoading = false;

        state.reviewUpdateError = action.payload || "Failed to update review.";
      })

      // DELETE PRODUCT REVIEW

      .addCase(deleteProductReview.pending, (state) => {
        state.reviewDeleteLoading = true;
        state.reviewDeleteError = null;
        state.reviewDeleteSuccess = null;
      })

      .addCase(deleteProductReview.fulfilled, (state, action) => {
        state.reviewDeleteLoading = false;
        state.reviewDeleteSuccess = action.payload.message;
      })

      .addCase(deleteProductReview.rejected, (state, action) => {
        state.reviewDeleteLoading = false;

        state.reviewDeleteError = action.payload || "Failed to delete review.";
      })


      .addCase(fetchGlobalProducts.pending, (state) => {
        state.globalLoading = true;
        state.globalError = null;
      })

      .addCase(fetchGlobalProducts.fulfilled, (state, action) => {
        state.globalLoading = false;

        state.globalProducts = action.payload.results || [];
        state.globalCount = action.payload.count || 0;
        state.globalNext = action.payload.next || null;
        state.globalPrevious = action.payload.previous || null;
      })

      .addCase(fetchGlobalProducts.rejected, (state, action) => {
        state.globalLoading = false;

        state.globalError =
          action.payload || "Failed to fetch global products.";
      })

  },
});

export const {
  clearUserProductError,
  clearCategoryProducts,
  clearProductDetail,
  clearProductDetailError,
  clearProductReviews,
  clearReviewErrors,
  clearReviewSubmitStatus,
  clearGlobalProducts,
} = userProductSlice.actions;

export default userProductSlice.reducer;
