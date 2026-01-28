import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveScreen } from '../../store/slices/uiSlice';
import { fetchForms, fetchFormById } from '../../store/slices/formSlice';
import { fetchFormAssigns } from '../../store/slices/formAssignSlice';
import { fetchEmployeeById } from '../../store/slices/employeeSlice';
import { createRespondent, updateRespondent } from '../../store/slices/respondentSlice';
import './css/SurveyForm.css';

// Helper function to convert array responses back to object format
const normalizeFormResponses = (responses, formData = null) => {
  if (!responses || typeof responses !== 'object') {
    return responses;
  }
  
  // If it's already an object with numeric keys, return as is
  if (!Array.isArray(responses)) {
    return responses;
  }
  
  // If it's an array, convert it back to object using form questions
  if (!formData || !formData.questions) {
    return responses;
  }
  
  // Sort questions by question_order to ensure correct mapping
  const sortedQuestions = [...formData.questions].sort((a, b) => a.question_order - b.question_order);
  
  const converted = {};
  responses.forEach((response, index) => {
    if (sortedQuestions[index]) {
      const question = sortedQuestions[index];
      converted[question.id] = response;
    }
  });
  return converted;
};

const SurveyForm = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: formAssigns = [] } = useSelector((state) => state.formAssign || {});
  const { loading: respondentLoading } = useSelector((state) => state.respondents || {});

  const [basicDetails, setBasicDetails] = useState(null);
  const [selectedForm, setSelectedForm] = useState(null);
  const [editingRespondent, setEditingRespondent] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  
  const [formResponses, setFormResponses] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [responsesLoaded, setResponsesLoaded] = useState(false);


  // Ensure form responses are pre-filled when both form and editing data are available
  useEffect(() => {
    if (isEditMode && editingRespondent && selectedForm && editingRespondent.form_responses) {
      let responses = editingRespondent.form_responses;
      
      // Normalize form responses to ensure correct format
      responses = normalizeFormResponses(responses, selectedForm);
      
      setFormResponses(responses);
      setResponsesLoaded(true);
    }
  }, [isEditMode, editingRespondent, selectedForm]);

  // Load basic details from session and available forms
  useEffect(() => {
    const loadData = async () => {
      try {
        // Check if we're in edit mode
        const editingData = sessionStorage.getItem('editingRespondent');
        if (editingData) {
          const respondentData = JSON.parse(editingData);
          setEditingRespondent(respondentData);
          setIsEditMode(true);
          setBasicDetails(respondentData);
          
          // Load the form that was used first
          try {
            const formData = await dispatch(fetchFormById(respondentData.form_id)).unwrap();
            setSelectedForm(formData);
            
            // Pre-fill form responses after form is loaded
            if (respondentData.form_responses) {
              let responses = respondentData.form_responses;
              
              // Normalize form responses to ensure correct format
              responses = normalizeFormResponses(responses, formData);
              
              setFormResponses(responses);
              setResponsesLoaded(true);
            }
          } catch (error) {
            // Handle error silently
          }
          
          setLoading(false);
          return;
        }
        
        // Get basic details from session (normal mode)
        const storedDetails = sessionStorage.getItem('surveyBasicDetails');
        if (!storedDetails) {
          // Redirect back to basic details if no data found
          dispatch(setActiveScreen('survey-basic-details'));
          return;
        }
        
               // Clear any leftover form responses from previous edit sessions
               setFormResponses({});
               setResponsesLoaded(true);
        
        setBasicDetails(JSON.parse(storedDetails));
        
        // Get employee data to find booth assignment
        let employee = user?.employee || null;
        if (!employee && user?.employee_id) {
          try {
            employee = await dispatch(fetchEmployeeById(user.employee_id)).unwrap();
          } catch (e) {
            employee = null;
          }
        }

        const boothId = employee?.booth_id || null;
        
        if (!boothId) {
          setLoading(false);
          return;
        }

        // Load forms assigned to this booth
        await dispatch(fetchFormAssigns({ booth_id: boothId, per_page: 100 }));
        setLoading(false);
      } catch (error) {
        setLoading(false);
      }
    };

    loadData();
  }, [dispatch, user]);

  // Handle form selection
  const handleFormSelect = async (formAssign) => {
    try {
      // Store form assignment data in session storage for location auto-fill
      const assignmentData = {
        loksabha_id: formAssign.loksabha_id,
        vidhansabha_id: formAssign.vidhansabha_id,
        block_id: formAssign.block_id,
        panchayat_id: formAssign.panchayat_id,
        village_id: formAssign.village_id,
        booth_id: formAssign.booth_id,
        lokSabha: formAssign.lokSabha,
        vidhanSabha: formAssign.vidhanSabha,
        block: formAssign.block,
        panchayat: formAssign.panchayat,
        village: formAssign.village,
        booth: formAssign.booth,
      };
      
      sessionStorage.setItem('surveyFormAssignment', JSON.stringify(assignmentData));
      
      // Check if form data is already available in the formAssign
      if (formAssign.form && formAssign.form.questions) {
        setSelectedForm(formAssign.form);
        setFormResponses({});
        setErrors({});
      } else {
        // Fetch the actual form data with questions
        const formData = await dispatch(fetchFormById(formAssign.form_id)).unwrap();
        setSelectedForm(formData);
        setFormResponses({});
        setErrors({});
      }
    } catch (error) {
      setErrors({ form: 'Failed to load form details' });
    }
  };

  // Handle question response changes
  const handleResponseChange = (questionId, value) => {
    setFormResponses(prev => ({
      ...prev,
      [questionId]: value
    }));
    
    // Clear error when user responds
    if (errors[questionId]) {
      setErrors(prev => ({
        ...prev,
        [questionId]: ''
      }));
    }
  };

  // Validate form responses
  const validateResponses = () => {
    const newErrors = {};
    
    if (!selectedForm) {
      newErrors.form = 'Please select a survey form';
      return false;
    }

    // Check required questions
    selectedForm.questions?.forEach(question => {
      if (question.is_required) {
        const response = formResponses[question.id];
        if (!response || (typeof response === 'string' && !response.trim())) {
          newErrors[question.id] = 'This question is required';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateResponses()) {
      return;
    }

    setSubmitting(true);
    
    try {
      // Prepare respondent data
      const respondentData = {
        name: basicDetails.name,
        father_name: basicDetails.father_name,
        phone: basicDetails.phone,
        email: basicDetails.email,
        gender: basicDetails.gender,
        date_of_birth: basicDetails.date_of_birth,
        age: basicDetails.age,
        address: basicDetails.address,
        caste_category_id: basicDetails.caste_category_id,
        caste_id: basicDetails.caste_id,
        education_id: basicDetails.education_id,
        loksabha_id: basicDetails.loksabha_id,
        vidhansabha_id: basicDetails.vidhansabha_id,
        block_id: basicDetails.block_id,
        panchayat_id: basicDetails.panchayat_id,
        village_id: basicDetails.village_id,
        booth_id: basicDetails.booth_id,
        form_id: selectedForm.id,
        form_responses: formResponses,
        employee_id: user.employee_id,
        notes: basicDetails.notes
      };

      let respondent;
      if (isEditMode && editingRespondent) {
        // Update existing respondent
        respondent = await dispatch(updateRespondent({ 
          id: editingRespondent.id, 
          data: respondentData 
        })).unwrap();
      } else {
        // Create new respondent
        respondent = await dispatch(createRespondent(respondentData)).unwrap();
      }

      // Clear session storage
      sessionStorage.removeItem('surveyBasicDetails');
      sessionStorage.removeItem('editingRespondent');

      // Show success message and redirect
      alert(isEditMode ? 'Survey updated successfully!' : 'Survey completed successfully!');
      dispatch(setActiveScreen('employee-responses'));

    } catch (error) {
      alert('Failed to submit survey. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToBasicDetails = () => {
    dispatch(setActiveScreen('survey-basic-details'));
  };

  const handleBackToDashboard = () => {
    sessionStorage.removeItem('surveyBasicDetails');
    dispatch(setActiveScreen('employee-dashboard'));
  };

  if (loading) {
    return (
      <div className="component-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading survey forms...</p>
        </div>
      </div>
    );
  }

  // In edit mode, wait for responses to be loaded before rendering form
  if (isEditMode && !responsesLoaded) {
    return (
      <div className="component-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading survey responses...</p>
        </div>
      </div>
    );
  }

  if (!basicDetails) {
    return (
      <div className="component-container">
        <div className="error-container">
          <h2>No Basic Details Found</h2>
          <p>Please fill in the basic details first.</p>
          <button onClick={handleBackToBasicDetails} className="btn btn-primary">
            Go to Basic Details
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>Survey Form</h1>
        <p>Complete the survey for: <strong>{basicDetails.name}</strong></p>
      </div>

      <div className="survey-container">
        {!selectedForm ? (
          // Form Selection
          <div className="form-selection">
            <h2>Select a Survey Form</h2>
            {formAssigns.length === 0 ? (
              <div className="no-forms">
                <p>No survey forms assigned to your booth.</p>
                <p>Please contact your supervisor to get forms assigned to your booth.</p>
                <button onClick={handleBackToDashboard} className="btn btn-secondary">
                  Back to Dashboard
                </button>
              </div>
            ) : (
              <div className="forms-grid">
                {formAssigns.map(formAssign => (
                  <div key={formAssign.id} className="form-card" onClick={() => handleFormSelect(formAssign)}>
                    <h3>{formAssign.form?.name || 'Loading...'}</h3>
                    <p>{formAssign.form?.questions?.length || 0} questions</p>
                    <div className="form-meta">
                      <span className="form-date">
                        Assigned: {new Date(formAssign.created_at).toLocaleDateString()}
                      </span>
                      <span className="form-booth">
                        Booth: {formAssign.booth?.booth_name || formAssign.booth?.name || 'N/A'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {errors.form && <div className="error-message">{errors.form}</div>}
            
            <div className="form-actions">
              <button onClick={handleBackToBasicDetails} className="btn btn-secondary">
                Back to Basic Details
              </button>
            </div>
          </div>
        ) : (
          // Survey Questions
          <form onSubmit={handleSubmit} className="survey-form">
            <div className="form-header">
              <h2>{selectedForm.name}</h2>
              {isEditMode && (
                <div className="edit-mode-indicator">
                  <span className="edit-badge">✏️ Editing Survey Response</span>
                  <small>Respondent: {editingRespondent?.name}</small>
                </div>
              )}
              <div className="form-header-buttons">
                {!isEditMode && (
                  <button 
                    type="button" 
                    onClick={handleBackToBasicDetails}
                    className="btn btn-primary"
                  >
                    Fill Basic Details First
                  </button>
                )}
                {!isEditMode && (
                  <button 
                    type="button" 
                    onClick={() => setSelectedForm(null)}
                    className="btn btn-outline"
                  >
                    Change Form
                  </button>
                )}
                {isEditMode && (
                  <button 
                    type="button" 
                    onClick={() => {
                      sessionStorage.removeItem('editingRespondent');
                      dispatch(setActiveScreen('employee-responses'));
                    }}
                    className="btn btn-outline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </div>

            <div className="questions-container">
              {selectedForm.questions?.map((question, index) => {
                return (
                  <div key={question.id} className="question-group">
                    <label className="question-label">
                      {index + 1}. {question.question_text}
                      {question.is_required && <span className="required">*</span>}
                    </label>
                    
                    {question.placeholder_text && (
                      <p className="question-placeholder">{question.placeholder_text}</p>
                    )}

                  {question.question_type === 'text' && (
                    <input
                      type="text"
                      value={formResponses[question.id] || ''}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      placeholder={question.placeholder_text || 'Enter your answer'}
                      className={errors[question.id] ? 'error' : ''}
                    />
                  )}

                  {question.question_type === 'textarea' && (
                    <textarea
                      value={formResponses[question.id] || ''}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      placeholder={question.placeholder_text || 'Enter your answer'}
                      rows="4"
                      className={errors[question.id] ? 'error' : ''}
                    />
                  )}

                  {question.question_type === 'single_choice' && (
                    <div className="radio-group">
                      {question.options?.map(option => (
                        <label key={option.id} className="radio-option">
                          <input
                            type="radio"
                            name={`question_${question.id}`}
                            value={option.option_text}
                            checked={formResponses[question.id] === option.option_text}
                            onChange={(e) => handleResponseChange(question.id, e.target.value)}
                          />
                          <span>{option.option_text}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {question.question_type === 'multiple_choice' && (
                    <div className="checkbox-group">
                      {question.options?.map(option => {
                        const currentResponse = formResponses[question.id];
                        const isChecked = Array.isArray(currentResponse) && currentResponse.includes(option.option_text);
                        
                        
                        return (
                          <label key={option.id} className="checkbox-option">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                const currentValues = formResponses[question.id] || [];
                                let newValues;
                                if (e.target.checked) {
                                  newValues = [...currentValues, option.option_text];
                                } else {
                                  newValues = currentValues.filter(val => val !== option.option_text);
                                }
                                handleResponseChange(question.id, newValues);
                              }}
                            />
                            <span>{option.option_text}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {question.question_type === 'number' && (
                    <input
                      type="number"
                      value={formResponses[question.id] || ''}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      placeholder={question.placeholder_text || 'Enter a number'}
                      className={errors[question.id] ? 'error' : ''}
                    />
                  )}

                  {question.question_type === 'date' && (
                    <input
                      type="date"
                      value={formResponses[question.id] || ''}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      className={errors[question.id] ? 'error' : ''}
                    />
                  )}

                  {/* Fallback for unknown question types */}
                  {!['text', 'textarea', 'single_choice', 'multiple_choice', 'number', 'date'].includes(question.question_type) && (
                    <textarea
                      placeholder="Enter your answer here"
                      value={formResponses[question.id] || ''}
                      onChange={(e) => handleResponseChange(question.id, e.target.value)}
                      style={{ width: '100%', padding: '10px', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                      rows="4"
                      className={errors[question.id] ? 'error' : ''}
                    />
                  )}

                  {errors[question.id] && (
                    <div className="error-message">{errors[question.id]}</div>
                  )}
                </div>
                );
              })}
            </div>

            <div className="form-actions">
              <button type="button" onClick={handleBackToBasicDetails} className="btn btn-secondary">
                Back to Basic Details
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={submitting}
              >
                {submitting ? (isEditMode ? 'Updating...' : 'Submitting...') : (isEditMode ? 'Update Survey' : 'Submit Survey')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default SurveyForm;
