import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveScreen } from '../../store/slices/uiSlice';
import { fetchEmployeeById } from '../../store/slices/employeeSlice';
import { getAuthHeaders, getApiUrl } from '../../config/api';
import './css/EmployeeDashboard.css';

const EmployeeDashboard = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { currentEmployee } = useSelector((state) => state.employees);
  
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total_responses: 0,
    today_responses: 0,
    this_month_responses: 0,
    forms_used: 0
  });

  useEffect(() => {
    const loadEmployee = async () => {
      if (user?.employee_id) {
        try {
          const employeeData = await dispatch(fetchEmployeeById(user.employee_id)).unwrap();
          setEmployee(employeeData);
          // Load employee statistics
          await loadEmployeeStats(user.employee_id);
        } catch (error) {
          // Error loading employee data
        }
      } else if (user?.employee) {
        // If employee data is already loaded in user object, use it
        setEmployee(user.employee);
        if (user.employee.id) {
          await loadEmployeeStats(user.employee.id);
        }
      }
      setLoading(false);
    };

    loadEmployee();
  }, [dispatch, user]);

  const loadEmployeeStats = async (employeeId) => {
    try {
      // Get current month date range
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      
      const params = new URLSearchParams();
      params.append('employee_id', employeeId);
      params.append('date_from', firstDay.toISOString().split('T')[0]);
      params.append('date_to', lastDay.toISOString().split('T')[0]);
      
      const response = await fetch(getApiUrl(`/api/employee-analysis/user-responses?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        
        // Count today's responses
        const today = new Date().toDateString();
        const todayCount = data.responses?.filter(r => 
          new Date(r.created_at).toDateString() === today
        ).length || 0;
        
        setStats({
          total_responses: data.total_responses || 0,
          today_responses: todayCount,
          this_month_responses: data.responses?.length || 0,
          forms_used: data.form_stats?.length || 0
        });
      }
    } catch (error) {
      // Error loading employee stats
    }
  };

  const handleStartSurvey = () => {
    // Clear any previous survey data
    sessionStorage.removeItem('surveyBasicDetails');
    sessionStorage.removeItem('surveyFormAssignment');
    sessionStorage.removeItem('editingRespondent'); // Clear edit mode data
    dispatch(setActiveScreen('survey-form'));
  };

  const handleViewResponses = () => {
    dispatch(setActiveScreen('employee-responses'));
  };

  if (loading) {
    return (
      <div className="component-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>Employee Dashboard</h1>
        <p>Welcome back, {employee?.emp_name || user?.name || 'Employee'}</p>
      </div>

      <div className="dashboard-grid">
        {/* Employee Info Card */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Employee Information</h3>
          </div>
          <div className="card-content">
            <div className="info-row">
              <span className="label">Employee ID:</span>
              <span className="value">{employee?.emp_code || 'N/A'}</span>
            </div>
            <div className="info-row">
              <span className="label">Name:</span>
              <span className="value">{employee?.emp_name || 'N/A'}</span>
            </div>
            <div className="info-row">
              <span className="label">Email:</span>
              <span className="value">{employee?.emp_email || 'N/A'}</span>
            </div>
            <div className="info-row">
              <span className="label">Phone:</span>
              <span className="value">{employee?.emp_phone || 'N/A'}</span>
            </div>
            <div className="info-row">
              <span className="label">Status:</span>
              <span className={`status-badge ${employee?.emp_status === '1' ? 'active' : 'inactive'}`}>
                {employee?.emp_status === '1' ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="info-row">
              <span className="label">Booth Assignment:</span>
              <span className="value">
                {employee?.booth?.booth_name || employee?.booth?.name || 'Not assigned'}
              </span>
            </div>
            <div className="info-row">
              <span className="label">Location:</span>
              <span className="value">
                {employee?.village?.village_name || 'Not assigned'}
                {employee?.panchayat?.panchayat_name && `, ${employee.panchayat.panchayat_name}`}
                {employee?.block?.block_name && `, ${employee.block.block_name}`}
              </span>
            </div>
          </div>
        </div>

        {/* Survey Actions Card */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Survey Actions</h3>
          </div>
          <div className="card-content">
            <div className="action-buttons">
              <button 
                className="btn btn-primary btn-large"
                onClick={handleStartSurvey}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                  <polyline points="14,2 14,8 20,8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10,9 9,9 8,9"/>
                </svg>
                Start New Survey
              </button>
              
              <button 
                className="btn btn-secondary btn-large"
                onClick={handleViewResponses}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14,2 14,8 20,8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
                View My Responses
              </button>
            </div>
          </div>
        </div>

        {/* Quick Stats Card */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Quick Stats</h3>
          </div>
          <div className="card-content">
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-number">{stats.forms_used}</div>
                <div className="stat-label">Forms Used</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">{stats.total_responses}</div>
                <div className="stat-label">Total Respondents</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">{stats.this_month_responses}</div>
                <div className="stat-label">This Month</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">{stats.today_responses}</div>
                <div className="stat-label">Today</div>
              </div>
            </div>
          </div>
        </div>

        {/* Instructions Card */}
        <div className="dashboard-card">
          <div className="card-header">
            <h3>Survey Instructions</h3>
          </div>
          <div className="card-content">
            <div className="instructions">
              <ol>
                <li>Click "Start New Survey" to begin collecting respondent data</li>
                <li>Fill in the basic details of the respondent (name, phone, etc.)</li>
                <li>Complete the survey questions for that respondent</li>
                <li>Submit the complete survey response</li>
                <li>Repeat for the next respondent</li>
              </ol>
              <div className="note">
                <strong>Note:</strong> Each survey creates a new respondent record and survey response.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
