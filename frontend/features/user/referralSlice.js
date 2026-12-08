
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";

// ==========================================
// FETCH USER REFERRALS
// ==========================================

export const fetchUserReferrals = createAsyncThunk(
    "userReferral/fetchUserReferrals",

    async (
        { page = 1, search = "" } = {},
        thunkAPI
    ) => {
        try {
            const params = new URLSearchParams();

            params.append("page", page);

            if (search.trim()) {
                params.append("search", search.trim());
            }

            const response = await apiRequest(
                `/user/referral/?${params.toString()}`,
                {},
                thunkAPI.dispatch
            );

            return response;

        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.detail ||
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch referral details."
            );
        }
    }
);


// ==========================================
// INITIAL STATE
// ==========================================

const initialState = {

    // Referral history
    referrals: [],

    // Dashboard details
    isEnabled: false,
    referralCode: "",
    referrerReward: "0.00",

    totalReferrals: 0,
    remainingReferrals: 0,
    totalRewardsEarned: "0.00",
    maxReferralsPerUser: 0,

    // Pagination
    totalCount: 0,
    nextPage: null,
    previousPage: null,
    currentPage: 1,
    pageSize: 5,

    // Search
    searchQuery: "",

    // API states
    loading: false,
    error: null,
};


// ==========================================
// REFERRAL SLICE
// ==========================================

const userReferralSlice = createSlice({

    name: "userReferral",

    initialState,

    reducers: {

        setReferralSearchQuery: (state, action) => {
            state.searchQuery = action.payload;
        },

        clearReferralError: (state) => {
            state.error = null;
        },

        resetUserReferral: () => initialState,

    },

    extraReducers: (builder) => {

        builder

            // ----------------------------------
            // FETCH PENDING
            // ----------------------------------

            .addCase(fetchUserReferrals.pending, (state) => {
                state.loading = true;
                state.error = null;
            })


            // ----------------------------------
            // FETCH SUCCESS
            // ----------------------------------

            .addCase(fetchUserReferrals.fulfilled, (state, action) => {

                state.loading = false;

                const data = action.payload;

                // Referral history
                state.referrals = data.results || [];

                // Dashboard details
                state.isEnabled = data.is_enabled ?? false;

                state.referralCode = data.referral_code || "";

                state.referrerReward = data.referrer_reward || "0.00";

                state.totalReferrals = data.total_referrals ?? 0;

                state.remainingReferrals = data.remaining_referrals ?? 0;

                state.totalRewardsEarned =
                    data.total_rewards_earned || "0.00";

                state.maxReferralsPerUser =
                    data.max_referrals_per_user ?? 0;

                // Pagination
                state.totalCount = data.count ?? 0;

                state.nextPage = data.next;

                state.previousPage = data.previous;

                state.currentPage = action.meta.arg?.page || 1;

            })


            // ----------------------------------
            // FETCH FAILURE
            // ----------------------------------

            .addCase(fetchUserReferrals.rejected, (state, action) => {

                state.loading = false;

                state.error =
                    action.payload ||
                    "Something went wrong while fetching referrals.";

            });

    },

});


// ==========================================
// EXPORTS
// ==========================================

export const {
    setReferralSearchQuery,
    clearReferralError,
    resetUserReferral,
} = userReferralSlice.actions;

export default userReferralSlice.reducer;
