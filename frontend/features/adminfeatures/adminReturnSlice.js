
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import { apiRequest } from "../../src/utils/apiRequest";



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
// 1. FETCH ADMIN RETURN LIST

export const fetchAdminReturns = createAsyncThunk(
    "adminReturns/fetchAdminReturns",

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

            if (params.return_status) {
                queryParams.append("return_status", params.return_status);
            }

            if (params.sort_by) {
                queryParams.append("sort_by", params.sort_by);
            }

            if (params.clear) {
                queryParams.append("clear", "true");
            }

            const queryString = queryParams.toString();

            const url = queryString
                ? `/admin/returns/?${queryString}`
                : `/admin/returns/`;

            const data = await apiRequest(
                url,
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
                    "Failed to fetch return requests."
                )
            );

        }

    }
);


// 2. FETCH ADMIN RETURN DETAIL

export const fetchAdminReturnDetail = createAsyncThunk(
    "adminReturns/fetchAdminReturnDetail",

    async (returnId, { rejectWithValue, dispatch }) => {

        try {

            const data = await apiRequest(
                `/admin/returns/${returnId}/`,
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
                    "Failed to fetch return details."
                )
            );

        }

    }
);


// 3. UPDATE ADMIN RETURN STATUS

export const updateAdminReturnStatus = createAsyncThunk(
    "adminReturns/updateAdminReturnStatus",

    async (
        { returnId, return_status },
        { rejectWithValue, dispatch }
    ) => {

        try {

            const data = await apiRequest(
                `/admin/returns/${returnId}/status/`,
                {
                    method: "PATCH",

                    headers: {
                        "Content-Type": "application/json",
                    },

                    body: JSON.stringify({
                        return_status,
                    }),
                },
                dispatch,
                true
            );

            return data;

        } catch (error) {

            return rejectWithValue(
                getErrorMessage(
                    error,
                    "Failed to update return status."
                )
            );

        }

    }
);


// 4. INITIAL STATE

const initialState = {

    // Return list
    returns: [],

    // Selected return detail
    selectedReturn: null,

    // Pagination
    count: 0,
    next: null,
    previous: null,

    // Loading states
    listLoading: false,
    detailLoading: false,
    statusUpdateLoading: false,

    // Error
    error: null,

    // Success message
    message: null,


    // Return Statistics
    stats: {
        total_returns: 0,
        requested: 0,
        approved: 0,
        rejected: 0,
        completed: 0,
    },

};


// 5. RETURN SLICE

const returnSlice = createSlice({

    name: "adminReturns",

    initialState,

    reducers: {

        // CLEAR SELECTED RETURN

        clearSelectedReturn: (state) => {

            state.selectedReturn = null;

        },


        // ---------------------------------
        // CLEAR ERROR
        // ---------------------------------

        clearReturnError: (state) => {

            state.error = null;

        },


        // ---------------------------------
        // CLEAR MESSAGE
        // ---------------------------------

        clearReturnMessage: (state) => {

            state.message = null;

        },


        // CLEAR RETURN STATE

        clearReturnState: (state) => {

            state.returns = [];

            state.selectedReturn = null;

            state.count = 0;

            state.next = null;

            state.previous = null;

            state.listLoading = false;

            state.detailLoading = false;

            state.statusUpdateLoading = false;

            state.error = null;

            state.message = null;

        },

    },


    // EXTRA REDUCERS

    extraReducers: (builder) => {

        builder


            // FETCH RETURN LIST

            .addCase(
                fetchAdminReturns.pending,
                (state) => {

                    state.listLoading = true;

                    state.error = null;

                }
            )

            .addCase(
                fetchAdminReturns.fulfilled,
                (state, action) => {

                    state.listLoading = false;

                    state.returns =
                        action.payload.results?.returns || [];


                    state.stats =
                        action.payload.results?.stats || {
                            total_returns: 0,
                            requested: 0,
                            approved: 0,
                            rejected: 0,
                            completed: 0,
                        };

                    state.count =
                        action.payload.count || 0;

                    state.next =
                        action.payload.next || null;

                    state.previous =
                        action.payload.previous || null;

                }
            )

            .addCase(
                fetchAdminReturns.rejected,
                (state, action) => {

                    state.listLoading = false;

                    state.error = action.payload;

                }
            )


            // FETCH RETURN DETAIL

            .addCase(
                fetchAdminReturnDetail.pending,
                (state) => {

                    state.detailLoading = true;

                    state.error = null;

                }
            )

            .addCase(
                fetchAdminReturnDetail.fulfilled,
                (state, action) => {

                    state.detailLoading = false;

                    state.selectedReturn =
                        action.payload.return_request;

                }
            )

            .addCase(
                fetchAdminReturnDetail.rejected,
                (state, action) => {

                    state.detailLoading = false;

                    state.error = action.payload;

                }
            )


            // UPDATE RETURN STATUS

            .addCase(
                updateAdminReturnStatus.pending,
                (state) => {

                    state.statusUpdateLoading = true;

                    state.error = null;

                    state.message = null;

                }
            )

            .addCase(
                updateAdminReturnStatus.fulfilled,
                (state, action) => {

                    state.statusUpdateLoading = false;

                    state.message =
                        action.payload.message;

                    const updatedStatus =
                        action.payload.return_status;

                    // Update selected return detail

                    if (state.selectedReturn) {

                        state.selectedReturn.return_status =
                            updatedStatus;

                    }

                    // Update matching return in list

                    const returnId =
                        state.selectedReturn?.id;

                    const existingReturn =
                        state.returns.find(
                            (item) => item.id === returnId
                        );

                    if (existingReturn) {

                        existingReturn.return_status =
                            updatedStatus;

                    }

                }
            )

            .addCase(
                updateAdminReturnStatus.rejected,
                (state, action) => {

                    state.statusUpdateLoading = false;

                    state.error = action.payload;

                }
            );

    },

});


// 6. EXPORT ACTIONS

export const {
    clearSelectedReturn,
    clearReturnError,
    clearReturnMessage,
    clearReturnState,
} = returnSlice.actions;


// 7. EXPORT REDUCER

export default returnSlice.reducer;
