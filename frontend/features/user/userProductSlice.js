
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";


export const fetchCategoryProducts = createAsyncThunk(

    "userProduct/fetchCategoryProducts",

    async (
        {
            categoryId,
            search = "",
            nameSort = "",
            priceSort = "",
            page = 1
        },
        { dispatch, rejectWithValue }
    ) => {

        try {

            if (!categoryId) {
                return rejectWithValue("Category ID is required.");
            }

            // QUERY PARAMETERS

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

            if (page > 1) {
                params.append("page", page);
            }


            // API URL

            const queryString = params.toString();

            const url = `/user/category/${categoryId}/products/${
                queryString ? `?${queryString}` : ""
            }`;


            // API REQUEST

            const response = await apiRequest(
                url,
                {
                    method: "GET"
                },
                dispatch
            );

            return response;

        } catch (error) {

            return rejectWithValue(
                error.response?.data?.detail ||
                error.response?.data?.error ||
                error.message ||
                "Failed to fetch category products."
            );

        }

    }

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
                    method: "GET"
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
                "Failed to fetch product details."
            );

        }

    }

);





export const fetchNewArrivals = createAsyncThunk(

    "userProduct/fetchNewArrivals",

    async (_, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(
                "/user/products/new-arrivals/",
                {
                    method: "GET"
                },
                dispatch
            );

            return response.products || [];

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

        }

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

                state.error =
                    action.payload || "Something went wrong.";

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
                state.newArrivals = action.payload;

            })

            .addCase(fetchNewArrivals.rejected, (state, action) => {

                state.newArrivalsLoading = false;

                state.newArrivalsError =
                    action.payload || "Failed to fetch new arrivals.";

            })






    }

});


export const {
    clearUserProductError,
    clearCategoryProducts,
    clearProductDetail,
    clearProductDetailError
} = userProductSlice.actions;


export default userProductSlice.reducer;
