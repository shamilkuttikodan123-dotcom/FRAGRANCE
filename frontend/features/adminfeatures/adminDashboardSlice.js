
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";


// ========================================
// FETCH ADMIN SALES REPORT
// ========================================

export const fetchAdminSalesReport = createAsyncThunk(
    "dashboard/fetchAdminSalesReport",

    async (params = {}, { dispatch, rejectWithValue }) => {

        try {

            const queryParams = new URLSearchParams();

            Object.entries(params).forEach(([key, value]) => {

                if (
                    value !== null &&
                    value !== undefined &&
                    value !== ""
                ) {
                    queryParams.append(key, String(value));
                }

            });

            const queryString = queryParams.toString();

            const endpoint = `/admin/sales-report/${
                queryString ? `?${queryString}` : ""
            }`;

            const response = await apiRequest(
                endpoint,
                {
                    method: "GET",
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(
                error?.detail ||
                error?.message ||
                "Failed to fetch sales report."
            );

        }

    }
);


// ========================================
// FETCH ADMIN DASHBOARD
// ========================================

export const fetchAdminDashboard = createAsyncThunk(
    "dashboard/fetchAdminDashboard",

    async (params = {}, { dispatch, rejectWithValue }) => {

        try {

            const queryParams = new URLSearchParams();

            Object.entries(params).forEach(([key, value]) => {

                if (
                    value !== null &&
                    value !== undefined &&
                    value !== ""
                ) {
                    queryParams.append(key, String(value));
                }

            });

            const queryString = queryParams.toString();

            const endpoint = `/admin/dashboard/${
                queryString ? `?${queryString}` : ""
            }`;

            const response = await apiRequest(
                endpoint,
                {
                    method: "GET",
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(
                error?.detail ||
                error?.message ||
                "Failed to fetch dashboard data."
            );

        }

    }
);


// ========================================
// INITIAL STATE
// ========================================

const initialState = {

    // Sales Report
    salesReport: null,
    salesReportLoading: false,
    salesReportError: null,

    // Admin Dashboard
    dashboardData: null,
    dashboardLoading: false,
    dashboardError: null,

};


// ========================================
// DASHBOARD SLICE
// ========================================

const dashboardSlice = createSlice({

    name: "dashboard",

    initialState,

    reducers: {

        clearSalesReportError: (state) => {

            state.salesReportError = null;

        },

        clearSalesReport: (state) => {

            state.salesReport = null;
            state.salesReportError = null;
            state.salesReportLoading = false;

        },

        clearDashboardError: (state) => {

            state.dashboardError = null;

        },

        clearDashboard: (state) => {

            state.dashboardData = null;
            state.dashboardError = null;
            state.dashboardLoading = false;

        },

    },

    extraReducers: (builder) => {

        builder

            // =================================
            // SALES REPORT
            // =================================

            .addCase(
                fetchAdminSalesReport.pending,
                (state) => {

                    state.salesReportLoading = true;
                    state.salesReportError = null;

                }
            )

            .addCase(
                fetchAdminSalesReport.fulfilled,
                (state, action) => {

                    state.salesReportLoading = false;
                    state.salesReport = action.payload;
                    state.salesReportError = null;

                }
            )

            .addCase(
                fetchAdminSalesReport.rejected,
                (state, action) => {

                    state.salesReportLoading = false;

                    state.salesReportError =
                        action.payload || "Something went wrong.";

                }
            )


            // =================================
            // ADMIN DASHBOARD
            // =================================

            .addCase(
                fetchAdminDashboard.pending,
                (state) => {

                    state.dashboardLoading = true;
                    state.dashboardError = null;

                }
            )

            .addCase(
                fetchAdminDashboard.fulfilled,
                (state, action) => {

                    state.dashboardLoading = false;
                    state.dashboardData = action.payload;
                    state.dashboardError = null;

                }
            )

            .addCase(
                fetchAdminDashboard.rejected,
                (state, action) => {

                    state.dashboardLoading = false;

                    state.dashboardError =
                        action.payload || "Failed to fetch dashboard.";

                }
            );

    },

});


// ========================================
// EXPORT ACTIONS
// ========================================

export const {
    clearSalesReportError,
    clearSalesReport,
    clearDashboardError,
    clearDashboard,
} = dashboardSlice.actions;


export default dashboardSlice.reducer;
