import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { API_CONFIG, getApiUrl, getAuthHeaders } from '../../config/api';

// Helper function to get token from localStorage or Redux state
const getToken = (getState) => {
  const reduxToken = getState().auth.token;
  if (reduxToken) return reduxToken;
  const localToken = localStorage.getItem('auth_token');
  if (localToken) return localToken;
  return null;
};

// Async thunks
export const fetchBlocks = createAsyncThunk(
  'block/fetchBlocks',
  async (params = {}, { getState, rejectWithValue }) => {
    try {
      const { token } = getState().auth;
      const { page = 1, search = '' } = params;
      
      let url = `${getApiUrl(API_CONFIG.ENDPOINTS.BLOCK)}?page=${page}`;
      if (search) {
        url += `&search=${encodeURIComponent(search)}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(token)
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createBlock = createAsyncThunk(
  'block/createBlock',
  async (blockData, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const url = getApiUrl(API_CONFIG.ENDPOINTS.BLOCK);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: getAuthHeaders(token),
        body: JSON.stringify(blockData),
      });

      if (!response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('text/html')) {
          const errorText = await response.text();
          throw new Error(`Server Error (${response.status}): Laravel returned HTML error page.`);
        } else {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
      }

      const data = await response.json();
      return data.block || data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateBlock = createAsyncThunk(
  'block/updateBlock',
  async ({ id, blockData }, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const url = `${getApiUrl(API_CONFIG.ENDPOINTS.BLOCK)}/${id}`;
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: getAuthHeaders(token),
        body: JSON.stringify(blockData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.block || data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteBlock = createAsyncThunk(
  'block/deleteBlock',
  async (id, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const url = `${getApiUrl(API_CONFIG.ENDPOINTS.BLOCK)}/${id}`;
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchBlocksByVidhanSabha = createAsyncThunk(
  'block/fetchBlocksByVidhanSabha',
  async (vidhansabhaId, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const url = `${getApiUrl(API_CONFIG.ENDPOINTS.BLOCK)}/vidhan-sabha/${vidhansabhaId}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.blocks || data.data || [];
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Initial state
const initialState = {
  blocks: [],
  currentBlock: null,
  loading: false,
  error: null,
  pagination: {
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 0,
    from: 1,
    to: 0
  }
};

// Slice
const blockSlice = createSlice({
  name: 'block',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = null;
    },
    setCurrentPage: (state, action) => {
      state.pagination.current_page = action.payload;
    },
    resetBlockState: (state) => {
      state.blocks = [];
      state.currentBlock = null;
      state.loading = false;
      state.error = null;
      state.pagination = {
        current_page: 1,
        last_page: 1,
        per_page: 10,
        total: 0,
        from: 1,
        to: 0
      };
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Blocks
      .addCase(fetchBlocks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBlocks.fulfilled, (state, action) => {
        state.loading = false;
        state.blocks = Array.isArray(action.payload.blocks) ? action.payload.blocks : [];
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchBlocks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Create Block
      .addCase(createBlock.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createBlock.fulfilled, (state, action) => {
        state.loading = false;
        state.blocks.unshift(action.payload);
      })
      .addCase(createBlock.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Update Block
      .addCase(updateBlock.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateBlock.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.blocks.findIndex(item => item.id === action.payload.id);
        if (index !== -1) {
          state.blocks[index] = action.payload;
        }
      })
      .addCase(updateBlock.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Delete Block
      .addCase(deleteBlock.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteBlock.fulfilled, (state, action) => {
        state.loading = false;
        state.blocks = state.blocks.filter(item => item.id !== action.payload);
      })
      .addCase(deleteBlock.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Fetch Blocks by Vidhan Sabha
      .addCase(fetchBlocksByVidhanSabha.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBlocksByVidhanSabha.fulfilled, (state, action) => {
        state.loading = false;
        // This doesn't update the main blocks state, just returns the filtered blocks
      })
      .addCase(fetchBlocksByVidhanSabha.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { 
  clearError, 
  clearSuccess, 
  setCurrentPage, 
  resetBlockState 
} = blockSlice.actions;

export default blockSlice.reducer;
