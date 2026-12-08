
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";

// FETCH USER AVAILABLE COUPONS
export const fetchUserCoupons = createAsyncThunk(
    "userCoupons/fetchUserCoupons",

    async (_, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(
                "/user/coupon/",
                {
                    method: "GET",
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


// ERROR MESSAGE HELPER
const getErrorMessage = (error) => {

    if (!error) {
        return "Something went wrong. Please try again.";
    }

    if (typeof error === "string") {
        return error;
    }

    if (typeof error === "object") {

        if (error.detail) {
            return error.detail;
        }

        if (error.message) {
            return error.message;
        }

        return Object.values(error)
            .flat(Infinity)
            .filter(Boolean)
            .join(" ");
    }

    return "Something went wrong. Please try again.";
};


// INITIAL STATE
const initialState = {

    coupons: [],

    loading: false,

    error: null,

};


// COUPON SLICE
const couponSlice = createSlice({

    name: "userCoupons",

    initialState,

    reducers: {

        clearCouponError: (state) => {
            state.error = null;
        },

        clearUserCoupons: (state) => {
            state.coupons = [];
            state.error = null;
            state.loading = false;
        },

    },

    extraReducers: (builder) => {

        builder

            // FETCH PENDING
            .addCase(fetchUserCoupons.pending, (state) => {

                state.loading = true;
                state.error = null;

            })

            // FETCH SUCCESS
            .addCase(fetchUserCoupons.fulfilled, (state, action) => {

                state.loading = false;
                state.coupons = action.payload;

            })

            // FETCH FAILED
            .addCase(fetchUserCoupons.rejected, (state, action) => {

                state.loading = false;
                state.error = action.payload ||
                    "Failed to fetch coupons.";

            });

    },

});


export const {
    clearCouponError,
    clearUserCoupons,
} = couponSlice.actions;


export default couponSlice.reducer;
