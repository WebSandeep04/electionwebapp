import React, { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { login, forgotPassword, resetPassword, changePassword } from '../store/slices/authSlice';
import { addNotification } from '../store/slices/uiSlice';
import './css/Login.css';

const Login = () => {
  const dispatch = useAppDispatch();
  const { loading, error } = useAppSelector((state) => state.auth);
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      dispatch(addNotification({
        type: 'error',
        message: 'Please fill in all fields',
        title: 'Validation Error'
      }));
      return;
    }

    try {
      await dispatch(login(formData)).unwrap();
      dispatch(addNotification({
        type: 'success',
        message: 'Login successful!',
        title: 'Welcome'
      }));
    } catch (err) {
      const backendMessage = typeof err === 'string' ? err : (err?.message || 'Login failed');
      dispatch(addNotification({
        type: 'error',
        message: backendMessage,
        title: 'Login Error'
      }));
    }
  };

  const [showForgot, setShowForgot] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetData, setResetData] = useState({ email: '', token: '', password: '', password_confirmation: '' });

  // Check URL parameters for password reset
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const email = urlParams.get('email');
    
    if (token && email) {
      // Pre-fill the reset form with token and email from URL
      setResetData({
        email: decodeURIComponent(email),
        token: token,
        password: '',
        password_confirmation: ''
      });
      setShowReset(true);
    }
  }, []);

  const handleForgot = async (e) => {
    e.preventDefault();
    if (!forgotEmail) return;
    try {
      const msg = await dispatch(forgotPassword(forgotEmail)).unwrap();
      dispatch(addNotification({ type: 'success', title: 'Email Sent', message: msg }));
      setShowForgot(false);
    } catch (err) {
      dispatch(addNotification({ type: 'error', title: 'Error', message: String(err) }));
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    try {
      const msg = await dispatch(resetPassword(resetData)).unwrap();
      dispatch(addNotification({ type: 'success', title: 'Password Reset', message: msg }));
      setShowReset(false);
    } catch (err) {
      dispatch(addNotification({ type: 'error', title: 'Error', message: String(err) }));
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1>India Info Speed</h1>
          <p>Sign in to your account</p>
        </div>
        
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="Enter your email"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              placeholder="Enter your password"
              required
            />
          </div>
          
          <div className="form-options">
            <label className="checkbox-label">
              <input type="checkbox" />
              <span>Remember me</span>
            </label>
            <button type="button" className="forgot-password" onClick={() => setShowForgot(true)}>Forgot password?</button>
          </div>
          
          <button 
            type="submit" 
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}
        
        {/* <div className="login-footer">
          <p>Don't have an account? <a href="#">Sign up</a></p>
        </div> */}
        {/* Forgot Password Modal */}
        {showForgot && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal-header">
                <h3>Forgot Password</h3>
                <button className="close-btn" onClick={() => setShowForgot(false)}>×</button>
              </div>
              <form onSubmit={handleForgot} className="modal-content">
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} required />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowForgot(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Send Reset Link</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Reset Password Modal */}
        {showReset && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal-header">
                <h3>Reset Password</h3>
                <button className="close-btn" onClick={() => setShowReset(false)}>×</button>
              </div>
              <form onSubmit={handleReset} className="modal-content">
                <p style={{ marginBottom: '20px', color: '#666', fontSize: '14px' }}>
                  Enter your new password below. Your email and reset token have been pre-filled.
                </p>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={resetData.email} readOnly style={{ backgroundColor: '#f5f5f5' }} />
                </div>
                <div className="form-group">
                  <label>Reset Token</label>
                  <input type="text" value={resetData.token} readOnly style={{ backgroundColor: '#f5f5f5' }} />
                </div>
                <div className="form-group">
                  <label>New Password</label>
                  <input type="password" value={resetData.password} onChange={(e) => setResetData({ ...resetData, password: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Confirm Password</label>
                  <input type="password" value={resetData.password_confirmation} onChange={(e) => setResetData({ ...resetData, password_confirmation: e.target.value })} required />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowReset(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary">Reset Password</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
