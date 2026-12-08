
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../../src/utils/apiRequest';

// ========================================
// COMMON ERROR HANDLER
// ========================================

const getErrorMessage = (error) => {
    if (typeof error === 'string') {
        return error;
    }

    if (error?.message) {
        return error.message;
    }

    if (error?.detail) {
        return error.detail;
    }

    if (error?.wallet) {
        if (typeof error.wallet === 'string') {
            return error.wallet;
        }

        return error.wallet.message || 'Wallet request failed.';
    }

    return 'Something went wrong. Please try again.';
};


// ========================================
// INITIAL STATE
// ========================================

const initialState = {

    wallet: {
        balance: '0.00',
        is_active: true,
        currency: 'INR',
    },

    transactions: [],

    pagination: {
        count: 0,
        next: null,
        previous: null,
        current_page: 1,
        total_pages: 0,
    },

    loading: false,
    historyLoading: false,

    error: null,
    historyError: null,

};


// ========================================
// 1. FETCH WALLET DETAILS
// GET /user/wallet/
// ========================================

export const fetchWallet = createAsyncThunk(
    'wallet/fetchWallet',

    async (_, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(
                '/user/wallet/',
                {
                    method: 'GET',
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


// ========================================
// 2. FETCH WALLET TRANSACTION HISTORY
// GET /user/wallet/transactions/
// ========================================

export const fetchWalletTransactions = createAsyncThunk(
    'wallet/fetchWalletTransactions',

    async (
        { page = 1, page_size = 10 } = {},
        { dispatch, rejectWithValue }
    ) => {

        try {

            const response = await apiRequest(
                `/user/wallet/transactions/?page=${page}&page_size=${page_size}`,
                {
                    method: 'GET',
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


// ========================================
// WALLET SLICE
// ========================================

const walletSlice = createSlice({

    name: 'wallet',

    initialState,

    reducers: {

        clearWalletError: (state) => {
            state.error = null;
        },

        clearWalletHistoryError: (state) => {
            state.historyError = null;
        },

        resetWallet: () => initialState,

    },

    extraReducers: (builder) => {

        // ========================================
        // FETCH WALLET
        // ========================================

        builder

            .addCase(fetchWallet.pending, (state) => {

                state.loading = true;
                state.error = null;

            })

            .addCase(fetchWallet.fulfilled, (state, action) => {

                state.loading = false;

                state.wallet = action.payload;

            })

            .addCase(fetchWallet.rejected, (state, action) => {

                state.loading = false;

                state.error = action.payload;

            })


        // ========================================
        // FETCH TRANSACTION HISTORY
        // ========================================

            .addCase(fetchWalletTransactions.pending, (state) => {

                state.historyLoading = true;
                state.historyError = null;

            })

            .addCase(fetchWalletTransactions.fulfilled, (state, action) => {

                state.historyLoading = false;

                state.transactions = action.payload.data || [];

                state.pagination = action.payload.pagination || {
                    count: 0,
                    next: null,
                    previous: null,
                    current_page: 1,
                    total_pages: 0,
                };

            })

            .addCase(fetchWalletTransactions.rejected, (state, action) => {

                state.historyLoading = false;

                state.historyError = action.payload;

            });

    },

});


// ========================================
// EXPORT ACTIONS
// ========================================

export const {
    clearWalletError,
    clearWalletHistoryError,
    resetWallet,
} = walletSlice.actions;


// ========================================
// EXPORT REDUCER
// ========================================

export default walletSlice.reducer;
