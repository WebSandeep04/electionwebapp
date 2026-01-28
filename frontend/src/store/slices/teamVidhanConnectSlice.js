import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getApiUrl, getAuthHeaders, API_CONFIG } from '../../config/api';

export const fetchTeamVidhanConnects = createAsyncThunk(
	'teamVidhanConnect/fetchAll',
	async (params = {}, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const { page = 1, per_page = 10, team_id = '' } = params;
			const queryParams = new URLSearchParams({ page, per_page, ...(team_id && { team_id }) });
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_VIDHAN_CONNECT}?${queryParams}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to fetch team-vidhan connects');
			return {
				items: data.team_vidhan_connect || data.data || [],
				pagination: data.pagination || data.meta || { current_page: page, last_page: 1, per_page, total: 0 },
			};
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const fetchTeamVidhanConnectById = createAsyncThunk(
	'teamVidhanConnect/fetchById',
	async (id, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_VIDHAN_CONNECT}/${id}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to fetch team-vidhan connect');
			return data.team_vidhan_connect || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const createTeamVidhanConnect = createAsyncThunk(
	'teamVidhanConnect/create',
	async (payload, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.TEAM_VIDHAN_CONNECT), {
				method: 'POST',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to create team-vidhan connect');
			return data.team_vidhan_connect || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const updateTeamVidhanConnect = createAsyncThunk(
	'teamVidhanConnect/update',
	async ({ id, payload }, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_VIDHAN_CONNECT}/${id}`), {
				method: 'PUT',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to update team-vidhan connect');
			return data.team_vidhan_connect || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const deleteTeamVidhanConnect = createAsyncThunk(
	'teamVidhanConnect/delete',
	async (id, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_VIDHAN_CONNECT}/${id}`), {
				method: 'DELETE',
				headers: getAuthHeaders(auth.token),
			});
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				return rejectWithValue(data.message || 'Failed to delete team-vidhan connect');
			}
			return id;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

const initialState = {
	items: [],
	current: null,
	loading: false,
	error: null,
	success: null,
	pagination: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
};

const teamVidhanConnectSlice = createSlice({
	name: 'teamVidhanConnect',
	initialState,
	reducers: {
		clearTeamVidhanError: (state) => { state.error = null; },
		clearTeamVidhanSuccess: (state) => { state.success = null; },
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchTeamVidhanConnects.pending, (state) => { state.loading = true; state.error = null; })
			.addCase(fetchTeamVidhanConnects.fulfilled, (state, action) => {
				state.loading = false;
				state.items = action.payload.items;
				state.pagination = action.payload.pagination;
			})
			.addCase(fetchTeamVidhanConnects.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

			.addCase(fetchTeamVidhanConnectById.fulfilled, (state, action) => { state.current = action.payload; })

			.addCase(createTeamVidhanConnect.fulfilled, (state, action) => {
				state.items.unshift(action.payload);
				state.success = 'Team-Vidhan connect created successfully';
			})
			.addCase(createTeamVidhanConnect.rejected, (state, action) => { state.error = action.payload; })

			.addCase(updateTeamVidhanConnect.fulfilled, (state, action) => {
				const idx = state.items.findIndex(i => i.id === action.payload.id);
				if (idx !== -1) state.items[idx] = action.payload;
				state.success = 'Team-Vidhan connect updated successfully';
			})
			.addCase(updateTeamVidhanConnect.rejected, (state, action) => { state.error = action.payload; })

			.addCase(deleteTeamVidhanConnect.fulfilled, (state, action) => {
				state.items = state.items.filter(i => i.id !== action.payload);
				state.success = 'Team-Vidhan connect deleted successfully';
			})
			.addCase(deleteTeamVidhanConnect.rejected, (state, action) => { state.error = action.payload; });
	}
});

export const { clearTeamVidhanError, clearTeamVidhanSuccess } = teamVidhanConnectSlice.actions;
export default teamVidhanConnectSlice.reducer;
