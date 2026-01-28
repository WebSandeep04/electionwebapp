import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { API_CONFIG, getApiUrl, getAuthHeaders } from '../../config/api';

export const fetchFormAssigns = createAsyncThunk(
	'formAssign/fetchAll',
	async (params = {}, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const qp = new URLSearchParams({
				per_page: params.per_page || 10,
				...(params.loksabha_id && { loksabha_id: params.loksabha_id }),
				...(params.vidhansabha_id && { vidhansabha_id: params.vidhansabha_id }),
				...(params.block_id && { block_id: params.block_id }),
				...(params.panchayat_id && { panchayat_id: params.panchayat_id }),
				...(params.village_choosing && { village_choosing: params.village_choosing }),
				...(params.village_id && { village_id: params.village_id }),
				...(params.booth_id && { booth_id: params.booth_id }),
				...(params.form_id && { form_id: params.form_id }),
			});
			const res = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.FORM_ASSIGNS}?${qp.toString()}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) return rejectWithValue(data.message || 'Failed to fetch form assigns');
			return { items: data.form_assigns || data.data || [], pagination: data.pagination || data.meta };
		} catch (e) { return rejectWithValue(e.message || 'Network error'); }
	}
);

export const createFormAssign = createAsyncThunk(
	'formAssign/create',
	async (payload, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const res = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.FORM_ASSIGNS), {
				method: 'POST',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) return rejectWithValue(data.message || 'Failed to create form assign');
			return data.form_assign || data.data;
		} catch (e) { return rejectWithValue(e.message || 'Network error'); }
	}
);

export const updateFormAssign = createAsyncThunk(
	'formAssign/update',
	async ({ id, payload }, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const res = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.FORM_ASSIGNS}/${id}`), {
				method: 'PUT',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) return rejectWithValue(data.message || 'Failed to update form assign');
			return data.form_assign || data.data;
		} catch (e) { return rejectWithValue(e.message || 'Network error'); }
	}
);

export const deleteFormAssign = createAsyncThunk(
	'formAssign/delete',
	async (id, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const res = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.FORM_ASSIGNS}/${id}`), {
				method: 'DELETE',
				headers: getAuthHeaders(auth.token),
			});
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				return rejectWithValue(data.message || 'Failed to delete form assign');
			}
			return id;
		} catch (e) { return rejectWithValue(e.message || 'Network error'); }
	}
);

export const assignFormToHierarchy = createAsyncThunk(
	'formAssign/assignHierarchy',
	async ({ formId, hierarchyData }, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const res = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.FORMS}/${formId}/assign-hierarchy`), {
				method: 'POST',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(hierarchyData),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) return rejectWithValue(data.message || 'Failed to assign form to hierarchy');
			return data;
		} catch (e) { return rejectWithValue(e.message || 'Network error'); }
	}
);

export const fetchUserBoothForms = createAsyncThunk(
	'formAssign/fetchUserBoothForms',
	async (params = {}, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const qp = new URLSearchParams({
				per_page: params.per_page || 10,
			});
			const res = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.FORM_ASSIGNS}/my-booth?${qp.toString()}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) return rejectWithValue(data.message || 'Failed to fetch user booth forms');
			return { items: data.form_assigns || data.data || [], pagination: data.pagination || data.meta };
		} catch (e) { return rejectWithValue(e.message || 'Network error'); }
	}
);

const slice = createSlice({
	name: 'formAssign',
	initialState: { items: [], current: null, loading: false, error: null, pagination: { current_page: 1, last_page: 1, per_page: 10, total: 0 } },
	reducers: {
		clearFormAssignError: (s) => { s.error = null; },
	},
	extraReducers: (b) => {
		b
			.addCase(fetchFormAssigns.pending, (s) => { s.loading = true; s.error = null; })
			.addCase(fetchFormAssigns.fulfilled, (s, a) => { s.loading = false; s.items = a.payload.items; s.pagination = a.payload.pagination || s.pagination; })
			.addCase(fetchFormAssigns.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
			.addCase(createFormAssign.fulfilled, (s, a) => { s.items.unshift(a.payload); })
			.addCase(updateFormAssign.fulfilled, (s, a) => { const i = s.items.findIndex(x => x.id === a.payload.id); if (i !== -1) s.items[i] = a.payload; })
			.addCase(deleteFormAssign.fulfilled, (s, a) => { s.items = s.items.filter(x => x.id !== a.payload); })
		.addCase(assignFormToHierarchy.pending, (s) => { s.loading = true; s.error = null; })
		.addCase(assignFormToHierarchy.fulfilled, (s, a) => { s.loading = false; })
		.addCase(assignFormToHierarchy.rejected, (s, a) => { s.loading = false; s.error = a.payload; })
		.addCase(fetchUserBoothForms.pending, (s) => { s.loading = true; s.error = null; })
		.addCase(fetchUserBoothForms.fulfilled, (s, a) => { s.loading = false; s.items = a.payload.items; s.pagination = a.payload.pagination || s.pagination; })
		.addCase(fetchUserBoothForms.rejected, (s, a) => { s.loading = false; s.error = a.payload; });
	}
});

export const { clearFormAssignError } = slice.actions;
export default slice.reducer;
