
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import { apiRequest } from "../../src/utils/apiRequest";



// ERROR MESSAGE HELPER

const getErrorMessage = (error) => {
    return (
        error?.errors ||
        error?.detail ||
        error?.message ||
        error?.error ||
        "Something went wrong. Please try again."
    );
};


// 1. FETCH ALL COUPONS

export const fetchAdminCoupons = createAsyncThunk(
    "adminCoupons/fetchAdminCoupons",

    async (params = {}, { rejectWithValue, dispatch }) => {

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
                        // EXPIRY FILTER
            if (params.expiry_status) {
                queryParams.append("expiry_status", params.expiry_status);
            }

            // USAGE LIMIT FILTER
            if (params.usage_status) {
                queryParams.append("usage_status", params.usage_status);
            }

            const queryString = queryParams.toString();

            const endpoint = queryString
                ? `/admin/coupon/?${queryString}`
                : "/admin/coupon/";
            const response = await apiRequest(
                endpoint,
                {
                    method: "GET"
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(getErrorMessage(error));
        }
    }
);


// 2. CREATE COUPON

export const createAdminCoupon = createAsyncThunk(
    "adminCoupons/createAdminCoupon",

    async (couponData, { rejectWithValue, dispatch }) => {

        try {

            const response = await apiRequest(
                "/admin/coupon/",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(couponData)
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(getErrorMessage(error));
        }
    }
);


// 3. FETCH PARTICULAR COUPON DETAILS AND USAGE HISTORY

export const fetchAdminCouponDetail = createAsyncThunk(
    "adminCoupons/fetchAdminCouponDetail",

    async (
        { couponId, page = 1, page_size = 5 },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const queryParams = new URLSearchParams({
                page: page,
                page_size: page_size
            });

            const response = await apiRequest(
                `/admin/coupon/${couponId}/?${queryParams.toString()}`,
                {
                    method: "GET"
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(getErrorMessage(error));
        }
    }
);


// 4. UPDATE COUPON

export const updateAdminCoupon = createAsyncThunk(
    "adminCoupons/updateAdminCoupon",

    async (
        { couponId, couponData },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const response = await apiRequest(
                `/admin/coupon/${couponId}/`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(couponData)
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(getErrorMessage(error));
        }
    }
);


// 5. ACTIVATE / DEACTIVATE COUPON

export const updateAdminCouponStatus = createAsyncThunk(
    "adminCoupons/updateAdminCouponStatus",

    async (
        { couponId, status },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const response = await apiRequest(
                `/admin/coupon/${couponId}/status/`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ status })
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(getErrorMessage(error));
        }
    }
);


// INITIAL STATE

const initialState = {

    // COUPON LIST

    coupons: [],

    count: 0,
    next: null,
    previous: null,

    // SELECTED COUPON DETAILS

    selectedCoupon: null,

    // COUPON USAGE HISTORY

    couponUsages: [],
    usageCount: 0,

    usagePagination: {
        count: 0,
        next: null,
        previous: null
    },

        stats: {
        total_coupons: 0,
        active_coupons: 0,
        inactive_coupons: 0
    },

    // LOADING STATES

    loading: false,
    createLoading: false,
    detailLoading: false,
    updateLoading: false,
    statusLoading: false,

    // ERRORS

    error: null
};


// COUPON SLICE

const adminCouponSlice = createSlice({

    name: "adminCoupons",

    initialState,

    reducers: {

        clearCouponError: (state) => {
            state.error = null;
        },

        clearSelectedCoupon: (state) => {

            state.selectedCoupon = null;
            state.couponUsages = [];
            state.usageCount = 0;

            state.usagePagination = {
                count: 0,
                next: null,
                previous: null
            };
        },

        resetAdminCoupons: () => initialState

    },


    extraReducers: (builder) => {

        builder


        // --------------------------------
        // FETCH COUPONS
        // --------------------------------

        .addCase(fetchAdminCoupons.pending, (state) => {

            state.loading = true;
            state.error = null;

        })

        .addCase(fetchAdminCoupons.fulfilled, (state, action) => {

            state.loading = false;

            // DRF pagination response:
            // results = { success, message, data }

            const result = action.payload.results;

            state.coupons = result?.data || [];

            state.count = action.payload.count || 0;
            state.next = action.payload.next || null;
            state.previous = action.payload.previous || null;

                // COLLECT COUPON STATISTICS

                state.stats = result?.stats || {
                    total_coupons: 0,
                    active_coupons: 0,
                    inactive_coupons: 0
                };

        })

        .addCase(fetchAdminCoupons.rejected, (state, action) => {

            state.loading = false;
            state.error = action.payload;

        })


        // --------------------------------
        // CREATE COUPON
        // --------------------------------

        .addCase(createAdminCoupon.pending, (state) => {

            state.createLoading = true;
            state.error = null;

        })

        .addCase(createAdminCoupon.fulfilled, (state, action) => {

            state.createLoading = false;

            const newCoupon = action.payload.data;

            if (newCoupon) {
                state.coupons.unshift(newCoupon);
                state.count += 1;
            }

        })

        .addCase(createAdminCoupon.rejected, (state, action) => {

            state.createLoading = false;
            state.error = action.payload;

        })


        // --------------------------------
        // FETCH COUPON DETAILS
        // --------------------------------

        .addCase(fetchAdminCouponDetail.pending, (state) => {

            state.detailLoading = true;
            state.error = null;

        })

        .addCase(fetchAdminCouponDetail.fulfilled, (state, action) => {

            state.detailLoading = false;

            const data = action.payload.data;

            state.selectedCoupon = data?.coupon || null;

            state.couponUsages = data?.usages || [];

            state.usageCount = data?.usage_count || 0;

            state.usagePagination = {
                count: action.payload.pagination?.count || 0,
                next: action.payload.pagination?.next || null,
                previous: action.payload.pagination?.previous || null
            };

        })

        .addCase(fetchAdminCouponDetail.rejected, (state, action) => {

            state.detailLoading = false;
            state.error = action.payload;

        })


        // --------------------------------
        // UPDATE COUPON
        // --------------------------------

        .addCase(updateAdminCoupon.pending, (state) => {

            state.updateLoading = true;
            state.error = null;

        })

        .addCase(updateAdminCoupon.fulfilled, (state, action) => {

            state.updateLoading = false;

            const updatedCoupon = action.payload.data;

            if (updatedCoupon) {

                state.selectedCoupon = updatedCoupon;

                const index = state.coupons.findIndex(
                    (coupon) => coupon.id === updatedCoupon.id
                );

                if (index !== -1) {
                    state.coupons[index] = updatedCoupon;
                }

            }

        })

        .addCase(updateAdminCoupon.rejected, (state, action) => {

            state.updateLoading = false;
            state.error = action.payload;

        })


        // --------------------------------
        // ACTIVATE / DEACTIVATE COUPON
        // --------------------------------

        .addCase(updateAdminCouponStatus.pending, (state) => {

            state.statusLoading = true;
            state.error = null;

        })

        .addCase(updateAdminCouponStatus.fulfilled, (state, action) => {

            state.statusLoading = false;

            const updatedCoupon = action.payload.data;

            if (updatedCoupon) {

                if (
                    state.selectedCoupon &&
                    state.selectedCoupon.id === updatedCoupon.id
                ) {
                    state.selectedCoupon = updatedCoupon;
                }

                const index = state.coupons.findIndex(
                    (coupon) => coupon.id === updatedCoupon.id
                );

                if (index !== -1) {
                    state.coupons[index] = updatedCoupon;
                }

            }

        })

        .addCase(updateAdminCouponStatus.rejected, (state, action) => {

            state.statusLoading = false;
            state.error = action.payload;

        });

    }

});


// EXPORT ACTIONS

export const {
    clearCouponError,
    clearSelectedCoupon,
    resetAdminCoupons
} = adminCouponSlice.actions;


// EXPORT REDUCER

export default adminCouponSlice.reducer;
