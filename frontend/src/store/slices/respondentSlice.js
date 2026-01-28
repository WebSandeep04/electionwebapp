import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getApiUrl, getAuthHeaders } from '../../config/api';

const getToken = (getState) => getState()?.auth?.token || localStorage.getItem('auth_token') || null;

// Async Thunks
export const fetchRespondents = createAsyncThunk(
  'respondents/fetchAll',
  async (params = {}, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const { 
        page = 1, 
        search = '', 
        sort_by = 'created_at', 
        sort_order = 'desc', 
        per_page = 10,
        loksabha_id = '',
        vidhansabha_id = '',
        block_id = '',
        panchayat_id = '',
        village_id = '',
        booth_id = '',
        caste_category_id = '',
        caste_id = '',
        education_id = '',
        gender = '',
        status = '',
        employee_id = '',
        form_id = ''
      } = params;
      
      const qp = new URLSearchParams({ 
        page: String(page), 
        sort_by, 
        sort_order, 
        per_page: String(per_page) 
      });
      
      if (search) qp.append('search', search);
      if (loksabha_id) qp.append('loksabha_id', loksabha_id);
      if (vidhansabha_id) qp.append('vidhansabha_id', vidhansabha_id);
      if (block_id) qp.append('block_id', block_id);
      if (panchayat_id) qp.append('panchayat_id', panchayat_id);
      if (village_id) qp.append('village_id', village_id);
      if (booth_id) qp.append('booth_id', booth_id);
      if (caste_category_id) qp.append('caste_category_id', caste_category_id);
      if (caste_id) qp.append('caste_id', caste_id);
      if (education_id) qp.append('education_id', education_id);
      if (gender) qp.append('gender', gender);
      if (status) qp.append('status', status);
      if (employee_id) qp.append('employee_id', employee_id);
      if (form_id) qp.append('form_id', form_id);
      
      const response = await fetch(getApiUrl(`/api/respondents?${qp.toString()}`), {
        headers: getAuthHeaders(token),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to fetch respondents');
      }
      
      return await response.json();
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch respondents');
    }
  }
);

export const fetchRespondent = createAsyncThunk(
  'respondents/fetchOne',
  async (id, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const response = await fetch(getApiUrl(`/api/respondents/${id}`), {
        headers: getAuthHeaders(token),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to fetch respondent');
      }
      
      return await response.json();
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch respondent');
    }
  }
);

export const createRespondent = createAsyncThunk(
  'respondents/create',
  async (data, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const response = await fetch(getApiUrl('/api/respondents/add'), {
        method: 'POST',
        headers: getAuthHeaders(token),
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create respondent');
      }
      
      return await response.json();
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to create respondent');
    }
  }
);

export const updateRespondent = createAsyncThunk(
  'respondents/update',
  async ({ id, data }, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const response = await fetch(getApiUrl(`/api/respondents/${id}`), {
        method: 'PUT',
        headers: getAuthHeaders(token),
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update respondent');
      }
      
      return await response.json();
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update respondent');
    }
  }
);

export const deleteRespondent = createAsyncThunk(
  'respondents/delete',
  async (id, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const response = await fetch(getApiUrl(`/api/respondents/${id}`), {
        method: 'DELETE',
        headers: getAuthHeaders(token),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete respondent');
      }
      
      return id;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete respondent');
    }
  }
);

export const bulkDeleteRespondents = createAsyncThunk(
  'respondents/bulkDelete',
  async (ids, { rejectWithValue, getState }) => {
    try {
      const token = getToken(getState);
      const response = await fetch(getApiUrl('/api/respondents/bulk-delete'), {
        method: 'POST',
        headers: getAuthHeaders(token),
        body: JSON.stringify({ ids }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to delete respondents');
      }
      
      return ids;
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete respondents');
    }
  }
);

// Slice
const respondentSlice = createSlice({
  name: 'respondents',
  initialState: {
    items: [],
    currentRespondent: null,
    loading: false,
    error: null,
    success: null,
    pagination: {
      current_page: 1,
      last_page: 1,
      per_page: 10,
      total: 0,
      from: 0,
      to: 0,
    },
  },
  reducers: {
    clearRespondentError: (state) => {
      state.error = null;
    },
    clearRespondentSuccess: (state) => {
      state.success = null;
    },
    setRespondentPage: (state, action) => {
      state.pagination.current_page = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchRespondents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRespondents.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.respondents || [];
        state.pagination = action.payload.pagination || state.pagination;
      })
      .addCase(fetchRespondents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Fetch One
      .addCase(fetchRespondent.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRespondent.fulfilled, (state, action) => {
        state.loading = false;
        state.currentRespondent = action.payload.respondent;
      })
      .addCase(fetchRespondent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Create
      .addCase(createRespondent.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = null;
      })
      .addCase(createRespondent.fulfilled, (state, action) => {
        state.loading = false;
        state.success = action.payload.message || 'Respondent created successfully';
        state.items.unshift(action.payload.respondent);
      })
      .addCase(createRespondent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Update
      .addCase(updateRespondent.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = null;
      })
      .addCase(updateRespondent.fulfilled, (state, action) => {
        state.loading = false;
        state.success = action.payload.message || 'Respondent updated successfully';
        const index = state.items.findIndex((item) => item.id === action.payload.respondent.id);
        if (index !== -1) {
          state.items[index] = action.payload.respondent;
        }
      })
      .addCase(updateRespondent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Delete
      .addCase(deleteRespondent.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteRespondent.fulfilled, (state, action) => {
        state.loading = false;
        state.success = 'Respondent deleted successfully';
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteRespondent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Bulk Delete
      .addCase(bulkDeleteRespondents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(bulkDeleteRespondents.fulfilled, (state, action) => {
        state.loading = false;
        state.success = 'Respondents deleted successfully';
        state.items = state.items.filter((item) => !action.payload.includes(item.id));
      })
      .addCase(bulkDeleteRespondents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearRespondentError, clearRespondentSuccess, setRespondentPage } = respondentSlice.actions;
export default respondentSlice.reducer;

