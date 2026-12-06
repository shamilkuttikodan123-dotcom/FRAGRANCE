
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";

// =========================================
// ERROR MESSAGE HELPER
// =========================================

const getErrorMessage = (error) => {

    if (typeof error === "string") {
        return error;
    }

    if (error?.message) {
        return error.message;
    }

    if (error?.detail) {
        return error.detail;
    }
    if (Array.isArray(error?.stock_errors)) {

        return error.stock_errors
            .map((item) => {

                if (typeof item === "string") {
                    return item;
                }

                return item?.message || item?.product_name || "";

            })
            .filter(Boolean)
            .join(" ");
    }

    if (error?.shipping_address) {

        const addressError = error.shipping_address;

        if (typeof addressError === "string") {
            return addressError;
        }

        if (Array.isArray(addressError)) {
            return addressError.join(", ");
        }

        if (typeof addressError === "object") {

            const firstError = Object.values(addressError)[0];

            if (Array.isArray(firstError)) {
                return firstError[0];
            }

            return firstError;
        }
    }

    if (error?.address_id) {
        return Array.isArray(error.address_id)
            ? error.address_id[0]
            : error.address_id;
    }

    if (error?.cart) {
        return Array.isArray(error.cart)
            ? error.cart[0]
            : error.cart;
    }

    if (error?.payment_method) {
        return Array.isArray(error.payment_method)
            ? error.payment_method[0]
            : error.payment_method;
    }

    if (error?.non_field_errors) {
        return error.non_field_errors[0];
    }

    if (typeof error === "object" && error !== null) {

        const firstKey = Object.keys(error)[0];

        if (firstKey) {

            const firstError = error[firstKey];

            if (Array.isArray(firstError)) {
                return firstError[0];
            }

            return firstError;
        }
    }

    return "Something went wrong. Please try again.";
};


// =========================================
// FETCH CHECKOUT DETAILS
// =========================================

export const fetchCheckoutDetails = createAsyncThunk(

    "checkout/fetchCheckoutDetails",

    async (_, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                "/user/checkout/",
                {
                    method: "GET",
                },
                dispatch
            );

            return response.data;

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);


// =========================================
// PLACE ORDER
// =========================================
// =========================================
// PLACE ORDER
// =========================================

export const placeOrder = createAsyncThunk(

    "checkout/placeOrder",

    async (orderData, { rejectWithValue, dispatch }) => {

        try {

            const payload = {
                payment_method: orderData.payment_method || "COD",

                shipping_address: {
                    full_name: orderData.shipping_address.full_name,
                    address_nickname: orderData.shipping_address.address_nickname || "",
                    phone_number: orderData.shipping_address.phone_number,
                    street_address: orderData.shipping_address.street_address,
                    city: orderData.shipping_address.city,
                    postal_code: orderData.shipping_address.postal_code,
                    country: orderData.shipping_address.country || "India",
                },
            };

            const response = await apiRequest(
                "/user/checkout/place-order/",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify(payload),
                },
                dispatch
            );

            return {
                ...response.data,
                message: response.message,
            };

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);

// =========================================
// INITIAL STATE
// =========================================

const initialState = {

    checkout: null,

    order: null,

    loading: false,

    placingOrder: false,

    error: null,

    placeOrderError: null,

    message: null,
};


// =========================================
// CHECKOUT SLICE
// =========================================

const checkoutSlice = createSlice({

    name: "checkout",

    initialState,

    reducers: {

        clearCheckoutError: (state) => {
            state.error = null;
        },

        clearPlaceOrderError: (state) => {
            state.placeOrderError = null;
        },

        clearCheckoutMessage: (state) => {
            state.message = null;
        },

        setCheckoutOrder: (state, action) => {
            state.order = action.payload;
        },

        clearOrder: (state) => {
            state.order = null;
        },

        resetCheckout: () => {
            return initialState;
        },

    },


    // =====================================
    // EXTRA REDUCERS
    // =====================================

    extraReducers: (builder) => {

        builder

            // =================================
            // FETCH CHECKOUT DETAILS
            // =================================

            .addCase(
                fetchCheckoutDetails.pending,
                (state) => {

                    state.loading = true;
                    state.error = null;
                }
            )

            .addCase(
                fetchCheckoutDetails.fulfilled,
                (state, action) => {

                    state.loading = false;
                    state.checkout = action.payload;
                    state.error = null;
                }
            )

            .addCase(
                fetchCheckoutDetails.rejected,
                (state, action) => {

                    state.loading = false;
                    state.error = action.payload;
                }
            )


            // =================================
            // PLACE ORDER
            // =================================

            .addCase(
                placeOrder.pending,
                (state) => {

                    state.placingOrder = true;
                    state.placeOrderError = null;
                    state.message = null;
                }
            )

            .addCase(
                placeOrder.fulfilled,
                (state, action) => {

                    state.placingOrder = false;

                    state.order = action.payload;

                    state.message = action.payload?.message || null;

                    state.placeOrderError = null;

                    state.checkout = null;
                }
            )

            .addCase(
                placeOrder.rejected,
                (state, action) => {

                    state.placingOrder = false;
                    state.placeOrderError = action.payload;
                }
            );

    },

});

// =========================================
// EXPORT ACTIONS
// =========================================

export const {
    clearCheckoutError,
    clearPlaceOrderError,
    clearCheckoutMessage,
    setCheckoutOrder,
    clearOrder,
    resetCheckout,
} = checkoutSlice.actions;


// =========================================
// EXPORT REDUCER
// =========================================

export default checkoutSlice.reducer;
