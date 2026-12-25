import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { URL } from "../../redux/URL";
export const fetchBanners = createAsyncThunk(
  "banner/fetchBanners",
  async (_, thunkAPI) => {
    try {
      const response = await fetch(`${URL}/banners/main/`);

      const data = await response.json();

      if (!response.ok) {
        return thunkAPI.rejectWithValue(data);
      }
      return data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

// Fragrance Notes and Our Story images
export const fetchFragranceSections = createAsyncThunk(
  "banner/fetchFragranceSections",
  async (section, thunkAPI) => {
    try {
      const response = await fetch(
        `${URL}/fragrance-sections/?section=${section}`
      );

      const data = await response.json();

      if (!response.ok) {
        return thunkAPI.rejectWithValue(
        data.message || JSON.stringify(data)
      );
      }

      return data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

const bannerSlice = createSlice({
  name: "banner",

  initialState: {
    banners: [],
    fragranceNotes: [],
    ourStory: null,
    loading: false,
    error: null,

     bannersLoading: false,
      bannerError: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      // MAIN BANNERS
      .addCase(fetchBanners.pending, (state) => {
        state.bannersLoading = true;
        state.bannerError = null;
      })

      .addCase(fetchBanners.fulfilled, (state, action) => {
        state.bannersLoading = false;
        state.banners = action.payload;
      })

      .addCase(fetchBanners.rejected, (state, action) => {
        state.bannersLoading = false;
        state.bannerError = action.payload || "Unable to load banners";
      })

       // Fragrance Sections
      .addCase(fetchFragranceSections.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchFragranceSections.fulfilled, (state, action) => {
        state.loading = false;

        if (action.meta.arg === "fragrance-notes") {
          state.fragranceNotes = action.payload;
        } else if (action.meta.arg === "our-story") {
          state.ourStory = action.payload;
        }
      })

      .addCase(fetchFragranceSections.rejected, (state, action) => {
          state.loading = false;
          state.error =
            typeof action.payload === "string"
              ? action.payload
              : action.payload?.message || "Something went wrong";
        })
  },
});

export default bannerSlice.reducer;







