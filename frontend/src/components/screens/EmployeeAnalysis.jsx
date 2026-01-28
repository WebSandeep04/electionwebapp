import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getAuthHeaders, getApiUrl } from '../../config/api';
import './css/EmployeeAnalysis.css';

const EmployeeAnalysis = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  
  // State for employee analysis
  const [analysisData, setAnalysisData] = useState(null);
  const [employeeDetails, setEmployeeDetails] = useState(null);
  const [respondentDetails, setRespondentDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showRespondentModal, setShowRespondentModal] = useState(false);
  
  // State for filters
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  
  // State for comparison
  const [comparisonData, setComparisonData] = useState(null);
  const [boothPerformance, setBoothPerformance] = useState(null);
  const [locationAnalysis, setLocationAnalysis] = useState(null);
  
  // Load initial data
  useEffect(() => {
    loadEmployeeAnalysis();
    // Set default date range (current month)
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    
    setDateFrom(firstDay.toISOString().split('T')[0]);
    setDateTo(lastDay.toISOString().split('T')[0]);
  }, []);
  
  const loadEmployeeAnalysis = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);
      
      const response = await fetch(getApiUrl(`/api/employee-analysis?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setAnalysisData(data);
      }
    } catch (error) {
      // Error loading employee analysis
    } finally {
      setLoading(false);
    }
  };
  
  const loadEmployeeDetails = async (employeeId) => {
    try {
      const params = new URLSearchParams();
      params.append('employee_id', employeeId);
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);
      
      const response = await fetch(getApiUrl(`/api/employee-analysis/user-responses?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setEmployeeDetails(data);
      }
    } catch (error) {
      // Error loading employee details
    }
  };
  
  const loadComparison = async () => {
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);
      
      const response = await fetch(getApiUrl(`/api/employee-analysis/comparison?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setComparisonData(data);
      }
    } catch (error) {
      // Error loading comparison data
    }
  };
  
  const loadBoothPerformance = async () => {
    try {
      const params = new URLSearchParams();
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);
      
      const response = await fetch(getApiUrl(`/api/employee-analysis/booth-performance?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setBoothPerformance(data);
      }
    } catch (error) {
      // Error loading booth performance
    }
  };
  
  const loadLocationAnalysis = async (type = 'loksabha') => {
    try {
      const params = new URLSearchParams();
      params.append('type', type);
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);
      
      const response = await fetch(getApiUrl(`/api/employee-analysis/location-analysis?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setLocationAnalysis(data);
      }
    } catch (error) {
      // Error loading location analysis
    }
  };
  
  const loadRespondentDetails = async (employee) => {
    try {
      setLoading(true);
      
      // Use employee ID directly since we're fetching respondent data by employee
      const employeeId = employee.id;
      
      console.log('Employee data:', employee);
      console.log('Employee ID:', employeeId);
      
      if (!employeeId) {
        alert('Employee ID not found');
        return;
      }
      
      const params = new URLSearchParams();
      params.append('employee_id', employeeId);
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);
      
      const response = await fetch(getApiUrl(`/api/form-responses?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log('Respondent data:', data);
        setRespondentDetails(data);
        setShowRespondentModal(true);
      } else {
        const errorData = await response.json();
        console.error('API Error:', errorData);
        alert('Failed to load respondent details: ' + (errorData.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to load respondent details');
    } finally {
      setLoading(false);
    }
  };

  const generatePDFReport = async (employeeId) => {
    try {
      const response = await fetch(getApiUrl('/api/employee-analysis/generate-pdf'), {
        method: 'POST',
        headers: {
          ...getAuthHeaders(user.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employee_id: employeeId,
          date_from: dateFrom,
          date_to: dateTo,
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        const mime = data.content_type || 'application/pdf';
        const filename = data.filename || `employee_report_${employeeId}.pdf`;
        const base64 = data.file;

        const byteChars = atob(base64);
        const byteNumbers = new Array(byteChars.length);
        for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
        const blob = new Blob([new Uint8Array(byteNumbers)], { type: mime });

        // HTML fallback -> open in a new tab using Blob URL
        if (mime === 'text/html' || filename.endsWith('.html')) {
          const url = URL.createObjectURL(blob);
          window.open(url, '_blank');
          // Do not revoke immediately; give the browser time to load
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          return;
        }

        // Otherwise, PDF -> download
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('Failed to generate PDF report');
      }
    } catch (error) {
      alert('Failed to generate PDF report');
    }
  };
  
  const handleDateFilterChange = () => {
    loadEmployeeAnalysis();
    if (selectedEmployee) {
      loadEmployeeDetails(selectedEmployee);
    }
    loadComparison();
    loadBoothPerformance();
  };
  
  const handleEmployeeSelect = (employeeId) => {
    setSelectedEmployee(employeeId);
    loadEmployeeDetails(employeeId);
  };
  
  useEffect(() => {
    if (dateFrom && dateTo) {
      handleDateFilterChange();
    }
  }, [dateFrom, dateTo]);
  
  return (
    <div className="employee-analysis-container">
      <div className="employee-analysis-header">
        <h1>👥 Employee Performance Analysis</h1>
        <p>Comprehensive employee performance tracking and analysis</p>
      </div>
      
      <div className="employee-analysis-content">
        {/* Date Filters */}
        <div className="date-filters">
          <h2>📅 Date Range Selection</h2>
          <div className="filter-controls">
            <div className="filter-group">
              <label>From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="date-input"
              />
            </div>
            <div className="filter-group">
              <label>To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="date-input"
              />
            </div>
            <div className="filter-group">
              <button 
                className="btn btn-primary"
                onClick={handleDateFilterChange}
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>
        
        {/* Summary Statistics */}
        {analysisData?.summary && (
          <div className="summary-stats">
            <h2>📊 Performance Summary</h2>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">👥</div>
                <div className="stat-content">
                  <div className="stat-number">{analysisData.summary.total_employees}</div>
                  <div className="stat-label">Total Employees</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">✅</div>
                <div className="stat-content">
                  <div className="stat-number">{analysisData.summary.active_employees}</div>
                  <div className="stat-label">Active Employees</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📝</div>
                <div className="stat-content">
                  <div className="stat-number">{analysisData.summary.total_responses}</div>
                  <div className="stat-label">Total Responses</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📈</div>
                <div className="stat-content">
                  <div className="stat-number">{analysisData.summary.period_responses}</div>
                  <div className="stat-label">Period Responses</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">📅</div>
                <div className="stat-content">
                  <div className="stat-number">{analysisData.summary.today_responses}</div>
                  <div className="stat-label">Today's Responses</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon">⚖️</div>
                <div className="stat-content">
                  <div className="stat-number">{analysisData.summary.average_per_employee}</div>
                  <div className="stat-label">Avg per Employee</div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Employee Performance Table */}
        {analysisData?.employees && (
          <div className="employee-performance">
            <h2>🏆 Employee Performance</h2>
            <div className="performance-table-container">
              <table className="performance-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Booth</th>
                    <th>Location</th>
                    <th>Period Responses</th>
                    <th>Total Responses</th>
                    <th>Today's Responses</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {analysisData.employees.map((employee) => (
                    <tr 
                      key={employee.id}
                      className={selectedEmployee === employee.id ? 'selected' : ''}
                      onClick={() => handleEmployeeSelect(employee.id)}
                    >
                      <td>
                        <div className="employee-info">
                          <div className="employee-name">{employee.employee_name}</div>
                          <div className="employee-type">{employee.employee_type?.type_name}</div>
                        </div>
                      </td>
                      <td>{employee.email}</td>
                      <td>{employee.phone}</td>
                      <td>{employee.booth?.booth_name}</td>
                      <td className="location-cell">
                        {employee.booth?.village?.panchayat?.block?.vidhan_sabha?.lok_sabha?.loksabha_name && 
                          `${employee.booth.village.panchayat.block.vidhan_sabha.lok_sabha.loksabha_name} > ${employee.booth.village.panchayat.block.vidhan_sabha.vidhansabha_name} > ${employee.booth.village.panchayat.block.block_name} > ${employee.booth.village.panchayat.panchayat_name} > ${employee.booth.village.village_name}`
                        }
                      </td>
                      <td className="number-cell">{employee.period_responses || 0}</td>
                      <td className="number-cell">{employee.total_responses || 0}</td>
                      <td className="number-cell">{employee.today_responses || 0}</td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            className="btn btn-sm btn-primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              loadRespondentDetails(employee);
                            }}
                          >
                            View Details
                          </button>
                          <button 
                            className="btn btn-sm btn-secondary"
                            onClick={(e) => {
                              e.stopPropagation();
                              generatePDFReport(employee.id);
                            }}
                          >
                            PDF Report
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        
        {/* Employee Details */}
        {employeeDetails && (
          <div className="employee-details">
            <h2>👤 Employee Details - {employeeDetails.employee?.employee_name}</h2>
            
            <div className="details-summary">
              <div className="detail-card">
                <h3>Employee Information</h3>
                <div className="detail-content">
                  <p><strong>Name:</strong> {employeeDetails.employee?.employee_name}</p>
                  <p><strong>Email:</strong> {employeeDetails.employee?.email}</p>
                  <p><strong>Phone:</strong> {employeeDetails.employee?.phone}</p>
                  <p><strong>Booth:</strong> {employeeDetails.employee?.booth?.booth_name}</p>
                </div>
              </div>
              
              <div className="detail-card">
                <h3>Performance Stats</h3>
                <div className="detail-content">
                  <p><strong>Total Responses:</strong> {employeeDetails.total_responses}</p>
                  <p><strong>Forms Used:</strong> {employeeDetails.form_stats?.length || 0}</p>
                  <p><strong>Active Days:</strong> {employeeDetails.daily_stats?.length || 0}</p>
                </div>
              </div>
            </div>
            
            {employeeDetails.form_stats && employeeDetails.form_stats.length > 0 && (
              <div className="form-performance">
                <h3>📋 Form Performance</h3>
                <div className="form-stats-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Form Name</th>
                        <th>Responses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeDetails.form_stats.map((stat, index) => (
                        <tr key={index}>
                          <td>{stat.name}</td>
                          <td className="number-cell">{stat.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {employeeDetails.daily_stats && employeeDetails.daily_stats.length > 0 && (
              <div className="daily-performance">
                <h3>📅 Daily Performance</h3>
                <div className="daily-stats-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Responses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeDetails.daily_stats.map((stat, index) => (
                        <tr key={index}>
                          <td>{stat.date}</td>
                          <td className="number-cell">{stat.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {employeeDetails.responses && employeeDetails.responses.length > 0 && (
              <div className="recent-responses">
                <h3>📝 Recent Responses</h3>
                <div className="responses-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Respondent Name</th>
                        <th>Form</th>
                        <th>Phone</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeDetails.responses.slice(0, 10).map((response) => (
                        <tr key={response.id}>
                          <td>{new Date(response.created_at).toLocaleDateString()}</td>
                          <td>{response.name}</td>
                          <td>{response.form?.name}</td>
                          <td>{response.phone}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Comparison and Analysis Tools */}
        <div className="analysis-tools">
          <h2>🔍 Analysis Tools</h2>
          <div className="tools-grid">
            <button 
              className="tool-card"
              onClick={loadComparison}
            >
              <div className="tool-icon">🏆</div>
              <div className="tool-title">Performance Comparison</div>
              <div className="tool-description">Compare top and low performers</div>
            </button>
            
            <button 
              className="tool-card"
              onClick={loadBoothPerformance}
            >
              <div className="tool-icon">🏛️</div>
              <div className="tool-title">Booth Performance</div>
              <div className="tool-description">Analyze booth-wise performance</div>
            </button>
            
            <button 
              className="tool-card"
              onClick={() => loadLocationAnalysis('loksabha')}
            >
              <div className="tool-icon">🗺️</div>
              <div className="tool-title">Location Analysis</div>
              <div className="tool-description">Location-wise performance analysis</div>
            </button>
          </div>
        </div>
        
        {/* Comparison Results */}
        {comparisonData && (
          <div className="comparison-results">
            <h2>🏆 Performance Comparison</h2>
            <div className="comparison-grid">
              <div className="comparison-section">
                <h3>🥇 Top Performers</h3>
                <div className="comparison-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Employee</th>
                        <th>Booth</th>
                        <th>Responses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonData.top_performers?.map((employee, index) => (
                        <tr key={employee.id}>
                          <td className="rank-cell">{index + 1}</td>
                          <td>{employee.employee_name}</td>
                          <td>{employee.booth?.booth_name}</td>
                          <td className="number-cell">{employee.period_responses}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              
              <div className="comparison-section">
                <h3>📉 Low Performers</h3>
                <div className="comparison-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Employee</th>
                        <th>Booth</th>
                        <th>Responses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonData.low_performers?.map((employee, index) => (
                        <tr key={employee.id}>
                          <td className="rank-cell">{index + 1}</td>
                          <td>{employee.employee_name}</td>
                          <td>{employee.booth?.booth_name}</td>
                          <td className="number-cell">{employee.period_responses}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Respondent Details Modal */}
      {showRespondentModal && respondentDetails && (
        <div className="modal-overlay" onClick={() => setShowRespondentModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Respondent Details</h3>
              <button className="close-btn" onClick={() => setShowRespondentModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {respondentDetails.data && respondentDetails.data.length > 0 ? (
                <div className="respondent-table-container">
                  <table className="respondent-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Respondent Name</th>
                        <th>Phone</th>
                        <th>Form Name</th>
                        <th>Location</th>
                      </tr>
                    </thead>
                    <tbody>
                      {respondentDetails.data.map((respondent) => (
                        <tr key={respondent.id}>
                          <td>{new Date(respondent.created_at).toLocaleDateString()}</td>
                          <td>{respondent.name}</td>
                          <td>{respondent.phone}</td>
                          <td>{respondent.form?.name || 'N/A'}</td>
                          <td className="location-cell">
                            {respondent.booth?.village?.panchayat?.block?.vidhan_sabha?.lok_sabha?.loksabha_name && 
                              `${respondent.booth.village.panchayat.block.vidhan_sabha.lok_sabha.loksabha_name} > ${respondent.booth.village.panchayat.block.vidhan_sabha.vidhansabha_name} > ${respondent.booth.village.panchayat.block.block_name} > ${respondent.booth.village.panchayat.panchayat_name} > ${respondent.booth.village.village_name}`
                            }
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {respondentDetails.pagination && (
                    <div className="pagination-info">
                      <p>
                        Showing {respondentDetails.pagination.from || 0} to {respondentDetails.pagination.to || 0} 
                        of {respondentDetails.pagination.total || 0} entries
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="no-data">
                  <p>No respondent details found for this employee.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeAnalysis;