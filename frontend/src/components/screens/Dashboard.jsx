import React, { useState, useEffect } from "react";
import { useSelector } from 'react-redux';
import { getAuthHeaders, getApiUrl } from '../../config/api';
import "./css/Dashboard.css";

const Dashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboardStats();
  }, []);

  const loadDashboardStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(getApiUrl('/api/analysis/dashboard-stats'), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setDashboardStats(data);
      } else {
        setError('Failed to load dashboard statistics');
      }
    } catch (error) {
      setError('Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="component-container">
        <div className="component-header">
          <h1>Dashboard</h1>
          <p>Overview of your election management system</p>
        </div>
        <div className="component-content">
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            <div className="loading-spinner" style={{ margin: '0 auto 16px' }}></div>
            <p>Loading dashboard statistics...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="component-container">
        <div className="component-header">
          <h1>Dashboard</h1>
          <p>Overview of your election management system</p>
        </div>
        <div className="component-content">
          <div style={{ textAlign: 'center', padding: '40px', color: '#ef4444' }}>
            <p>{error}</p>
            <button className="btn btn-primary" onClick={loadDashboardStats} style={{ marginTop: '16px' }}>
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stats = dashboardStats?.stats || {};
  const employeePerformance = dashboardStats?.employee_performance || [];

  const quickStats = [
    { title: "Total Villages", value: stats.total_villages?.toLocaleString() || "0", change: "", changeType: "positive" },
    { title: "Total Booths", value: stats.total_booths?.toLocaleString() || "0", change: "", changeType: "positive" },
    { title: "Total Employees", value: stats.total_employees?.toLocaleString() || "0", change: "", changeType: "positive" },
    { title: "Total Respondents", value: stats.total_respondents?.toLocaleString() || "0", change: "", changeType: "positive" }
  ];

  const userStats = {
    total: stats.total_respondents || 0,
    active: stats.today_responses || 0,
    inactive: (stats.total_respondents || 0) - (stats.today_responses || 0),
    newThisMonth: stats.today_responses || 0
  };

  const employeeStats = {
    total: stats.total_employees || 0,
    active: stats.total_employees || 0,
    onLeave: 0,
    terminated: 0
  };

  return (
    <div className="component-container">
    <div className="component-header">
      <h1>Dashboard</h1>
        <p>Overview of your election management system</p>
    </div>
    
    <div className="component-content">
        {/* Quick Stats Cards */}
        <div className="stats-grid">
          {quickStats.map((stat, index) => (
            <div key={index} className="stat-card">
              <div className="stat-content">
                <h3>{stat.title}</h3>
                <div className="stat-value">{stat.value}</div>
                <div className={`stat-change ${stat.changeType}`}>
                  {stat.change} from last month
                </div>
              </div>
              <div className="stat-icon">
                <div className="icon-circle"></div>
              </div>
            </div>
          ))}
        </div>

        {/* Main Charts Section */}
        <div className="charts-grid">
          {/* User Statistics Chart */}
          <div className="chart-card">
            <div className="chart-header">
              <h3>User Statistics</h3>
              <div className="chart-actions">
                <button className="btn-secondary">Export</button>
              </div>
            </div>
            <div className="chart-content">
              <div className="metric-row">
                <div className="metric">
                  <div className="metric-value">{userStats.total}</div>
                  <div className="metric-label">Total Users</div>
                </div>
                <div className="metric">
                  <div className="metric-value">{userStats.active}</div>
                  <div className="metric-label">Active</div>
                </div>
                <div className="metric">
                  <div className="metric-value">{userStats.inactive}</div>
                  <div className="metric-label">Inactive</div>
                </div>
                <div className="metric">
                  <div className="metric-value">{userStats.newThisMonth}</div>
                  <div className="metric-label">New This Month</div>
                </div>
              </div>
              <div className="progress-chart">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${(userStats.active / userStats.total) * 100}%` }}
                  ></div>
                </div>
                <div className="progress-label">
                  {((userStats.active / userStats.total) * 100).toFixed(1)}% Active Users
                </div>
              </div>
            </div>
          </div>

          {/* Employee Statistics Chart */}
          <div className="chart-card">
            <div className="chart-header">
              <h3>Employee Overview</h3>
              <div className="chart-actions">
                <button className="btn-secondary">Details</button>
              </div>
            </div>
            <div className="chart-content">
              <div className="metric-row">
                <div className="metric">
                  <div className="metric-value">{employeeStats.total}</div>
                  <div className="metric-label">Total Employees</div>
                </div>
                <div className="metric">
                  <div className="metric-value">{employeeStats.active}</div>
                  <div className="metric-label">Active</div>
                </div>
                <div className="metric">
                  <div className="metric-value">{employeeStats.onLeave}</div>
                  <div className="metric-label">On Leave</div>
                </div>
                <div className="metric">
                  <div className="metric-value">{employeeStats.terminated}</div>
                  <div className="metric-label">Terminated</div>
                </div>
              </div>
              <div className="donut-chart">
                <div className="donut-segments">
                  <div 
                    className="donut-segment active" 
                    style={{ 
                      transform: `rotate(${(employeeStats.active / employeeStats.total) * 360}deg)`,
                      background: `conic-gradient(#10B981 0deg ${(employeeStats.active / employeeStats.total) * 360}deg, #E5E7EB ${(employeeStats.active / employeeStats.total) * 360}deg)`
                    }}
                  ></div>
                </div>
                <div className="donut-center">
                  <div className="donut-percentage">{((employeeStats.active / employeeStats.total) * 100).toFixed(1)}%</div>
                  <div className="donut-label">Active</div>
                </div>
              </div>
            </div>
          </div>

          {/* Location Statistics Chart */}
          <div className="chart-card">
            <div className="chart-header">
              <h3>Location Statistics</h3>
              <div className="chart-actions">
                <button className="btn-secondary">Report</button>
              </div>
            </div>
            <div className="chart-content">
              <div className="election-stats">
                <div className="election-stat">
                  <div className="stat-number">{(stats.total_loksabhas || 0).toLocaleString()}</div>
                  <div className="stat-label">Lok Sabhas</div>
                </div>
                <div className="election-stat">
                  <div className="stat-number">{(stats.total_vidhansabhas || 0).toLocaleString()}</div>
                  <div className="stat-label">Vidhan Sabhas</div>
                </div>
                <div className="election-stat">
                  <div className="stat-number">{(stats.total_blocks || 0).toLocaleString()}</div>
                  <div className="stat-label">Blocks</div>
                </div>
                <div className="election-stat">
                  <div className="stat-number">{(stats.total_panchayats || 0).toLocaleString()}</div>
                  <div className="stat-label">Panchayats</div>
                </div>
              </div>
            </div>
          </div>

          {/* Forms Statistics Chart */}
          <div className="chart-card">
            <div className="chart-header">
              <h3>Forms Statistics</h3>
              <div className="chart-actions">
                <button className="btn-secondary">Analysis</button>
              </div>
            </div>
            <div className="chart-content">
              <div className="election-stats">
                <div className="election-stat">
                  <div className="stat-number">{(stats.total_forms || 0).toLocaleString()}</div>
                  <div className="stat-label">Total Forms</div>
                </div>
                <div className="election-stat">
                  <div className="stat-number">{(stats.total_respondents || 0).toLocaleString()}</div>
                  <div className="stat-label">Total Responses</div>
                </div>
                <div className="election-stat">
                  <div className="stat-number">{(stats.today_responses || 0).toLocaleString()}</div>
                  <div className="stat-label">Today's Responses</div>
                </div>
                <div className="election-stat">
                  <div className="stat-number">{stats.total_respondents > 0 ? Math.round((stats.today_responses / stats.total_respondents) * 100) : 0}%</div>
                  <div className="stat-label">Response Rate</div>
                </div>
              </div>
              <div className="turnout-chart">
                <div className="turnout-bar">
                  <div 
                    className="turnout-fill" 
                    style={{ width: `${stats.total_respondents > 0 ? Math.round((stats.today_responses / stats.total_respondents) * 100) : 0}%` }}
                  ></div>
                </div>
                <div className="turnout-label">Today's Response Rate</div>
              </div>
            </div>
          </div>

          {/* Top Performing Employees */}
          <div className="chart-card wide">
            <div className="chart-header">
              <h3>Top Performing Employees (Today)</h3>
              <div className="chart-actions">
                <button className="btn-secondary">View All</button>
              </div>
            </div>
            <div className="chart-content">
              {employeePerformance && employeePerformance.length > 0 ? (
                <div className="performance-table-container">
                  <table className="performance-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Employee Name</th>
                        <th>Booth</th>
                        <th>Today's Responses</th>
                        <th>Total Responses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeePerformance.slice(0, 10).map((emp, index) => (
                        <tr key={emp.id}>
                          <td className="rank-cell">{index + 1}</td>
                          <td>{emp.employee_name || 'N/A'}</td>
                          <td>{emp.booth?.booth_name || 'N/A'}</td>
                          <td className="number-cell">{emp.today_count || 0}</td>
                          <td className="number-cell">{emp.total_count || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                  No employee performance data available
                </div>
              )}
            </div>
          </div>
      </div>
    </div>
  </div>
  );
};

export default Dashboard;
