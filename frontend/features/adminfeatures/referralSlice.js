
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";


// FETCH REFERRAL LIST WITH SEARCH AND PAGINATION

export const fetchAdminReferrals = createAsyncThunk(
    "adminReferrals/fetchReferrals",
    async ({ page = 1, search = "" } = {}, thunkAPI) => {

        try {

            const params = new URLSearchParams();

            params.append("page", page);

            if (search.trim()) {
                params.append("search", search.trim());
            }

            return await apiRequest(
                `/admin/referral/?${params.toString()}`,
                {
                    method: "GET",
                },
                thunkAPI.dispatch,
                true
            );

        } catch (error) {

            return thunkAPI.rejectWithValue(error);

        }
    }
);


// FETCH REFERRAL DETAIL

export const fetchAdminReferralDetail = createAsyncThunk(
    "adminReferrals/fetchReferralDetail",
    async (id, thunkAPI) => {

        try {

            return await apiRequest(
                `/admin/referral/${id}/`,
                {
                    method: "GET",
                },
                thunkAPI.dispatch,
                true
            );

        } catch (error) {

            return thunkAPI.rejectWithValue(error);

        }
    }
);


// FETCH REFERRAL SETTINGS

export const fetchAdminReferralSettings = createAsyncThunk(
    "adminReferrals/fetchReferralSettings",
    async (_, thunkAPI) => {

        try {

            return await apiRequest(
                "/admin/referral/settings/",
                {
                    method: "GET",
                },
                thunkAPI.dispatch,
                true
            );

        } catch (error) {

            return thunkAPI.rejectWithValue(error);

        }
    }
);


// UPDATE REFERRAL SETTINGS

export const updateAdminReferralSettings = createAsyncThunk(
    "adminReferrals/updateReferralSettings",
    async (settingsData, thunkAPI) => {

        try {

            return await apiRequest(
                "/admin/referral/settings/",
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(settingsData),
                },
                thunkAPI.dispatch,
                true
            );

        } catch (error) {

            return thunkAPI.rejectWithValue(error);

        }
    }
);


// INITIAL STATE

const initialState = {

    // REFERRAL LIST
    referrals: [],

    // REFERRAL STATISTICS
    referralStats: {
        total_referrals: 0,
        total_rewards_paid: 0,
        total_referrers: 0,
    },

    // PAGINATION
    totalCount: 0,
    nextPage: null,
    previousPage: null,
    currentPage: 1,
    pageSize: 5,

    // SEARCH
    searchQuery: "",

    // DETAIL AND SETTINGS
    referralDetail: null,
    referralSettings: null,

    // LOADING STATES
    listLoading: false,
    detailLoading: false,
    settingsLoading: false,
    updateLoading: false,

    // ERROR STATES
    listError: null,
    detailError: null,
    settingsError: null,
    updateError: null,

    updateSuccess: false,

};


// REFERRAL SLICE

const referralSlice = createSlice({

    name: "adminReferrals",

    initialState,

    reducers: {

        // CLEAR ERRORS

        clearReferralErrors: (state) => {

            state.listError = null;
            state.detailError = null;
            state.settingsError = null;
            state.updateError = null;

        },


        // CLEAR REFERRAL DETAIL

        clearReferralDetail: (state) => {

            state.referralDetail = null;
            state.detailError = null;

        },


        // CLEAR UPDATE SUCCESS

        clearReferralUpdateSuccess: (state) => {

            state.updateSuccess = false;

        },


        // SET SEARCH QUERY

        setReferralSearchQuery: (state, action) => {

            state.searchQuery = action.payload;
            state.currentPage = 1;

        },


        // SET CURRENT PAGE

        setReferralCurrentPage: (state, action) => {

            state.currentPage = action.payload;

        },

    },


    extraReducers: (builder) => {


        // FETCH REFERRAL LIST

        builder

            .addCase(fetchAdminReferrals.pending, (state) => {

                state.listLoading = true;
                state.listError = null;

            })

            .addCase(fetchAdminReferrals.fulfilled, (state, action) => {

                state.listLoading = false;

                state.referrals = action.payload.results || [];

                state.referralStats = action.payload.stats || {
                    total_referrals: 0,
                    total_rewards_paid: 0,
                    total_referrers: 0,
                };

                state.totalCount = action.payload.count || 0;

                state.nextPage = action.payload.next || null;

                state.previousPage = action.payload.previous || null;

                state.currentPage = action.meta.arg?.page || 1;

            })

            .addCase(fetchAdminReferrals.rejected, (state, action) => {

                state.listLoading = false;
                state.listError = action.payload;

            });


        // FETCH REFERRAL DETAIL

        builder

            .addCase(fetchAdminReferralDetail.pending, (state) => {

                state.detailLoading = true;
                state.detailError = null;
                state.referralDetail = null;

            })

            .addCase(fetchAdminReferralDetail.fulfilled, (state, action) => {

                state.detailLoading = false;
                state.referralDetail = action.payload;

            })

            .addCase(fetchAdminReferralDetail.rejected, (state, action) => {

                state.detailLoading = false;
                state.detailError = action.payload;

            });


        // FETCH REFERRAL SETTINGS

        builder

            .addCase(fetchAdminReferralSettings.pending, (state) => {

                state.settingsLoading = true;
                state.settingsError = null;

            })

            .addCase(fetchAdminReferralSettings.fulfilled, (state, action) => {

                state.settingsLoading = false;
                state.referralSettings = action.payload;

            })

            .addCase(fetchAdminReferralSettings.rejected, (state, action) => {

                state.settingsLoading = false;
                state.settingsError = action.payload;

            });


        // UPDATE REFERRAL SETTINGS

        builder

            .addCase(updateAdminReferralSettings.pending, (state) => {

                state.updateLoading = true;
                state.updateError = null;
                state.updateSuccess = false;

            })

            .addCase(updateAdminReferralSettings.fulfilled, (state, action) => {

                state.updateLoading = false;
                state.updateSuccess = true;

                state.referralSettings = action.payload.data;

            })

            .addCase(updateAdminReferralSettings.rejected, (state, action) => {

                state.updateLoading = false;
                state.updateError = action.payload;
                state.updateSuccess = false;

            });

    },

});


// EXPORT ACTIONS

export const {
    clearReferralErrors,
    clearReferralDetail,
    clearReferralUpdateSuccess,
    setReferralSearchQuery,
    setReferralCurrentPage,
} = referralSlice.actions;


// EXPORT REDUCER

export default referralSlice.reducer;
