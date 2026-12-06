
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";

// ERROR HANDLER

const getErrorMessage = (error, fallback) => {
    if (typeof error === "string") {
        return error;
    }

    return (
        error?.detail ||
        error?.message ||
        error?.error ||
        fallback
    );
};


// 1. FETCH ADMIN ORDERS

export const fetchAdminOrders = createAsyncThunk(
    "adminOrders/fetchAdminOrders",

    async (queryParams = {}, { rejectWithValue, dispatch }) => {

        try {

            const params = new URLSearchParams();

            Object.entries(queryParams).forEach(([key, value]) => {

                if (
                    value !== undefined &&
                    value !== null &&
                    value !== ""
                ) {
                    params.append(key, value);
                }

            });

            const queryString = params.toString();

            const endpoint = queryString
                ? `/admin/orders/?${queryString}`
                : `/admin/orders/`;

            const data = await apiRequest(
                endpoint,
                {
                    method: "GET",
                },
                dispatch,
                true
            );

            return data;

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(
                    error,
                    "Failed to fetch orders."
                )
            );

        }

    }
);


// 2. FETCH ADMIN ORDER DETAILS

export const fetchAdminOrderDetail = createAsyncThunk(
    "adminOrders/fetchAdminOrderDetail",

    async (orderId, { rejectWithValue, dispatch }) => {

        try {

            const data = await apiRequest(
                `/admin/orders/${orderId}/`,
                {
                    method: "GET",
                },
                dispatch,
                true
            );

            return data;

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(
                    error,
                    "Failed to fetch order details."
                )
            );

        }

    }
);


// 3. UPDATE ADMIN ORDER ITEM STATUS

export const updateAdminOrderItemStatus = createAsyncThunk(
    "adminOrders/updateAdminOrderItemStatus",

    async (
        { orderId, order_item_id, status },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const data = await apiRequest(
                `/admin/orders/${orderId}/update-item-status/`,
                {
                    method: "PATCH",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        order_item_id,
                        status,
                    }),
                },
                dispatch,
                true
            );

            return {
                orderId,
                ...data,
            };

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(
                    error,
                    "Failed to update product status."
                )
            );

        }

    }
);
// 4. ADMIN ORDER CANCELLATION

export const cancelAdminOrder = createAsyncThunk(
    "adminOrders/cancelAdminOrder",

    async (
        { orderId, order_item_id, reason },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const data = await apiRequest(
                `/admin/orders/${orderId}/cancel-item/`,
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
                dispatch,
                true
            );

            return {
                orderId,
                ...data,
            };

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(
                    error,
                    "Failed to cancel order."
                )
            );

        }

    }
);


// INITIAL STATE

const initialState = {

    // Order list
    orders: [],

    stats: {},

    // Pagination
    count: 0,
    next: null,
    previous: null,

    // Order details
    selectedOrder: null,

    // Cancellation response
    cancellationResult: null,

    // Loading states
    ordersLoading: false,
    detailLoading: false,
    statusLoading: false,
    cancellationLoading: false,

    // Errors
    ordersError: null,
    detailError: null,
    statusError: null,
    cancellationError: null,

};


// ADMIN ORDER SLICE

const adminOrderSlice = createSlice({

    name: "adminOrders",

    initialState,

    reducers: {

        clearAdminOrderErrors: (state) => {

            state.ordersError = null;
            state.detailError = null;
            state.statusError = null;
            state.cancellationError = null;

        },

        clearSelectedAdminOrder: (state) => {

            state.selectedOrder = null;
            state.detailError = null;

        },

        clearAdminCancellationResult: (state) => {

            state.cancellationResult = null;
            state.cancellationError = null;

        },

    },


    extraReducers: (builder) => {

        // FETCH ORDERS
        

        builder

            .addCase(fetchAdminOrders.pending, (state) => {

                state.ordersLoading = true;
                state.ordersError = null;

            })

            .addCase(fetchAdminOrders.fulfilled, (state, action) => {

                state.ordersLoading = false;

                // DRF pagination response:
                // data.results.orders

                const result = action.payload?.results;

                state.orders = result?.orders || [];

                state.stats = result?.stats || {};

                state.count = action.payload?.count || 0;

                state.next = action.payload?.next || null;

                state.previous = action.payload?.previous || null;

            })

            .addCase(fetchAdminOrders.rejected, (state, action) => {

                state.ordersLoading = false;

                state.ordersError = action.payload;

            });


        // FETCH ORDER DETAILS

        builder

            .addCase(fetchAdminOrderDetail.pending, (state) => {

                state.detailLoading = true;
                state.detailError = null;

            })

            .addCase(fetchAdminOrderDetail.fulfilled, (state, action) => {

                state.detailLoading = false;

                state.selectedOrder = action.payload?.order || null;

            })

            .addCase(fetchAdminOrderDetail.rejected, (state, action) => {

                state.detailLoading = false;

                state.detailError = action.payload;

            });


      

// UPDATE ADMIN ORDER ITEM STATUS

builder

    .addCase(updateAdminOrderItemStatus.pending, (state) => {

        state.statusLoading = true;
        state.statusError = null;

    })

    .addCase(updateAdminOrderItemStatus.fulfilled, (state, action) => {

        state.statusLoading = false;

        const {
            orderId,
            order_item_id,
            item_status,
            order_status,
            delivered_at,
            item_payment_status,
            order_payment_status,
        } = action.payload;

        // Update selected order
        if (
            state.selectedOrder &&
            state.selectedOrder.order_number === orderId
        ) {

            state.selectedOrder.order_status = order_status;
            state.selectedOrder.payment_status = order_payment_status;

            const item = state.selectedOrder.items.find(
                (item) => Number(item.id) === Number(order_item_id)
            );

            if (item) {

                item.status = item_status;

                if (delivered_at) {
                    item.delivered_at = delivered_at;
                }

                if (item_payment_status) {
                    item.payment_status = item_payment_status;
                }
            }
        }

        // Update order list
        const order = state.orders.find(
            (item) => item.order_number === orderId
        );

        if (order) {
            order.order_status = order_status;
            order.payment_status = order_payment_status;
        }

    })

    .addCase(updateAdminOrderItemStatus.rejected, (state, action) => {

        state.statusLoading = false;
        state.statusError = action.payload;

    });

        // CANCEL ORDER

        builder

            .addCase(cancelAdminOrder.pending, (state) => {

                state.cancellationLoading = true;
                state.cancellationError = null;
                state.cancellationResult = null;

            })

            .addCase(cancelAdminOrder.fulfilled, (state, action) => {

                state.cancellationLoading = false;

                state.cancellationResult = action.payload;

            })

            .addCase(cancelAdminOrder.rejected, (state, action) => {

                state.cancellationLoading = false;

                state.cancellationError = action.payload;

            });

    },

});


export const {
    clearAdminOrderErrors,
    clearSelectedAdminOrder,
    clearAdminCancellationResult,
} = adminOrderSlice.actions;


export default adminOrderSlice.reducer;
