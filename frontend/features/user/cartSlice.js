import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";
import { fetchWishlist } from "./wishlistSlice";

export const addToCart = createAsyncThunk(
    "cart/addToCart",

    async (
        { product_id, product_size_id, quantity = 1 },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const response = await apiRequest(
                "/user/cart/add/",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        product_id,
                        product_size_id,
                        quantity,
                    }),
                },
                dispatch
            );

            // Refresh wishlist if product was removed
            // by the backend after successful cart addition

            if (response.wishlist_removed) {
                await dispatch(fetchWishlist()).unwrap();
            }

            return response;

        } catch (error) {

            return rejectWithValue(error);

        }
    }
);




export const fetchCart = createAsyncThunk(
    "cart/fetchCart",

    async (_, { rejectWithValue, dispatch }) => {

        try {
            const response = await apiRequest(
                "/user/cart/",
                {
                    method: "GET",
                },
                dispatch
            );

            return response
        } catch (error) {
            return rejectWithValue(
               error
            );
        }
    }
);


export const updateCartItem = createAsyncThunk(
    "cart/updateCartItem",

    async ({ itemId, quantity }, { rejectWithValue, dispatch }) => {

        try {
            const response = await apiRequest(
                `/user/cart/update/${itemId}/`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        quantity,
                    }),
                },
                dispatch
            );

            return response

        } catch (error) {
            return rejectWithValue(
               error
            );
        }
    }
);




export const removeCartItem = createAsyncThunk(
    "cart/removeCartItem",

    async (itemId, { rejectWithValue, dispatch }) => {

        try {
            const response = await apiRequest(
                `/user/cart/remove/${itemId}/`,
                {
                    method: "DELETE",
                },
                dispatch
            );

            return response

        } catch (error) {
            return rejectWithValue(
                error
            );
        }
    }
);


const initialState = {
    cart: null,

    loading: false,
    error: null,
    message: null,

    addLoading: false,
    updateLoading: false,
    removeLoading: false,
};



const cartSlice = createSlice({

    name: "cart",

    initialState,

    reducers: {

        clearCartError: (state) => {
            state.error = null;
        },

        clearCartMessage: (state) => {
            state.message = null;
        },

        clearCart: (state) => {
            state.cart = null;
            state.error = null;
            state.message = null;
            state.loading = false;
            state.addLoading = false;
            state.updateLoading = false;
            state.removeLoading = false;
        },

    },

    extraReducers: (builder) => {

        builder

 
            .addCase(fetchCart.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchCart.fulfilled, (state, action) => {
                state.loading = false;
                state.cart = action.payload.cart;
                state.message = action.payload.message;
            })

            .addCase(fetchCart.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })



            .addCase(addToCart.pending, (state) => {
                state.addLoading = true;
                state.error = null;
                state.message = null;
            })

            .addCase(addToCart.fulfilled, (state, action) => {
                state.addLoading = false;
                state.cart = action.payload.cart;
                state.message = action.payload.message;
            })

            .addCase(addToCart.rejected, (state, action) => {
                state.addLoading = false;
                state.error = action.payload;
            })


            .addCase(updateCartItem.pending, (state) => {
                state.updateLoading = true;
                state.error = null;
            })

            .addCase(updateCartItem.fulfilled, (state, action) => {
                state.updateLoading = false;
                state.cart = action.payload.cart;
                state.message = action.payload.message;
            })

            .addCase(updateCartItem.rejected, (state, action) => {
                state.updateLoading = false;
                state.error = action.payload;
            })


      

            .addCase(removeCartItem.pending, (state) => {
                state.removeLoading = true;
                state.error = null;
            })

            .addCase(removeCartItem.fulfilled, (state, action) => {
                state.removeLoading = false;
                state.cart = action.payload.cart;
                state.message = action.payload.message;
            })

            .addCase(removeCartItem.rejected, (state, action) => {
                state.removeLoading = false;
                state.error = action.payload;
            });

    },

});



export const {
    clearCartError,
    clearCartMessage,
    clearCart,
} = cartSlice.actions;




export default cartSlice.reducer;