
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiRequest } from "../../src/utils/apiRequest";
// Fetch active categories for customers
export const fetchUserCategories = createAsyncThunk(
  "userCategory/fetchUserCategories",
  async (_, {rejectWithValue,dispatch }) => {
    try {
        const response = await apiRequest(
        "/user/categories/",
        {
            method: "GET",
        },
        dispatch
        );

        return response;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail ||
        error.response?.data?.error ||
        "Failed to fetch categories"
      );
    }
  }
);

const userCategorySlice = createSlice({
  name: "userCategory",

  initialState: {
    categories: [],
    loading: false,
    error: null,
  },

  reducers: {
    clearUserCategoryError: (state) => {
      state.error = null;
    },
  },

  extraReducers: (builder) => {
    builder
      .addCase(fetchUserCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchUserCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.categories = action.payload;
      })

      .addCase(fetchUserCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearUserCategoryError } = userCategorySlice.actions;

export default userCategorySlice.reducer;
