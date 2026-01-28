import React, { useState } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addNotification, clearNotifications } from "../store/slices/uiSlice";
import { logout, changePassword } from "../store/slices/authSlice";
import "./css/Header.css";

const Header = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const { notifications } = useAppSelector((state) => state.ui);

  const getRoleLabel = (role) => {
    if (!role) return 'Guest';
    if (typeof role === 'string' || typeof role === 'number') return String(role);
    if (Array.isArray(role)) {
      const parts = role.map((r) => (r?.display_name || r?.name || r?.id || ''));
      return parts.filter(Boolean).join(', ') || 'Guest';
    }
    if (typeof role === 'object') {
      return role.display_name || role.name || String(role.id || 'Guest');
    }
    return 'Guest';
  };

  const handleNotificationClick = () => {
    // Add a sample notification
    dispatch(addNotification({
      type: 'info',
      message: 'This is a sample notification!',
      title: 'System Update'
    }));
  };

  const handleClearNotifications = () => {
    dispatch(clearNotifications());
  };

  const handleLogout = () => {
    dispatch(logout());
    dispatch(addNotification({
      type: 'success',
      message: 'You have been logged out successfully!',
      title: 'Logout'
    }));
  };

  const [showChangePwd, setShowChangePwd] = useState(false);
  const [pwdForm, setPwdForm] = useState({ current_password: '', password: '', password_confirmation: '' });

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await dispatch(changePassword(pwdForm)).unwrap();
      setShowChangePwd(false);
      setPwdForm({ current_password: '', password: '', password_confirmation: '' });
      dispatch(addNotification({ type: 'success', title: 'Password Changed', message: 'Password updated successfully' }));
    } catch (err) {
      dispatch(addNotification({ type: 'error', title: 'Error', message: String(err) }));
    }
  };

  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">
          <span className="logo-icon">⚡</span>
          <span className="logo-text">India Info Speed</span>
        </div>
      </div>
      
      <div className="header-right">
        <div className="header-actions">
          <button className="notification-btn" onClick={handleNotificationClick}>
            <span className="notification-icon">🔔</span>
            {notifications.length > 0 && (
              <span className="notification-badge">{notifications.length}</span>
            )}
          </button>
          
          <div className="user-profile" title="Profile">
            <div className="user-avatar">
              <span>{user?.avatar || '👤'}</span>
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || 'User'}</span>
              <span className="user-role">{getRoleLabel(user?.role)}</span>
            </div>
            <button className="logout-btn" onClick={() => setShowChangePwd(true)} title="Change Password">
              <span>🔑</span>
            </button>
            <button className="logout-btn" onClick={handleLogout} title="Logout">
              <span>🚪</span>
            </button>
          </div>
        </div>
      </div>
      {showChangePwd && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Change Password</h3>
              <button className="close-btn" onClick={() => setShowChangePwd(false)}>×</button>
            </div>
            <form className="modal-content" onSubmit={handleChangePassword}>
              <div className="form-group">
                <label>Current Password</label>
                <input type="password" value={pwdForm.current_password} onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>New Password</label>
                <input type="password" value={pwdForm.password} onChange={(e) => setPwdForm({ ...pwdForm, password: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Confirm New Password</label>
                <input type="password" value={pwdForm.password_confirmation} onChange={(e) => setPwdForm({ ...pwdForm, password_confirmation: e.target.value })} required />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowChangePwd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Password</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
