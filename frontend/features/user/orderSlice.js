
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";


// =========================================
// ERROR MESSAGE HELPER
// =========================================


const getErrorMessage = (error) => {

    const data =
        error?.response?.data ||
        error?.data ||
        error;

    if (typeof data === "string") {
        return data;
    }

    if (typeof data?.detail === "string") {
        return data.detail;
    }

    if (typeof data?.message === "string") {
        return data.message;
    }

    if (typeof data === "object" && data !== null) {

        const firstValue = Object.values(data)[0];

        if (Array.isArray(firstValue)) {
            return firstValue[0];
        }

        if (typeof firstValue === "string") {
            return firstValue;
        }
    }

    return "Something went wrong. Please try again.";
};


// =========================================
// 1. FETCH USER ORDERS
// =========================================

export const fetchUserOrders = createAsyncThunk(

    "orders/fetchUserOrders",

    async (params = {}, { rejectWithValue, dispatch }) => {

        try {

            // Convert search and pagination params into URL query string
            const queryString = new URLSearchParams(
                Object.entries(params).filter(
                    ([, value]) => value !== undefined && value !== null && value !== ""
                )
            ).toString();

            const url = queryString
                ? `/user/orders/?${queryString}`
                : "/user/orders/";

            const response = await apiRequest(
                url,
                {
                    method: "GET",
                },
                dispatch
            );

               
                return response;
        } catch (error) {

            console.error("FETCH ORDERS ERROR:", error);

            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);


// =========================================
// 2. FETCH ORDER DETAILS
// =========================================

export const fetchOrderDetails = createAsyncThunk(

    "orders/fetchOrderDetails",

    async (orderId, { rejectWithValue, dispatch }) => {


        try {

            const response = await apiRequest(
                `/user/orders/${orderId}/`,
                {
                    method: "GET",
                },
                dispatch
            );


            return response.order;
        } catch (error) {


            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);


// =========================================
// 3. SUBMIT CANCELLATION REQUEST
// =========================================

export const submitOrderCancellation = createAsyncThunk(

    "orders/submitOrderCancellation",

    async (
        { orderId, order_item_id, reason },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const response = await apiRequest(
                `/user/orders/${orderId}/cancel/`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        order_item_id,
                        reason,
                    }),
                },
                dispatch
            );

            return response;

        } catch (error) {


            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);

// =========================================
// 4. SUBMIT RETURN REQUEST
// =========================================

export const submitReturnRequest = createAsyncThunk(

    "orders/submitReturnRequest",

    async (
        {
            orderId,
            order_item_id,
            reason,
            additional_comments = "",
        },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const response = await apiRequest(
                `/user/orders/${orderId}/return/`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        order_item_id,
                        reason,
                        additional_comments,
                    }),
                },
                dispatch
            );

            return response;

        } catch (error) {

            console.error("RETURN REQUEST ERROR:", error);

            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);

// =========================================
// 4. FETCH RETURN REASONS
// =========================================

export const fetchReturnReasons = createAsyncThunk(

    "orders/fetchReturnReasons",

    async (orderId, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                `/user/orders/${orderId}/return/`,
                {
                    method: "GET",
                },
                dispatch
            );

            return response.reasons;

        } catch (error) {

            console.error("FETCH RETURN REASONS ERROR:", error);

            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);




// =========================================
// 5. FETCH RETURN DETAILS
// =========================================

export const fetchReturnDetails = createAsyncThunk(

    "orders/fetchReturnDetails",

    async (returnId, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                `/user/orders/returns/${returnId}/`,
                {
                    method: "GET",
                },
                dispatch
            );

            return response.return_request;

        } catch (error) {

            console.error("FETCH RETURN DETAILS ERROR:", error);

            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);


// =========================================
// 5. FETCH ORDER INVOICE DATA
// =========================================

export const fetchOrderInvoice = createAsyncThunk(

    "orders/fetchOrderInvoice",

    async (orderId, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                `/user/orders/${orderId}/invoice/`,
                {
                    method: "GET",
                },
                dispatch
            );

                     
            return response.invoice;

        } catch (error) {

            console.error("FETCH INVOICE ERROR:", error);

            return rejectWithValue(
                getErrorMessage(error)
            );
        }
    }
);


// =========================================
// 6. INITIAL STATE
// =========================================

const initialState = {

    // Order List
    orders: [],
    pagination: null,

    // Order Details
    selectedOrder: null,

    // Return Details
    selectedReturn: null,
    returnDetailsLoading: false,

    // Invoice
    invoice: null,

    // Loading
    loading: false,
    detailsLoading: false,
    invoiceLoading: false,
    actionLoading: false,

    // Return Reasons
    returnReasons: [],
    returnReasonsLoading: false,

    // Success Messages
    successMessage: null,

    // Error
    error: null,
};


// =========================================
// 7. ORDER SLICE
// =========================================

const orderSlice = createSlice({

    name: "orders",

    initialState,

    reducers: {

        clearOrderError: (state) => {
            state.error = null;
        },

        clearOrderMessage: (state) => {
            state.successMessage = null;
        },

        clearSelectedOrder: (state) => {
            state.selectedOrder = null;
        },

        clearInvoice: (state) => {
            state.invoice = null;
        },
        clearSelectedReturn: (state) => {
            state.selectedReturn = null;
        },

    },


    // =====================================
    // EXTRA REDUCERS
    // =====================================

    extraReducers: (builder) => {

        builder

            // ---------------------------------
            // FETCH USER ORDERS
            // ---------------------------------

            .addCase(fetchUserOrders.pending, (state) => {

                state.loading = true;
                state.error = null;

            })

            .addCase(fetchUserOrders.fulfilled, (state, action) => {

                state.loading = false;

                state.orders = action.payload.results?.orders || [];

                state.pagination = {
                    count: action.payload.count,
                    next: action.payload.next,
                    previous: action.payload.previous,
                };

            })

            .addCase(fetchUserOrders.rejected, (state, action) => {

                state.loading = false;
                state.error = action.payload;

            })


            // ---------------------------------
            // FETCH ORDER DETAILS
            // ---------------------------------

            .addCase(fetchOrderDetails.pending, (state) => {

                state.detailsLoading = true;
                state.error = null;

            })

            .addCase(fetchOrderDetails.fulfilled, (state, action) => {

                state.detailsLoading = false;
                state.selectedOrder = action.payload;

            })

            .addCase(fetchOrderDetails.rejected, (state, action) => {

                state.detailsLoading = false;
                state.error = action.payload;

            })


            // ---------------------------------
            // CANCELLATION REQUEST
            // ---------------------------------

            .addCase(submitOrderCancellation.pending, (state) => {

                state.actionLoading = true;
                state.error = null;
                state.successMessage = null;

            })

            .addCase(submitOrderCancellation.fulfilled, (state, action) => {

                state.actionLoading = false;
                state.successMessage = action.payload.message;

            })

            .addCase(submitOrderCancellation.rejected, (state, action) => {

                state.actionLoading = false;
                state.error = action.payload;

            })


            // ---------------------------------
            // RETURN REQUEST
            // ---------------------------------

            .addCase(submitReturnRequest.pending, (state) => {

                state.actionLoading = true;
                state.error = null;
                state.successMessage = null;

            })

            .addCase(submitReturnRequest.fulfilled, (state, action) => {

                state.actionLoading = false;
                state.successMessage = action.payload.message;

            })

            .addCase(submitReturnRequest.rejected, (state, action) => {

                state.actionLoading = false;
                state.error = action.payload;

            })


            // ---------------------------------
            // FETCH RETURN REASONS
            // ---------------------------------

            .addCase(fetchReturnReasons.pending, (state) => {

                state.returnReasonsLoading = true;
                state.error = null;

            })

            .addCase(fetchReturnReasons.fulfilled, (state, action) => {

                state.returnReasonsLoading = false;
                state.returnReasons = action.payload;

            })

            .addCase(fetchReturnReasons.rejected, (state, action) => {

                state.returnReasonsLoading = false;
                state.error = action.payload;

            })


            // ---------------------------------
            // FETCH RETURN DETAILS
            // ---------------------------------

            .addCase(fetchReturnDetails.pending, (state) => {

                state.returnDetailsLoading = true;
                state.selectedReturn = null;
                state.error = null;

            })

            .addCase(fetchReturnDetails.fulfilled, (state, action) => {

                state.returnDetailsLoading = false;
                state.selectedReturn = action.payload;

            })

            .addCase(fetchReturnDetails.rejected, (state, action) => {

                state.returnDetailsLoading = false;
                state.error = action.payload;

            })


            // ---------------------------------
            // FETCH INVOICE
            // ---------------------------------

            .addCase(fetchOrderInvoice.pending, (state) => {

                state.invoiceLoading = true;
                state.error = null;

            })

            .addCase(fetchOrderInvoice.fulfilled, (state, action) => {

                state.invoiceLoading = false;
                state.invoice = action.payload;

            })

            .addCase(fetchOrderInvoice.rejected, (state, action) => {

                state.invoiceLoading = false;
                state.error = action.payload;

            });

    },

});


// =========================================
// 8. EXPORT ACTIONS
// =========================================

export const {
    clearOrderError,
    clearOrderMessage,
    clearSelectedOrder,
    clearSelectedReturn,
    clearInvoice,
} = orderSlice.actions;

// =========================================
// 9. EXPORT REDUCER
// =========================================

export default orderSlice.reducer;
