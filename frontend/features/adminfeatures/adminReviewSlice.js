
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";

// FETCH ADMIN PRODUCT REVIEWS

export const fetchAdminReviews = createAsyncThunk(

    "adminReview/fetchAdminReviews",

    async (
        {
            search = "",
            status = "all",
            rating = "all",
            date = "all",
            startDate = "",
            endDate = "",
            sortBy = "newest",
            page = 1,
            pageSize = 5
        } = {},
        { dispatch, rejectWithValue }
    ) => {

        try {

            // QUERY PARAMETERS

            const params = new URLSearchParams();

            if (search.trim()) {
                params.append("search", search.trim());
            }

            if (status !== "all") {
                params.append("status", status);
            }

            if (rating !== "all") {
                params.append("rating", rating);
            }

            if (date !== "all") {
                params.append("date", date);
            }

            if (date === "custom") {

                if (startDate) {
                    params.append("start_date", startDate);
                }

                if (endDate) {
                    params.append("end_date", endDate);
                }

            }

            if (sortBy) {
                params.append("sort_by", sortBy);
            }

            params.append("page", page);
            params.append("page_size", pageSize);


            // API URL

            const queryString = params.toString();

            const url = `/admin/reviews/?${queryString}`;


            // API REQUEST

            const response = await apiRequest(
                url,
                {
                    method: "GET"
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(
                error.response?.data?.detail ||
                error.response?.data?.error ||
                error.message ||
                "Failed to fetch admin reviews."
            );

        }

    }

);


// UPDATE ADMIN REVIEW STATUS (APPROVE / REJECT)

export const updateAdminReviewStatus = createAsyncThunk(

    "adminReview/updateAdminReviewStatus",

    async ({ reviewId, status }, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(

                `/admin/reviews/${reviewId}/status/`,

                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ status }),
                },

                dispatch,
                true

            );

            return response;

        } catch (error) {

            return rejectWithValue(
                error.response?.data?.detail ||
                error.response?.data?.error ||
                error.message ||
                "Failed to update review status."
            );

        }

    }

);

// INITIAL STATE

const initialState = {

    reviews: [],

    count: 0,
    next: null,
    previous: null,

        stats: {
        total_reviews: 0,
        approved_reviews: 0,
        rejected_reviews: 0
    },



    loading: false,
    updatingStatus: false,

    error: null,

};


// ADMIN REVIEW SLICE

const adminReviewSlice = createSlice({

    name: "adminReview",

    initialState,

    reducers: {

        clearAdminReviews: (state) => {

            state.reviews = [];

            state.count = 0;
            state.next = null;
            state.previous = null;

            state.error = null;
                state.stats = {
        total_reviews: 0,
        approved_reviews: 0,
        rejected_reviews: 0
    };

        },

        clearAdminReviewError: (state) => {

            state.error = null;

        }

    },


    extraReducers: (builder) => {

        builder

            // FETCH REVIEWS - PENDING

            .addCase(fetchAdminReviews.pending, (state) => {

                state.loading = true;
                state.error = null;

            })


            // FETCH REVIEWS - SUCCESS

            .addCase(fetchAdminReviews.fulfilled, (state, action) => {

                state.loading = false;

                state.reviews = action.payload.results || [];

                state.count = action.payload.count || 0;

                state.next = action.payload.next || null;

                state.previous = action.payload.previous || null;

                // REVIEW STATISTICS
                state.stats = action.payload.stats || {
                    total_reviews: 0,
                    approved_reviews: 0,
                    rejected_reviews: 0
                };

            })


            // FETCH REVIEWS - ERROR

            .addCase(fetchAdminReviews.rejected, (state, action) => {

                state.loading = false;

                state.error =
                    action.payload || "Failed to fetch admin reviews.";

            })

            // UPDATE REVIEW STATUS - PENDING

            .addCase(updateAdminReviewStatus.pending, (state) => {

                state.updatingStatus = true;
                state.error = null;

            })


            // UPDATE REVIEW STATUS - SUCCESS

            .addCase(updateAdminReviewStatus.fulfilled, (state, action) => {

                state.updatingStatus = false;

                const updatedReviewId = action.payload.review_id;

                const review = state.reviews.find(
                    (item) => item.id === updatedReviewId
                );

                if (review) {
                    review.status = action.payload.status;
                }

            })


            // UPDATE REVIEW STATUS - ERROR

            .addCase(updateAdminReviewStatus.rejected, (state, action) => {

                state.updatingStatus = false;

                state.error =
                    action.payload || "Failed to update review status.";

            });

    }

});


// EXPORT ACTIONS

export const {
    clearAdminReviews,
    clearAdminReviewError
} = adminReviewSlice.actions;


// EXPORT REDUCER

export default adminReviewSlice.reducer;
