import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveScreen } from '../../store/slices/uiSlice';
import { fetchCasteCategories } from '../../store/slices/casteCategorySlice';
import { fetchCastes, fetchCastesByCategory } from '../../store/slices/casteSlice';
import { fetchEducations } from '../../store/slices/educationSlice';
import { fetchLokSabhas } from '../../store/slices/lokSabhaSlice';
import { fetchVidhanSabhas, fetchVidhanSabhasByLokSabha } from '../../store/slices/vidhanSabhaSlice';
import { fetchBlocks, fetchBlocksByVidhanSabha } from '../../store/slices/blockSlice';
import { fetchPanchayats, fetchPanchayatsByBlock } from '../../store/slices/panchayatSlice';
import { fetchVillages, fetchVillagesByPanchayat } from '../../store/slices/villageSlice';
import { fetchBooths, fetchBoothsByVillage } from '../../store/slices/boothSlice';
import { getAuthHeaders } from '../../config/api';
import './css/SurveyBasicDetails.css';

const SurveyBasicDetails = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  // Redux data
  const { categories: casteCategories = [] } = useSelector((state) => state.casteCategories || {});
  const { castes = [] } = useSelector((state) => state.caste || {});
  const { items: educations = [] } = useSelector((state) => state.educations || {});
  const { lokSabhas = [] } = useSelector((state) => state.lokSabha || {});
  const { vidhanSabhas = [] } = useSelector((state) => state.vidhanSabha || {});
  const { blocks = [] } = useSelector((state) => state.block || {});
  const { panchayats = [] } = useSelector((state) => state.panchayat || {});
  const { villages = [] } = useSelector((state) => state.village || {});
  const { booths = [] } = useSelector((state) => state.booth || {});

  // Form data state
  const [formData, setFormData] = useState({
    name: '',
    father_name: '',
    phone: '',
    email: '',
    gender: 'male',
    date_of_birth: '',
    age: '',
    address: '',
    caste_category_id: '',
    caste_id: '',
    education_id: '',
    loksabha_id: '',
    vidhansabha_id: '',
    block_id: '',
    panchayat_id: '',
    village_id: '',
    booth_id: '',
    notes: ''
  });

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});
  const [formAssignment, setFormAssignment] = useState(null);

  // Load initial data and auto-fill location
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Check if we're in edit mode
        const editingData = sessionStorage.getItem('editingRespondent');
        if (editingData) {
          const respondentData = JSON.parse(editingData);
          setFormData(respondentData);
          setLoading(false);
          return;
        }
        
        await Promise.all([
          dispatch(fetchCasteCategories()),
          dispatch(fetchCastes()),
          dispatch(fetchEducations()),
          dispatch(fetchLokSabhas()),
        ]);

        // Auto-fill location based on form assignment hierarchy
        const formAssignmentData = sessionStorage.getItem('surveyFormAssignment');
        
        if (formAssignmentData) {
          const assignment = JSON.parse(formAssignmentData);
          setFormAssignment(assignment);
          
          // Auto-fill the location hierarchy from form assignment
          setFormData(prev => ({
            ...prev,
            loksabha_id: assignment.loksabha_id || '',
            vidhansabha_id: assignment.vidhansabha_id || '',
            block_id: assignment.block_id || '',
            panchayat_id: assignment.panchayat_id || '',
            village_id: assignment.village_id || '',
            booth_id: assignment.booth_id || '',
          }));

          // Load the cascading location data based on form assignment
          if (assignment.loksabha_id) {
            await dispatch(fetchVidhanSabhasByLokSabha(assignment.loksabha_id));
          }
          if (assignment.vidhansabha_id) {
            await dispatch(fetchBlocksByVidhanSabha(assignment.vidhansabha_id));
          }
          if (assignment.block_id) {
            await dispatch(fetchPanchayatsByBlock(assignment.block_id));
          }
          if (assignment.panchayat_id) {
            await dispatch(fetchVillagesByPanchayat(assignment.panchayat_id));
          }
          if (assignment.village_id) {
            await dispatch(fetchBoothsByVillage(assignment.village_id));
          }
        } else if (user?.employee?.booth_id || user?.employee?.loksabha_id) {
          // Fallback to employee's booth assignment if no form assignment data
          const employee = user.employee;
          
          setFormData(prev => ({
            ...prev,
            loksabha_id: employee.loksabha_id || '',
            vidhansabha_id: employee.vidhansabha_id || '',
            block_id: employee.block_id || '',
            panchayat_id: employee.panchayat_id || '',
            village_id: employee.village_id || '',
            booth_id: employee.booth_id || '',
          }));

          // Load the cascading location data based on employee assignment
          if (employee.loksabha_id) {
            await dispatch(fetchVidhanSabhasByLokSabha(employee.loksabha_id));
          }
          if (employee.vidhansabha_id) {
            await dispatch(fetchBlocksByVidhanSabha(employee.vidhansabha_id));
          }
          if (employee.block_id) {
            await dispatch(fetchPanchayatsByBlock(employee.block_id));
          }
          if (employee.panchayat_id) {
            await dispatch(fetchVillagesByPanchayat(employee.panchayat_id));
          }
          if (employee.village_id) {
            await dispatch(fetchBoothsByVillage(employee.village_id));
          }
        } else {
          // If no form assignment or employee data, try to get employee data from API
          if (user?.employee_id) {
            try {
              // Fetch fresh employee data with full hierarchy
              const response = await fetch(getApiUrl(`/api/employees/${user.employee_id}`), {
                headers: getAuthHeaders(user.token)
              });
              if (response.ok) {
                const employeeData = await response.json();
                const employee = employeeData.data;
                
                if (employee.booth_id || employee.loksabha_id) {
                  setFormData(prev => ({
                    ...prev,
                    loksabha_id: employee.loksabha_id || '',
                    vidhansabha_id: employee.vidhansabha_id || '',
                    block_id: employee.block_id || '',
                    panchayat_id: employee.panchayat_id || '',
                    village_id: employee.village_id || '',
                    booth_id: employee.booth_id || '',
                  }));

                  // Load the cascading location data
                  if (employee.loksabha_id) {
                    await dispatch(fetchVidhanSabhasByLokSabha(employee.loksabha_id));
                  }
                  if (employee.vidhansabha_id) {
                    await dispatch(fetchBlocksByVidhanSabha(employee.vidhansabha_id));
                  }
                  if (employee.block_id) {
                    await dispatch(fetchPanchayatsByBlock(employee.block_id));
                  }
                  if (employee.panchayat_id) {
                    await dispatch(fetchVillagesByPanchayat(employee.panchayat_id));
                  }
                  if (employee.village_id) {
                    await dispatch(fetchBoothsByVillage(employee.village_id));
                  }
                }
              }
            } catch (error) {
              // Error fetching fresh employee data
            }
          }
        }

        setLoading(false);
      } catch (error) {
        setLoading(false);
      }
    };

    loadInitialData();
  }, [dispatch, user]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // Handle caste category change
  const handleCasteCategoryChange = async (e) => {
    const categoryId = e.target.value;
    setFormData(prev => ({
      ...prev,
      caste_category_id: categoryId,
      caste_id: '' // Clear caste selection when category changes
    }));
    
    if (categoryId) {
      try {
        await dispatch(fetchCastesByCategory(categoryId));
      } catch (error) {
        // Error fetching castes by category
      }
    } else {
      try {
        await dispatch(fetchCastes());
      } catch (error) {
        // Error fetching all castes
      }
    }
  };

  // Handle location hierarchy changes
  const handleLokSabhaChange = async (e) => {
    const loksabhaId = e.target.value;
    setFormData(prev => ({
      ...prev,
      loksabha_id: loksabhaId,
      vidhansabha_id: '',
      block_id: '',
      panchayat_id: '',
      village_id: '',
      booth_id: ''
    }));
    
    if (loksabhaId) {
      try {
        await dispatch(fetchVidhanSabhasByLokSabha(loksabhaId));
      } catch (error) {
        // Error fetching vidhan sabhas
      }
    }
  };

  const handleVidhanSabhaChange = async (e) => {
    const vidhansabhaId = e.target.value;
    setFormData(prev => ({
      ...prev,
      vidhansabha_id: vidhansabhaId,
      block_id: '',
      panchayat_id: '',
      village_id: '',
      booth_id: ''
    }));
    
    if (vidhansabhaId) {
      try {
        await dispatch(fetchBlocksByVidhanSabha(vidhansabhaId));
      } catch (error) {
        // Error fetching blocks
      }
    }
  };

  const handleBlockChange = async (e) => {
    const blockId = e.target.value;
    setFormData(prev => ({
      ...prev,
      block_id: blockId,
      panchayat_id: '',
      village_id: '',
      booth_id: ''
    }));
    
    if (blockId) {
      try {
        await dispatch(fetchPanchayatsByBlock(blockId));
      } catch (error) {
        // Error fetching panchayats
      }
    }
  };

  const handlePanchayatChange = async (e) => {
    const panchayatId = e.target.value;
    setFormData(prev => ({
      ...prev,
      panchayat_id: panchayatId,
      village_id: '',
      booth_id: ''
    }));
    
    if (panchayatId) {
      try {
        await dispatch(fetchVillagesByPanchayat(panchayatId));
      } catch (error) {
        // Error fetching villages
      }
    }
  };

  const handleVillageChange = async (e) => {
    const villageId = e.target.value;
    setFormData(prev => ({
      ...prev,
      village_id: villageId,
      booth_id: ''
    }));
    
    if (villageId) {
      try {
        await dispatch(fetchBoothsByVillage(villageId));
      } catch (error) {
        // Error fetching booths
      }
    }
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    // Check if we're in edit mode
    const editingData = sessionStorage.getItem('editingRespondent');
    if (editingData) {
      // In edit mode, update the editing data with new basic details
      const respondentData = JSON.parse(editingData);
      const updatedData = { ...respondentData, ...formData };
      sessionStorage.setItem('editingRespondent', JSON.stringify(updatedData));
    } else {
      // Normal mode, store in session storage
      sessionStorage.setItem('surveyBasicDetails', JSON.stringify(formData));
    }
    
    // Navigate to survey form
    dispatch(setActiveScreen('survey-form'));
  };

  const handleBackToDashboard = () => {
    dispatch(setActiveScreen('employee-dashboard'));
  };

  if (loading) {
    return (
      <div className="component-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading form data...</p>
        </div>
      </div>
    );
  }

  const isEditMode = sessionStorage.getItem('editingRespondent') !== null;
  const editingData = isEditMode ? JSON.parse(sessionStorage.getItem('editingRespondent')) : null;

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>{isEditMode ? 'Edit Basic Details' : 'Basic Details Form'}</h1>
        <p>
          {isEditMode 
            ? `Editing information for ${editingData?.name || 'respondent'}`
            : 'Fill in the basic information of the respondent'
          }
        </p>
        {isEditMode && (
          <div className="edit-mode-indicator">
            <span className="edit-badge">✏️ Edit Mode</span>
          </div>
        )}
      </div>

      <div className="form-container">
        <form onSubmit={handleSubmit} className="basic-details-form">
          {/* Personal Information Section */}
          <div className="form-section">
            <h3>Personal Information</h3>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="name">Full Name *</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter full name"
                  className={errors.name ? 'error' : ''}
                />
                {errors.name && <span className="error-message">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="father_name">Father's Name</label>
                <input
                  id="father_name"
                  name="father_name"
                  type="text"
                  value={formData.father_name}
                  onChange={handleInputChange}
                  placeholder="Enter father's name"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="phone">Phone Number *</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="Enter phone number"
                  className={errors.phone ? 'error' : ''}
                />
                {errors.phone && <span className="error-message">{errors.phone}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Enter email address"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="gender">Gender</label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="date_of_birth">Date of Birth</label>
                <input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="age">Age</label>
                <input
                  id="age"
                  name="age"
                  type="number"
                  value={formData.age}
                  onChange={handleInputChange}
                  placeholder="Enter age"
                  min="0"
                  max="150"
                />
              </div>

              <div className="form-group">
                <label htmlFor="education_id">Education Level</label>
                <select
                  id="education_id"
                  name="education_id"
                  value={formData.education_id}
                  onChange={handleInputChange}
                >
                  <option value="">Select Education Level</option>
                  {educations.map(edu => (
                    <option key={edu.id} value={edu.id}>{edu.education_name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Caste Information Section */}
          <div className="form-section">
            <h3>Caste Information</h3>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="caste_category_id">Caste Category</label>
                <select
                  id="caste_category_id"
                  name="caste_category_id"
                  value={formData.caste_category_id}
                  onChange={handleCasteCategoryChange}
                >
                  <option value="">Select Caste Category</option>
                  {casteCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="caste_id">Caste</label>
                <select
                  id="caste_id"
                  name="caste_id"
                  value={formData.caste_id}
                  onChange={handleInputChange}
                  disabled={!formData.caste_category_id}
                >
                  <option value="">
                    {!formData.caste_category_id ? 'Select a category first' : 'Select Caste'}
                  </option>
                  {(castes || []).map(caste => (
                    <option key={caste.id} value={caste.id}>{caste.caste}</option>
                  ))}
                </select>
                {!formData.caste_category_id && (
                  <small style={{color: '#666', fontSize: '0.875rem', marginTop: '4px', display: 'block'}}>
                    Please select a caste category first to see available castes
                  </small>
                )}
              </div>
            </div>
          </div>

          {/* Location Information Section */}
          <div className="form-section">
            <h3>Location Information</h3>
            <div className="auto-fill-notice">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 12l2 2 4-4"/>
                <circle cx="12" cy="12" r="10"/>
              </svg>
              <span>Location information is automatically filled based on the logged-in employee's booth assignment</span>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="loksabha_id">Lok Sabha</label>
                <div className="auto-filled-field">
                  <span className="auto-filled-value">
                    {(() => {
                      // Try multiple sources for Lok Sabha name
                      const lokSabhaName = 
                        formAssignment?.lokSabha?.loksabha_name ||
                        formAssignment?.lokSabha?.name ||
                        user?.employee?.lokSabha?.loksabha_name ||
                        user?.employee?.lokSabha?.name ||
                        (lokSabhas.find(ls => ls.id == formData.loksabha_id)?.loksabha_name) ||
                        (lokSabhas.find(ls => ls.id == formData.loksabha_id)?.name);
                      
                      return lokSabhaName || (formData.loksabha_id ? `Lok Sabha ID: ${formData.loksabha_id}` : 'Not assigned');
                    })()}
                  </span>
                  <input type="hidden" name="loksabha_id" value={formData.loksabha_id} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="vidhansabha_id">Vidhan Sabha</label>
                <div className="auto-filled-field">
                  <span className="auto-filled-value">
                    {(() => {
                      // Try multiple sources for Vidhan Sabha name
                      const vidhanSabhaName = 
                        formAssignment?.vidhanSabha?.vidhansabha_name ||
                        formAssignment?.vidhanSabha?.name ||
                        user?.employee?.vidhanSabha?.vidhansabha_name ||
                        user?.employee?.vidhanSabha?.name ||
                        (vidhanSabhas.find(vs => vs.id == formData.vidhansabha_id)?.vidhansabha_name) ||
                        (vidhanSabhas.find(vs => vs.id == formData.vidhansabha_id)?.name);
                      
                      return vidhanSabhaName || (formData.vidhansabha_id ? `Vidhan Sabha ID: ${formData.vidhansabha_id}` : 'Not assigned');
                    })()}
                  </span>
                  <input type="hidden" name="vidhansabha_id" value={formData.vidhansabha_id} />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="block_id">Block</label>
                <div className="auto-filled-field">
                  <span className="auto-filled-value">
                    {(() => {
                      // Try multiple sources for Block name
                      const blockName = 
                        formAssignment?.block?.block_name ||
                        formAssignment?.block?.name ||
                        user?.employee?.block?.block_name ||
                        user?.employee?.block?.name ||
                        (blocks.find(b => b.id == formData.block_id)?.block_name) ||
                        (blocks.find(b => b.id == formData.block_id)?.name);
                      
                      return blockName || (formData.block_id ? `Block ID: ${formData.block_id}` : 'Not assigned');
                    })()}
                  </span>
                  <input type="hidden" name="block_id" value={formData.block_id} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="panchayat_id">Panchayat</label>
                <div className="auto-filled-field">
                  <span className="auto-filled-value">
                    {(() => {
                      // Try multiple sources for Panchayat name
                      const panchayatName = 
                        formAssignment?.panchayat?.panchayat_name ||
                        formAssignment?.panchayat?.name ||
                        user?.employee?.panchayat?.panchayat_name ||
                        user?.employee?.panchayat?.name ||
                        (panchayats.find(p => p.id == formData.panchayat_id)?.panchayat_name) ||
                        (panchayats.find(p => p.id == formData.panchayat_id)?.name);
                      
                      return panchayatName || (formData.panchayat_id ? `Panchayat ID: ${formData.panchayat_id}` : 'Not assigned');
                    })()}
                  </span>
                  <input type="hidden" name="panchayat_id" value={formData.panchayat_id} />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="village_id">Village</label>
                <div className="auto-filled-field">
                  <span className="auto-filled-value">
                    {(() => {
                      // Try multiple sources for Village name
                      const villageName = 
                        formAssignment?.village?.village_name ||
                        formAssignment?.village?.name ||
                        user?.employee?.village?.village_name ||
                        user?.employee?.village?.name ||
                        (villages.find(v => v.id == formData.village_id)?.village_name) ||
                        (villages.find(v => v.id == formData.village_id)?.name);
                      
                      return villageName || (formData.village_id ? `Village ID: ${formData.village_id}` : 'Not assigned');
                    })()}
                  </span>
                  <input type="hidden" name="village_id" value={formData.village_id} />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="booth_id">Booth</label>
                <div className="auto-filled-field">
                  <span className="auto-filled-value">
                    {(() => {
                      // Try multiple sources for Booth name
                      const boothName = 
                        formAssignment?.booth?.booth_name ||
                        formAssignment?.booth?.name ||
                        user?.employee?.booth?.booth_name ||
                        user?.employee?.booth?.name ||
                        (booths.find(b => b.id == formData.booth_id)?.booth_name) ||
                        (booths.find(b => b.id == formData.booth_id)?.name);
                      
                      return boothName || (formData.booth_id ? `Booth ID: ${formData.booth_id}` : 'Not assigned');
                    })()}
                  </span>
                  <input type="hidden" name="booth_id" value={formData.booth_id} />
                </div>
              </div>
            </div>
          </div>

          {/* Additional Information Section */}
          <div className="form-section">
            <h3>Additional Information</h3>
            
            <div className="form-group">
              <label htmlFor="address">Address *</label>
              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="Enter complete address"
                rows="3"
                className={errors.address ? 'error' : ''}
              />
              {errors.address && <span className="error-message">{errors.address}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="notes">Notes</label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleInputChange}
                placeholder="Any additional notes or comments"
                rows="2"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="form-actions">
            <button type="button" onClick={handleBackToDashboard} className="btn btn-secondary">
              Back to Dashboard
            </button>
            <button type="submit" className="btn btn-primary">
              Continue to Survey
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SurveyBasicDetails;
