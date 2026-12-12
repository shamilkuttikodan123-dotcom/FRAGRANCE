
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";

// 1. Fetch Wishlist
export const fetchWishlist = createAsyncThunk(
    "wishlist/fetchWishlist",
    async (_, { rejectWithValue, dispatch }) => {
        try {
            const data = await apiRequest(
                "/user/wishlist/",
                {
                    method: "GET",
                },
                dispatch
            );

            return data;

        } catch (error) {
            return rejectWithValue(
                error?.message || "Failed to fetch wishlist."
            );
        }
    }
);


// 2. Add Product To Wishlist
export const addToWishlist = createAsyncThunk(
    "wishlist/addToWishlist",
    async (productId, { rejectWithValue, dispatch }) => {
        try {
            const data = await apiRequest(
                "/user/wishlist/add/",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        product_size_id: productId,
                    }),
                },
                dispatch
            );

            // Fetch updated wishlist
            const updatedWishlist = await apiRequest(
                "/user/wishlist/",
                {
                    method: "GET",
                },
                dispatch
            );

            return {
                response: data,
                wishlist: updatedWishlist,
            };

        } catch (error) {
            return rejectWithValue(
                error?.message || "Failed to add product to wishlist."
            );
        }
    }
);


// 3. Remove Product From Wishlist
export const removeFromWishlist = createAsyncThunk(
    "wishlist/removeFromWishlist",
    async (productId, { rejectWithValue, dispatch }) => {
        try {
            const data = await apiRequest(
                `/user/wishlist/remove/${productId}/`,
                {
                    method: "DELETE",
                },
                dispatch
            );

            // Fetch updated wishlist
            const updatedWishlist = await apiRequest(
                "/user/wishlist/",
                {
                    method: "GET",
                },
                dispatch
            );

            return {
                response: data,
                wishlist: updatedWishlist,
            };

        } catch (error) {
            return rejectWithValue(
                error?.message || "Failed to remove product from wishlist."
            );
        }
    }
);


// Initial State
const initialState = {
    wishlist: null,

    loading: false,
    actionLoading: false,

    error: null,
    actionError: null,

    successMessage: null,
};


// Wishlist Slice
const wishlistSlice = createSlice({
    name: "wishlist",

    initialState,

    reducers: {

        clearWishlistErrors: (state) => {
            state.error = null;
            state.actionError = null;
        },

        clearWishlistMessage: (state) => {
            state.successMessage = null;
        },

        clearWishlist: (state) => {
            state.wishlist = null;
            state.error = null;
            state.actionError = null;
            state.successMessage = null;
        },

    },

    extraReducers: (builder) => {

        // FETCH WISHLIST
        builder
            .addCase(fetchWishlist.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchWishlist.fulfilled, (state, action) => {
                state.loading = false;

                state.wishlist = action.payload?.wishlist ?? null;
            })

            .addCase(fetchWishlist.rejected, (state, action) => {
                state.loading = false;

                state.error =
                    action.payload?.detail ||
                    action.payload?.message ||
                    action.payload ||
                    "Failed to fetch wishlist.";
            });


        // ADD TO WISHLIST
        builder
            .addCase(addToWishlist.pending, (state) => {
                state.actionLoading = true;
                state.actionError = null;
                state.successMessage = null;
            })

            .addCase(addToWishlist.fulfilled, (state, action) => {
                state.actionLoading = false;

                state.wishlist =
                    action.payload?.wishlist?.wishlist ?? null;

                state.successMessage =
                    action.payload?.response?.message ||
                    "Product added to wishlist.";
            })

            .addCase(addToWishlist.rejected, (state, action) => {
                state.actionLoading = false;

                state.actionError =
                    action.payload?.detail ||
                    action.payload?.message ||
                    action.payload?.product_id?.[0] ||
                    action.payload ||
                    "Failed to add product to wishlist.";
            });


        // REMOVE FROM WISHLIST
        builder
            .addCase(removeFromWishlist.pending, (state) => {
                state.actionLoading = true;
                state.actionError = null;
                state.successMessage = null;
            })

            .addCase(removeFromWishlist.fulfilled, (state, action) => {
                state.actionLoading = false;

                state.wishlist =
                    action.payload?.wishlist?.wishlist ?? null;

                state.successMessage =
                    action.payload?.response?.message ||
                    "Product removed from wishlist.";
            })

            .addCase(removeFromWishlist.rejected, (state, action) => {
                state.actionLoading = false;

                state.actionError =
                    action.payload?.detail ||
                    action.payload?.message ||
                    action.payload ||
                    "Failed to remove product from wishlist.";
            });

    },
});


export const {
    clearWishlistErrors,
    clearWishlistMessage,
    clearWishlist,
} = wishlistSlice.actions;


export default wishlistSlice.reducer;
