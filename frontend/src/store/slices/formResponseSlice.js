import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getApiUrl, getAuthHeaders } from '../../config/api';

// Async thunks
export const fetchFormResponses = createAsyncThunk(
  'formResponse/fetchFormResponses',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const queryParams = new URLSearchParams();
      
      if (params.per_page) queryParams.append('per_page', params.per_page);
      if (params.page) queryParams.append('page', params.page);
      if (params.search) queryParams.append('search', params.search);
      if (params.form_id) queryParams.append('form_id', params.form_id);
      if (params.user_id) queryParams.append('user_id', params.user_id);

      const url = getApiUrl(`/api/form-responses?${queryParams.toString()}`);
      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(auth.token),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        return rejectWithValue('Invalid JSON response from server');
      }

      if (!response.ok) {
        return rejectWithValue(data.message || 'Failed to fetch form responses');
      }

      const responses = data && Array.isArray(data.data) ? data.data :
                       Array.isArray(data) ? data :
                       data && Array.isArray(data.responses) ? data.responses : [];

      return {
        responses,
        pagination: data.pagination || {},
      };
    } catch (error) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

export const createFormResponse = createAsyncThunk(
  'formResponse/createFormResponse',
  async (responseData, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const response = await fetch(getApiUrl('/api/form-responses'), {
        method: 'POST',
        headers: {
          ...getAuthHeaders(auth.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(responseData),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        return rejectWithValue('Invalid JSON response from server');
      }

      if (!response.ok) {
        return rejectWithValue(data.message || 'Failed to create form response');
      }

      return data.form_response || data.data || data;
    } catch (error) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

export const updateFormResponse = createAsyncThunk(
  'formResponse/updateFormResponse',
  async ({ id, data }, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const response = await fetch(getApiUrl(`/api/form-responses/${id}`), {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(auth.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      let responseData;
      try {
        responseData = await response.json();
      } catch (parseError) {
        return rejectWithValue('Invalid JSON response from server');
      }

      if (!response.ok) {
        return rejectWithValue(responseData.message || 'Failed to update form response');
      }

      return responseData.form_response || responseData.data || responseData;
    } catch (error) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

export const deleteFormResponse = createAsyncThunk(
  'formResponse/deleteFormResponse',
  async (id, { getState, rejectWithValue }) => {
    try {
      const { auth } = getState();
      const response = await fetch(getApiUrl(`/api/form-responses/${id}`), {
        method: 'DELETE',
        headers: getAuthHeaders(auth.token),
      });

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        return rejectWithValue('Invalid JSON response from server');
      }

      if (!response.ok) {
        return rejectWithValue(data.message || 'Failed to delete form response');
      }

      return id;
    } catch (error) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

// Initial state
const initialState = {
  items: [],
  currentResponse: null,
  loading: false,
  error: null,
  success: null,
  pagination: {},
};

// Slice
const formResponseSlice = createSlice({
  name: 'formResponse',
  initialState,
  reducers: {
    clearFormResponseError: (state) => {
      state.error = null;
    },
    clearFormResponseSuccess: (state) => {
      state.success = null;
    },
    setCurrentFormResponse: (state, action) => {
      state.currentResponse = action.payload;
    },
    setFormResponsePage: (state, action) => {
      state.pagination.current_page = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Fetch form responses
    builder
      .addCase(fetchFormResponses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFormResponses.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.responses || [];
        state.pagination = action.payload.pagination || {};
        state.error = null;
      })
      .addCase(fetchFormResponses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Create form response
    builder
      .addCase(createFormResponse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFormResponse.fulfilled, (state, action) => {
        state.loading = false;
        state.items.unshift(action.payload);
        state.success = 'Form response created successfully';
        state.error = null;
      })
      .addCase(createFormResponse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Update form response
    builder
      .addCase(updateFormResponse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateFormResponse.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.items.findIndex(item => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
        state.success = 'Form response updated successfully';
        state.error = null;
      })
      .addCase(updateFormResponse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Delete form response
    builder
      .addCase(deleteFormResponse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteFormResponse.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items.filter(item => item.id !== action.payload);
        state.success = 'Form response deleted successfully';
        state.error = null;
      })
      .addCase(deleteFormResponse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  clearFormResponseError,
  clearFormResponseSuccess,
  setCurrentFormResponse,
  setFormResponsePage,
} = formResponseSlice.actions;

export default formResponseSlice.reducer;
