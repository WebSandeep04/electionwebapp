import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getApiUrl, getAuthHeaders, API_CONFIG } from '../../config/api';

export const fetchTeams = createAsyncThunk(
	'teams/fetchAll',
	async (params = {}, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const {
				page = 1,
				per_page = 10,
				search = ''
			} = params;

			const queryParams = new URLSearchParams({ page, per_page, ...(search && { search }) });
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAMS}?${queryParams}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to fetch teams');
			return {
				teams: data.teams || data.data || [],
				pagination: data.pagination || data.meta || { current_page: page, last_page: 1, per_page, total: 0 },
			};
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const fetchTeamById = createAsyncThunk(
	'teams/fetchById',
	async (id, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAMS}/${id}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to fetch team');
			return data.team || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const createTeam = createAsyncThunk(
	'teams/create',
	async (payload, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.TEAMS), {
				method: 'POST',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to create team');
			return data.team || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const updateTeam = createAsyncThunk(
	'teams/update',
	async ({ id, payload }, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAMS}/${id}`), {
				method: 'PUT',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to update team');
			return data.team || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const deleteTeam = createAsyncThunk(
	'teams/delete',
	async (id, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAMS}/${id}`), {
				method: 'DELETE',
				headers: getAuthHeaders(auth.token),
			});
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				return rejectWithValue(data.message || 'Failed to delete team');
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

const teamsSlice = createSlice({
	name: 'teams',
	initialState,
	reducers: {
		clearTeamError: (state) => { state.error = null; },
		clearTeamSuccess: (state) => { state.success = null; },
		setCurrentTeam: (state, action) => { state.current = action.payload; },
		clearCurrentTeam: (state) => { state.current = null; },
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchTeams.pending, (state) => { state.loading = true; state.error = null; })
			.addCase(fetchTeams.fulfilled, (state, action) => {
				state.loading = false;
				state.items = action.payload.teams;
				state.pagination = action.payload.pagination;
			})
			.addCase(fetchTeams.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

			.addCase(fetchTeamById.pending, (state) => { state.loading = true; state.error = null; })
			.addCase(fetchTeamById.fulfilled, (state, action) => { state.loading = false; state.current = action.payload; })
			.addCase(fetchTeamById.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

			.addCase(createTeam.pending, (state) => { state.loading = true; state.error = null; })
			.addCase(createTeam.fulfilled, (state, action) => {
				state.loading = false;
				state.items.unshift(action.payload);
				state.success = 'Team created successfully';
			})
			.addCase(createTeam.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

			.addCase(updateTeam.pending, (state) => { state.loading = true; state.error = null; })
			.addCase(updateTeam.fulfilled, (state, action) => {
				state.loading = false;
				const idx = state.items.findIndex(t => t.id === action.payload.id);
				if (idx !== -1) state.items[idx] = action.payload;
				if (state.current && state.current.id === action.payload.id) state.current = action.payload;
				state.success = 'Team updated successfully';
			})
			.addCase(updateTeam.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

			.addCase(deleteTeam.pending, (state) => { state.loading = true; state.error = null; })
			.addCase(deleteTeam.fulfilled, (state, action) => {
				state.loading = false;
				state.items = state.items.filter(t => t.id !== action.payload);
				if (state.current && state.current.id === action.payload) state.current = null;
				state.success = 'Team deleted successfully';
			})
			.addCase(deleteTeam.rejected, (state, action) => { state.loading = false; state.error = action.payload; });
	}
});

export const { clearTeamError, clearTeamSuccess, setCurrentTeam, clearCurrentTeam } = teamsSlice.actions;
export default teamsSlice.reducer;
