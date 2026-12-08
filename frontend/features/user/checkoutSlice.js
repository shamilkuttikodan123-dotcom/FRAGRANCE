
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
                        "Idempotency-Key": orderData.idempotencyKey,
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
// CREATE RAZORPAY ORDER
// =========================================

export const createRazorpayOrder = createAsyncThunk(

    "checkout/createRazorpayOrder",

    async (orderData, { rejectWithValue, dispatch }) => {

        try {

            const payload = {
                payment_method: "RAZORPAY",

                shipping_address: {
                    full_name: orderData.shipping_address.full_name,
                    address_nickname:
                        orderData.shipping_address.address_nickname || "",
                    phone_number: orderData.shipping_address.phone_number,
                    street_address: orderData.shipping_address.street_address,
                    city: orderData.shipping_address.city,
                    postal_code: orderData.shipping_address.postal_code,
                    country: orderData.shipping_address.country || "India",
                },
            };

            const response = await apiRequest(
                "/user/checkout/razorpay/create/",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Idempotency-Key": orderData.idempotencyKey,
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
// VERIFY RAZORPAY PAYMENT
// =========================================

export const verifyRazorpayPayment = createAsyncThunk(

    "checkout/verifyRazorpayPayment",

    async (paymentData, { rejectWithValue, dispatch }) => {

        try {

            const payload = {
                order_id: paymentData.order_id,
                razorpay_order_id: paymentData.razorpay_order_id,
                razorpay_payment_id: paymentData.razorpay_payment_id,
                razorpay_signature: paymentData.razorpay_signature,
            };

            const response = await apiRequest(
                "/user/checkout/razorpay/verify/",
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
// UPDATE FAILED RAZORPAY PAYMENT
// =========================================

export const updateFailedRazorpayPayment = createAsyncThunk(

    "checkout/updateFailedRazorpayPayment",

    async (paymentData, { rejectWithValue, dispatch }) => {

        try {

            const payload = {
                order_id: paymentData.order_id,
                razorpay_order_id: paymentData.razorpay_order_id,
                razorpay_payment_id: paymentData.razorpay_payment_id,
            };

            const response = await apiRequest(
                "/user/checkout/razorpay/payment-failed/",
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
// RETRY RAZORPAY PAYMENT
// =========================================

export const retryRazorpayPayment = createAsyncThunk(

    "checkout/retryRazorpayPayment",

    async (order_id, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                "/user/checkout/razorpay/retry/",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        order_id: order_id,
                    }),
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
// WALLET PAYMENT
// =========================================

export const payWithWallet = createAsyncThunk(

    "checkout/payWithWallet",

    async (orderData, { rejectWithValue, dispatch }) => {

        try {

            const payload = {
                payment_method: "WALLET",

                shipping_address: {
                    full_name: orderData.shipping_address.full_name,
                    address_nickname:
                        orderData.shipping_address.address_nickname || "",
                    phone_number: orderData.shipping_address.phone_number,
                    street_address: orderData.shipping_address.street_address,
                    city: orderData.shipping_address.city,
                    postal_code: orderData.shipping_address.postal_code,
                    country: orderData.shipping_address.country || "India",
                },
            };

            const response = await apiRequest(
                "/user/wallet/pay/",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Idempotency-Key": orderData.idempotencyKey,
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
// APPLY COUPON
// =========================================

export const applyCoupon = createAsyncThunk(

    "checkout/applyCoupon",

    async (couponCode, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                "/user/checkout/coupon/apply/",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        coupon_code: couponCode,
                    }),
                },
                dispatch
            );

            // Refresh checkout to get updated coupon discount and total.
            dispatch(fetchCheckoutDetails());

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
// REMOVE APPLIED COUPON
// =========================================

export const removeAppliedCoupon = createAsyncThunk(

    "checkout/removeAppliedCoupon",

    async (_, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                "/user/checkout/coupon/remove/",
                {
                    method: "DELETE",
                },
                dispatch
            );

            // Refresh checkout after removing coupon.
            dispatch(fetchCheckoutDetails());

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


    creatingRazorpayOrder: false,

    razorpayOrderError: null,

    verifyingRazorpayPayment: false,

    razorpayVerificationError: null,

    retryingRazorpayPayment: false,

    razorpayRetryError: null,

    payingWithWallet: false,

    walletPaymentError: null,
    // COUPON
    applyingCoupon: false,

    couponApplyError: null,

    removingCoupon: false,

    couponRemoveError: null,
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
        clearCouponApplyError: (state) => {
            state.couponApplyError = null;
        },

        clearCouponRemoveError: (state) => {
            state.couponRemoveError = null;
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
            )

            // =================================
            // CREATE RAZORPAY ORDER
            // =================================

            .addCase(
                createRazorpayOrder.pending,
                (state) => {

                    state.creatingRazorpayOrder = true;
                    state.razorpayOrderError = null;
                }
            )

            .addCase(
                createRazorpayOrder.fulfilled,
                (state, action) => {

                    state.creatingRazorpayOrder = false;

                    state.order = action.payload;

                    state.razorpayOrderError = null;
                }
            )

            .addCase(
                createRazorpayOrder.rejected,
                (state, action) => {

                    state.creatingRazorpayOrder = false;

                    state.razorpayOrderError = action.payload;
                }
            )


            // =================================
            // VERIFY RAZORPAY PAYMENT
            // =================================

            .addCase(
                verifyRazorpayPayment.pending,
                (state) => {

                    state.verifyingRazorpayPayment = true;
                    state.razorpayVerificationError = null;

                }
            )

            .addCase(
                verifyRazorpayPayment.fulfilled,
                (state, action) => {

                    state.verifyingRazorpayPayment = false;

                    state.order = action.payload;

                    state.razorpayVerificationError = null;

                    state.checkout = null;

                }
            )

            .addCase(
                verifyRazorpayPayment.rejected,
                (state, action) => {

                    state.verifyingRazorpayPayment = false;

                    state.razorpayVerificationError = action.payload;

                }
            )
            // =================================
            // RETRY RAZORPAY PAYMENT
            // =================================

            .addCase(
                retryRazorpayPayment.pending,
                (state) => {

                    state.retryingRazorpayPayment = true;
                    state.razorpayRetryError = null;

                }
            )

            .addCase(
                retryRazorpayPayment.fulfilled,
                (state, action) => {

                    state.retryingRazorpayPayment = false;
                    state.order = action.payload;
                    state.razorpayRetryError = null;

                }
            )

            .addCase(
                retryRazorpayPayment.rejected,
                (state, action) => {

                    state.retryingRazorpayPayment = false;
                    state.razorpayRetryError = action.payload;

                }
            )

            // =================================
            // WALLET PAYMENT
            // =================================

            .addCase(
                payWithWallet.pending,
                (state) => {

                    state.payingWithWallet = true;
                    state.walletPaymentError = null;
                    state.message = null;
                }
            )

            .addCase(
                payWithWallet.fulfilled,
                (state, action) => {

                    state.payingWithWallet = false;

                    state.order = action.payload;

                    state.message = action.payload?.message || null;

                    state.walletPaymentError = null;

                    state.checkout = null;
                }
            )

            .addCase(
                payWithWallet.rejected,
                (state, action) => {

                    state.payingWithWallet = false;

                    state.walletPaymentError = action.payload;
                }
            )
            // =========================================
            // APPLY COUPON
            // =========================================

            .addCase(applyCoupon.pending, (state) => {

                state.applyingCoupon = true;
                state.couponApplyError = null;

            })

            .addCase(applyCoupon.fulfilled, (state) => {

                state.applyingCoupon = false;
                state.couponApplyError = null;

            })

            .addCase(applyCoupon.rejected, (state, action) => {

                state.applyingCoupon = false;

                state.couponApplyError =
                    action.payload || "Failed to apply coupon.";

            })


            // =========================================
            // REMOVE APPLIED COUPON
            // =========================================

            .addCase(removeAppliedCoupon.pending, (state) => {

                state.removingCoupon = true;
                state.couponRemoveError = null;

            })

            .addCase(removeAppliedCoupon.fulfilled, (state) => {

                state.removingCoupon = false;
                state.couponRemoveError = null;

            })

            .addCase(removeAppliedCoupon.rejected, (state, action) => {

                state.removingCoupon = false;

                state.couponRemoveError =
                    action.payload || "Failed to remove coupon.";

            })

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
    clearCouponApplyError,
    clearCouponRemoveError,
} = checkoutSlice.actions;


// =========================================
// EXPORT REDUCER
// =========================================

export default checkoutSlice.reducer;
