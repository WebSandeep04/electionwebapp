import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveScreen } from '../../store/slices/uiSlice';
import { fetchRespondents } from '../../store/slices/respondentSlice';
import { fetchForms } from '../../store/slices/formSlice';
import { updateRespondent, deleteRespondent } from '../../store/slices/respondentSlice';
import './css/EmployeeResponses.css';

const EmployeeResponses = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: respondents = [], loading: respondentLoading } = useSelector((state) => state.respondents || {});
  const { items: forms = [] } = useSelector((state) => state.forms || {});

  const [loading, setLoading] = useState(true);
  const [editingRespondent, setEditingRespondent] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterForm, setFilterForm] = useState('');

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        await Promise.all([
          dispatch(fetchRespondents({ per_page: 100 })),
          dispatch(fetchForms())
        ]);
        setLoading(false);
      } catch (error) {
        setLoading(false);
      }
    };

    loadData();
  }, [dispatch]);

  // Filter respondents (which contain the survey responses)
  const filteredResponses = respondents.filter(respondent => {
    const form = forms.find(f => f.id === respondent.form_id);
    const matchesSearch = !searchTerm || 
      respondent.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      respondent.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      form?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesForm = !filterForm || respondent.form_id === parseInt(filterForm);
    
    return matchesSearch && matchesForm;
  });

  // Since we're now working directly with respondents (which contain form_responses), 
  // we don't need this function anymore

  // Handle edit respondent
  const handleEditRespondent = (respondent) => {
    setEditingRespondent(respondent);
  };

  // Handle edit responses (survey form)
  const handleEditResponses = (respondent) => {
    // Store the respondent data in session storage for editing
    const respondentData = {
      id: respondent.id,
      name: respondent.name,
      father_name: respondent.father_name,
      phone: respondent.phone,
      email: respondent.email,
      gender: respondent.gender,
      date_of_birth: respondent.date_of_birth,
      age: respondent.age,
      address: respondent.address,
      caste_category_id: respondent.caste_category_id,
      caste_id: respondent.caste_id,
      education_id: respondent.education_id,
      loksabha_id: respondent.loksabha_id,
      vidhansabha_id: respondent.vidhansabha_id,
      block_id: respondent.block_id,
      panchayat_id: respondent.panchayat_id,
      village_id: respondent.village_id,
      booth_id: respondent.booth_id,
      form_id: respondent.form_id,
      form_responses: respondent.form_responses,
      notes: respondent.notes
    };
    
    
    sessionStorage.setItem('editingRespondent', JSON.stringify(respondentData));
    
    // Navigate to survey form for editing
    dispatch(setActiveScreen('survey-form'));
  };

  // Handle save edit
  const handleSaveEdit = async (updatedData) => {
    try {
      await dispatch(updateRespondent({ id: editingRespondent.id, data: updatedData })).unwrap();
      setEditingRespondent(null);
      // Reload data
      dispatch(fetchRespondents({ per_page: 100 }));
    } catch (error) {
      alert('Failed to update respondent');
    }
  };

  // Handle delete
  const handleDelete = async (respondentId) => {
    try {
      await dispatch(deleteRespondent(respondentId)).unwrap();
      setShowDeleteModal(null);
      // Reload data
      dispatch(fetchRespondents({ per_page: 100 }));
    } catch (error) {
      alert('Failed to delete respondent');
    }
  };

  const handleBackToDashboard = () => {
    dispatch(setActiveScreen('employee-dashboard'));
  };

  const handleStartNewSurvey = () => {
    // Clear any previous survey data
    sessionStorage.removeItem('surveyBasicDetails');
    sessionStorage.removeItem('surveyFormAssignment');
    sessionStorage.removeItem('editingRespondent'); // Clear edit mode data
    dispatch(setActiveScreen('survey-basic-details'));
  };

  if (loading) {
    return (
      <div className="component-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading responses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>My Survey Responses</h1>
        <p>View and manage your submitted survey responses</p>
      </div>

      {/* Summary Cards */}
      <div className="summary-cards">
        <div className="summary-card">
          <h3>Total Responses</h3>
          <div className="summary-number">{filteredResponses.length}</div>
        </div>
        <div className="summary-card">
          <h3>Total Respondents</h3>
          <div className="summary-number">{respondents.length}</div>
        </div>
        <div className="summary-card">
          <h3>Forms Used</h3>
          <div className="summary-number">{new Set(respondents.map(r => r.form_id)).size}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-group">
          <input
            type="text"
            placeholder="Search responses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filter-group">
          <select
            value={filterForm}
            onChange={(e) => setFilterForm(e.target.value)}
            className="filter-select"
          >
            <option value="">All Forms</option>
            {forms.map(form => (
              <option key={form.id} value={form.id}>{form.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Responses Table */}
      <div className="responses-container">
        {filteredResponses.length === 0 ? (
          <div className="no-data">
            <h3>No Responses Found</h3>
            <p>You haven't submitted any survey responses yet.</p>
            <button onClick={handleStartNewSurvey} className="btn btn-primary">
              Start Your First Survey
            </button>
          </div>
        ) : (
          <div className="responses-table">
            <table>
              <thead>
                <tr>
                  <th>Respondent Name</th>
                  <th>Form</th>
                  <th>Phone</th>
                  <th>Location</th>
                  <th>Submitted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredResponses.map(respondent => {
                  const form = forms.find(f => f.id === respondent.form_id);
                  
                  return (
                    <tr key={respondent.id}>
                      <td>
                        <div className="respondent-info">
                          <strong>{respondent.name || 'Unknown'}</strong>
                          {respondent.father_name && (
                            <small>Father: {respondent.father_name}</small>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="form-name">{form?.name || 'Unknown Form'}</span>
                      </td>
                      <td>{respondent.phone || '-'}</td>
                      <td>
                        <div className="location-info">
                          {respondent.village?.village_name && (
                            <span>{respondent.village.village_name}</span>
                          )}
                          {respondent.booth?.booth_name && (
                            <small>Booth: {respondent.booth.booth_name}</small>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="date">
                          {new Date(respondent.created_at).toLocaleDateString()}
                        </span>
                        <small>{new Date(respondent.created_at).toLocaleTimeString()}</small>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            onClick={() => handleEditRespondent(respondent)}
                            className="btn btn-sm btn-outline"
                            title="Edit Basic Details"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                              <path d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                          </button>
                          <button
                            onClick={() => handleEditResponses(respondent)}
                            className="btn btn-sm btn-primary"
                            title="Edit Survey Responses"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M9 12l2 2 4-4"/>
                              <path d="M21 12c-1 0-3-1-3-3s2-3 3-3 3 1 3 3-2 3-3 3"/>
                              <path d="M3 12c1 0 3-1 3-3s-2-3-3-3-3 1-3 3 2 3 3 3"/>
                              <path d="M12 3c0 1-1 3-3 3s-3-2-3-3 1-3 3-3 3 2 3 3"/>
                              <path d="M12 21c0-1 1-3 3-3s3 2 3 3-1 3-3 3-3-2-3-3"/>
                            </svg>
                          </button>
                          <button
                            onClick={() => setShowDeleteModal(respondent.id)}
                            className="btn btn-sm btn-danger"
                            title="Delete Respondent"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3,6 5,6 21,6"/>
                              <path d="m19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2"/>
                              <line x1="10" y1="11" x2="10" y2="17"/>
                              <line x1="14" y1="11" x2="14" y2="17"/>
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="page-actions">
        <button onClick={handleBackToDashboard} className="btn btn-secondary">
          Back to Dashboard
        </button>
        <button onClick={handleStartNewSurvey} className="btn btn-primary">
          Start New Survey
        </button>
      </div>

      {/* Edit Modal */}
      {editingRespondent && (
        <EditRespondentModal
          respondent={editingRespondent}
          onSave={handleSaveEdit}
          onCancel={() => setEditingRespondent(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <DeleteConfirmModal
          onConfirm={() => handleDelete(showDeleteModal)}
          onCancel={() => setShowDeleteModal(null)}
        />
      )}
    </div>
  );
};

// Edit Respondent Modal Component
const EditRespondentModal = ({ respondent, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    name: respondent.name || '',
    phone: respondent.phone || '',
    email: respondent.email || '',
    address: respondent.address || '',
    notes: respondent.notes || ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>Edit Respondent</h3>
          <button onClick={onCancel} className="close-btn">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="modal-content">
          <div className="form-group">
            <label>Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label>Address</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              rows="3"
            />
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows="2"
            />
          </div>
          <div className="modal-actions">
            <button type="button" onClick={onCancel} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Delete Confirmation Modal Component
const DeleteConfirmModal = ({ onConfirm, onCancel }) => {
  return (
    <div className="modal-overlay">
      <div className="modal modal-sm">
        <div className="modal-header">
          <h3>Confirm Delete</h3>
          <button onClick={onCancel} className="close-btn">&times;</button>
        </div>
        <div className="modal-content">
          <p>Are you sure you want to delete this respondent and all associated responses?</p>
          <p className="warning-text">This action cannot be undone.</p>
          <div className="modal-actions">
            <button onClick={onCancel} className="btn btn-secondary">
              Cancel
            </button>
            <button onClick={onConfirm} className="btn btn-danger">
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeResponses;
