
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";






export const fetchProducts = createAsyncThunk(
    "product/fetchProducts",

    async (params = {}, { dispatch, rejectWithValue }) => {
        try {
            const queryParams = new URLSearchParams();

            if (params.page) {
                queryParams.append("page", params.page);
            }

            if (params.page_size) {
                queryParams.append("page_size", params.page_size);
            }

            if (params.search) {
                queryParams.append("search", params.search);
            }

            if (params.status) {
                queryParams.append("status", params.status);
            }

            const queryString = queryParams.toString();

            const response = await apiRequest(
                `/admin/product/?${queryString}`,
                {
                    method: "GET"
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {
            return rejectWithValue(
                    error?.message || "Failed to fetch products"

            );
        }
    }
);



export const fetchProductDetails = createAsyncThunk(
    "product/fetchProductDetails",

    async (productId, { dispatch, rejectWithValue }) => {
        try {
            const response = await apiRequest(
                `/admin/product/${productId}/`,
                {
                    method: "GET"
                },
                dispatch,
                true
            );

            // Backend response: { message, data: product }
            // apiRequest returns the parsed response body.
            return response.data;

        } catch (error) {
            return rejectWithValue(
                error?.message || "Failed to fetch product"
            );
        }
    }
);




export const createProduct = createAsyncThunk(
    "product/createProduct",

    async (formData, { dispatch, rejectWithValue }) => {
        try {
            const response = await apiRequest(
                '/admin/product/',
                {
                    method: "POST",
                    body: formData
                },
                dispatch,
                true
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(error);
        }
    }
);



export const updateProduct = createAsyncThunk(
    "product/updateProduct",

    async (
        { productId, formData },
        { dispatch, rejectWithValue }
    ) => {
        try {
            const response = await apiRequest(
                `/admin/product/${productId}/`,
                {
                    method: "PUT",
                    body: formData
                },
                dispatch,
                true
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(error);
        }
    }
);



export const toggleProductStatus = createAsyncThunk(
    "product/toggleProductStatus",

    async (
        { productId, is_active },
        { rejectWithValue, dispatch }
    ) => {
        try {
            const response = await apiRequest(
                `/admin/product/${productId}/`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ is_active }),
                    headers: {
                        "Content-Type": "application/json"
                    }
                },
                dispatch,
                true
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(error);
        }
    }
);



const initialState = {

    // Product List
    products: [],

    // Single Product
    selectedProduct: null,

    // Pagination
    count: 0,
    next: null,
    previous: null,

    //stats
    stats:null,

    // Loading States
    loading: false,
    detailsLoading: false,
    submitting: false,

    // Error
    error: null,
    statusError:null,

    // Success Message
    successMessage: null
};



const productSlice = createSlice({

    name: "product",

    initialState,

    reducers: {

        clearProductError: (state) => {
            state.error = null;
        },

        clearProductMessage: (state) => {
            state.successMessage = null;
        },

        clearSelectedProduct: (state) => {
            state.selectedProduct = null;
        },

        resetProductState: () => {
            return initialState;
        }

    },




    extraReducers: (builder) => {

        builder


            .addCase(fetchProducts.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchProducts.fulfilled, (state, action) => {
                state.loading = false;

                state.products = action.payload.results || [];

                state.count = action.payload.count || 0;

                state.next = action.payload.next || null;

                state.previous = action.payload.previous || null;

                state.stats=action.payload.stats
            })

            .addCase(fetchProducts.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })



            .addCase(fetchProductDetails.pending, (state) => {
                state.detailsLoading = true;
                state.error = null;
                state.selectedProduct = null;
            })

            .addCase(fetchProductDetails.fulfilled, (state, action) => {
                state.detailsLoading = false;
                state.selectedProduct = action.payload;
            })

            .addCase(fetchProductDetails.rejected, (state, action) => {
                state.detailsLoading = false;
                state.error = action.payload;
            })



            .addCase(createProduct.pending, (state) => {
                state.submitting = true;
                state.error = null;
                state.successMessage = null;
            })

            .addCase(createProduct.fulfilled, (state, action) => {
                state.submitting = false;

                state.selectedProduct = action.payload;

                state.successMessage = "Product created successfully";
            })

            .addCase(createProduct.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload;
            })


            .addCase(updateProduct.pending, (state) => {
                state.submitting = true;
                state.error = null;
                state.successMessage = null;
            })

            .addCase(updateProduct.fulfilled, (state, action) => {
                state.submitting = false;

                state.selectedProduct = action.payload;

                state.successMessage = "Product updated successfully";
            })

            .addCase(updateProduct.rejected, (state, action) => {
                state.submitting = false;
                state.error = action.payload;
            })
           .addCase(toggleProductStatus.pending, (state) => {
                state.statusError = null;
            })

            .addCase(toggleProductStatus.fulfilled, (state, action) => {
                state.selectedProduct = action.payload;
                state.statusError = null;
            })

            .addCase(toggleProductStatus.rejected, (state, action) => {
                state.statusError = action.payload;
            });

    }

});



export const {
    clearProductError,
    clearProductMessage,
    clearSelectedProduct,
    resetProductState
} = productSlice.actions;



export default productSlice.reducer;
