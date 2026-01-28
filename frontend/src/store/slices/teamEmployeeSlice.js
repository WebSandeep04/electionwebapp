import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getApiUrl, getAuthHeaders, API_CONFIG } from '../../config/api';

export const fetchTeamEmployees = createAsyncThunk(
	'teamEmployees/fetchAll',
	async (params = {}, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const { page = 1, per_page = 10, team_id = '' } = params;
			const queryParams = new URLSearchParams({ page, per_page, ...(team_id && { team_id }) });
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_EMPLOYEES}?${queryParams}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to fetch team employees');
			return {
				items: data.team_employees || data.data || [],
				pagination: data.pagination || data.meta || { current_page: page, last_page: 1, per_page, total: 0 },
			};
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const fetchTeamEmployeeById = createAsyncThunk(
	'teamEmployees/fetchById',
	async (id, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_EMPLOYEES}/${id}`), {
				method: 'GET',
				headers: getAuthHeaders(auth.token),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to fetch team employee');
			return data.team_employee || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const createTeamEmployee = createAsyncThunk(
	'teamEmployees/create',
	async (payload, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.TEAM_EMPLOYEES), {
				method: 'POST',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to add team employee');
			return data.team_employee || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const updateTeamEmployee = createAsyncThunk(
	'teamEmployees/update',
	async ({ id, payload }, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_EMPLOYEES}/${id}`), {
				method: 'PUT',
				headers: getAuthHeaders(auth.token),
				body: JSON.stringify(payload),
			});
			const data = await response.json().catch(() => ({}));
			if (!response.ok) return rejectWithValue(data.message || 'Failed to update team employee');
			return data.team_employee || data.data;
		} catch (error) {
			return rejectWithValue(error.message || 'Network error');
		}
	}
);

export const deleteTeamEmployee = createAsyncThunk(
	'teamEmployees/delete',
	async (id, { getState, rejectWithValue }) => {
		try {
			const { auth } = getState();
			const response = await fetch(getApiUrl(`${API_CONFIG.ENDPOINTS.TEAM_EMPLOYEES}/${id}`), {
				method: 'DELETE',
				headers: getAuthHeaders(auth.token),
			});
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				return rejectWithValue(data.message || 'Failed to remove team employee');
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

const teamEmployeeSlice = createSlice({
	name: 'teamEmployees',
	initialState,
	reducers: {
		clearTeamEmployeeError: (state) => { state.error = null; },
		clearTeamEmployeeSuccess: (state) => { state.success = null; },
	},
	extraReducers: (builder) => {
		builder
			.addCase(fetchTeamEmployees.pending, (state) => { state.loading = true; state.error = null; })
			.addCase(fetchTeamEmployees.fulfilled, (state, action) => {
				state.loading = false;
				state.items = action.payload.items;
				state.pagination = action.payload.pagination;
			})
			.addCase(fetchTeamEmployees.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

			.addCase(fetchTeamEmployeeById.fulfilled, (state, action) => { state.current = action.payload; })

			.addCase(createTeamEmployee.fulfilled, (state, action) => {
				state.items.unshift(action.payload);
				state.success = 'Team employee added successfully';
			})
			.addCase(createTeamEmployee.rejected, (state, action) => { state.error = action.payload; })

			.addCase(updateTeamEmployee.fulfilled, (state, action) => {
				const idx = state.items.findIndex(i => i.id === action.payload.id);
				if (idx !== -1) state.items[idx] = action.payload;
				state.success = 'Team employee updated successfully';
			})
			.addCase(updateTeamEmployee.rejected, (state, action) => { state.error = action.payload; })

			.addCase(deleteTeamEmployee.fulfilled, (state, action) => {
				state.items = state.items.filter(i => i.id !== action.payload);
				state.success = 'Team employee removed successfully';
			})
			.addCase(deleteTeamEmployee.rejected, (state, action) => { state.error = action.payload; });
	}
});

export const { clearTeamEmployeeError, clearTeamEmployeeSuccess } = teamEmployeeSlice.actions;
export default teamEmployeeSlice.reducer;
