
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../../src/utils/apiRequest';

// Fetch Categories (Search + Pagination)
export const fetchCategories = createAsyncThunk(
    'category/fetchCategories',

async ({ search = '', page = 1, page_size = 5,status = 'All', } = {}, { dispatch, rejectWithValue }) => {

        try {

            const params = new URLSearchParams();

            if (search) {
                params.append('search', search);
            }
        // Active / Inactive Filter
            if (status !== 'All') {
                params.append('status', status);
            }

            params.append('page', page);
            params.append('page_size', page_size);

            const response = await apiRequest(
                `/admin/category/?${params.toString()}`,
                {},
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(error);
        }
    }
);


// Fetch Specific Category
export const fetchCategoryById = createAsyncThunk(
    'category/fetchCategoryById',

    async (id, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(
                `/admin/category/${id}/`,
                {},
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(error);

        }

    }
);



// Add Category
export const addCategory = createAsyncThunk(
    'category/addCategory',

    async (formData, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(
                '/admin/category/',
                {
                    method: 'POST',
                    body: formData
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(error);
        }
    }
);


// Edit Category
export const editCategory = createAsyncThunk(
    'category/editCategory',

    async ({ id, formData }, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(
                `/admin/category/${id}/`,
                {
                    method: 'PUT',
                    body: formData
                },
                dispatch,
                true
            );

            return response;

        } catch (error) {

            return rejectWithValue(error);
        }
    }
);

// Toggle Category Status (Active / Inactive)
export const toggleCategoryStatus = createAsyncThunk(
    'category/toggleCategoryStatus',

    async (id, { dispatch, rejectWithValue }) => {

        try {

            const response = await apiRequest(
                `/admin/category/${id}/`,
                {
                    method: 'PATCH'
                },
                dispatch,
                true
            );

            return { id, ...response };

        } catch (error) {

            return rejectWithValue(error);
        }
    }
);

// Initial State
const initialState = {

    categories: [],
    selectedCategory: null,

    count: 0,
    next: null,
    previous: null,

    stats:null,

    stats_product:null,

    loading: false,
    error: null,

    success: false,
    message: null,
};


// Category Slice
const categorySlice = createSlice({

    name: 'category',

    initialState,

    reducers: {

        clearCategoryError: (state) => {
            state.error = null;
        },

        clearCategoryMessage: (state) => {
            state.message = null;
            state.success = false;
        }

    },

    extraReducers: (builder) => {

        builder

        // FETCH CATEGORIES

        .addCase(fetchCategories.pending, (state) => {

            state.loading = true;
            state.error = null;

        })

        .addCase(fetchCategories.fulfilled, (state, action) => {

            state.loading = false;

            state.categories = action.payload.results;
            state.count = action.payload.count;
            state.next = action.payload.next;
            state.previous = action.payload.previous;
            state.stats=action.payload.stats

           


        })

        .addCase(fetchCategories.rejected, (state, action) => {

            state.loading = false;
            state.error = action.payload || action.error.message;

        })
        // FETCH SPECIFIC CATEGORY

            .addCase(fetchCategoryById.pending, (state) => {

                state.loading = true;
                state.error = null;
                state.selectedCategory = null;

            })

            .addCase(fetchCategoryById.fulfilled, (state, action) => {

                state.loading = false;
                state.stats_product=action.payload.stats
                state.selectedCategory = action.payload.data;

            })

            .addCase(fetchCategoryById.rejected, (state, action) => {

                state.loading = false;
                state.error = action.payload || action.error.message;

                state.selectedCategory = null;

            })


        // ADD CATEGORY

        .addCase(addCategory.pending, (state) => {

            state.loading = true;
            state.error = null;
            state.success = false;

        })

        .addCase(addCategory.fulfilled, (state, action) => {

            state.loading = false;
            state.success = true;
            state.message = action.payload.message;

            state.categories.unshift(action.payload.data);
            state.count += 1;

        })

        .addCase(addCategory.rejected, (state, action) => {

            state.loading = false;
            state.error = action.payload || action.error.message;

        })


        // EDIT CATEGORY

        .addCase(editCategory.pending, (state) => {

            state.loading = true;
            state.error = null;
            state.success = false;

        })

        .addCase(editCategory.fulfilled, (state, action) => {

                state.loading = false;
                state.success = true;
                state.message = action.payload.message;

                const updatedCategory = action.payload.data;

                // Update category list
                state.categories = state.categories.map((category) =>
                    category.id === updatedCategory.id
                        ? updatedCategory
                        : category
                );

                // Update selected category
                state.selectedCategory = updatedCategory;

            })

        .addCase(editCategory.rejected, (state, action) => {

            state.loading = false;
            state.error = action.payload || action.error.message;

        })


     // TOGGLE CATEGORY STATUS

        .addCase(toggleCategoryStatus.pending, (state) => {

            state.loading = true;
            state.error = null;
            state.success = false;

        })

        .addCase(toggleCategoryStatus.fulfilled, (state, action) => {

            state.loading = false;
            state.success = true;
            state.message = action.payload.message;

            const { id, status } = action.payload;

            // Update category list
            state.categories = state.categories.map((category) =>
                category.id === id
                    ? { ...category, status: status }
                    : category
            );

            // Update selected category
            if (state.selectedCategory?.id === id) {
                state.selectedCategory = {
                    ...state.selectedCategory,
                    status: status
                };
            }

        })

        .addCase(toggleCategoryStatus.rejected, (state, action) => {

            state.loading = false;
            state.error = action.payload || action.error.message;

        });
    }

});


export const {
    clearCategoryError,
    clearCategoryMessage
} = categorySlice.actions;


export default categorySlice.reducer;
