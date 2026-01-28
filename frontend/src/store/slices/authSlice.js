import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getApiUrl, getAuthHeaders } from '../../config/api';
// Forgot password
export const forgotPassword = createAsyncThunk(
  'auth/forgotPassword',
  async (email, { rejectWithValue }) => {
    try {
      const response = await fetch(getApiUrl('/api/forgot-password'), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ email }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) return rejectWithValue(data?.message || 'Failed to send reset link');
      return data?.message || 'Reset link sent';
    } catch (e) {
      return rejectWithValue(e.message || 'Network error');
    }
  }
);

// Reset password
export const resetPassword = createAsyncThunk(
  'auth/resetPassword',
  async ({ email, token, password, password_confirmation }, { rejectWithValue }) => {
    try {
      const response = await fetch(getApiUrl('/api/reset-password'), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ email, token, password, password_confirmation }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) return rejectWithValue(data?.message || 'Failed to reset password');
      return data?.message || 'Password reset successfully';
    } catch (e) {
      return rejectWithValue(e.message || 'Network error');
    }
  }
);

// Change password
export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async ({ current_password, password, password_confirmation }, { rejectWithValue, getState }) => {
    try {
      const { auth } = getState();
      const response = await fetch(getApiUrl('/api/change-password'), {
        method: 'POST',
        headers: getAuthHeaders(auth.token),
        body: JSON.stringify({ current_password, password, password_confirmation }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) return rejectWithValue(data?.message || 'Failed to change password');
      return data?.message || 'Password changed successfully';
    } catch (e) {
      return rejectWithValue(e.message || 'Network error');
    }
  }
);

// Async thunk for login
export const login = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await fetch(getApiUrl('/api/login'), {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(credentials),
      });

      let data;
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }

      if (!response.ok) {
        // Prefer backend-provided message (e.g., 403 inactive user)
        const message = (data && (data.message || data.error)) ||
          (response.status === 403 ? 'Your account is inactive. Please contact the administrator.' : 'Login failed');
        return rejectWithValue(message);
      }

      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

// Async thunk for getting current user
export const getUser = createAsyncThunk(
  'auth/getUser',
  async (_, { rejectWithValue, getState }) => {
    try {
      const { auth } = getState();
      const response = await fetch(getApiUrl('/api/user'), {
        method: 'GET',
        headers: getAuthHeaders(auth.token),
      });

      let data;
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }

      if (!response.ok) {
        return rejectWithValue(data?.message || 'Failed to get user data');
      }

      return data;
    } catch (error) {
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

// Initialize state from localStorage if available
const getInitialState = () => {
  const token = localStorage.getItem('auth_token');
  const user = localStorage.getItem('auth_user');
  
  return {
    user: user ? JSON.parse(user) : null,
    isAuthenticated: !!token,
    token: token,
    loginError: null,
    registerError: null,
    loading: false,
  };
};

const initialState = getInitialState();

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
    setAuthenticated: (state, action) => {
      state.isAuthenticated = action.payload;
    },
    setToken: (state, action) => {
      state.token = action.payload;
    },
    loginStart: (state) => {
      state.loading = true;
      state.loginError = null;
    },
    loginSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.loginError = null;
    },
    loginFailure: (state, action) => {
      state.loading = false;
      state.loginError = action.payload;
    },
    registerStart: (state) => {
      state.loading = true;
      state.registerError = null;
    },
    registerSuccess: (state, action) => {
      state.loading = false;
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.registerError = null;
    },
    registerFailure: (state, action) => {
      state.loading = false;
      state.registerError = action.payload;
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.token = null;
      state.loginError = null;
      state.registerError = null;
      // Clear token and user from localStorage
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
    },
    updateProfile: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
    clearErrors: (state) => {
      state.loginError = null;
      state.registerError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.loginError = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.loginError = null;
        // Store token and user in localStorage for persistence
        localStorage.setItem('auth_token', action.payload.token);
        localStorage.setItem('auth_user', JSON.stringify(action.payload.user));
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.loginError = action.payload;
      })
      .addCase(getUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(getUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        // Update localStorage with fresh user data
        localStorage.setItem('auth_user', JSON.stringify(action.payload.user));
      })
      .addCase(getUser.rejected, (state, action) => {
        state.loading = false;
      });
  },
});

export const {
  setUser,
  setAuthenticated,
  setToken,
  loginStart,
  loginSuccess,
  loginFailure,
  registerStart,
  registerSuccess,
  registerFailure,
  logout,
  updateProfile,
  clearErrors,
} = authSlice.actions;

export default authSlice.reducer;
