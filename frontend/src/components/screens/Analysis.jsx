import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getAuthHeaders, getApiUrl } from '../../config/api';
import PieChart from '../charts/PieChart';
import './css/Analysis.css';

const Analysis = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  
  // State for analysis data
  const [analysisInfo, setAnalysisInfo] = useState(null);
  const [selectedLoksabha, setSelectedLoksabha] = useState('');
  const [selectedVidhansabha, setSelectedVidhansabha] = useState('');
  const [selectedBlock, setSelectedBlock] = useState('');
  const [selectedPanchayat, setSelectedPanchayat] = useState('');
  const [selectedVillage, setSelectedVillage] = useState('');
  const [selectedBooth, setSelectedBooth] = useState('');
  
  // State for hierarchical data
  const [vidhansabhas, setVidhansabhas] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [panchayats, setPanchayats] = useState([]);
  const [villages, setVillages] = useState([]);
  const [booths, setBooths] = useState([]);
  const [forms, setForms] = useState([]);
  
  // State for analysis
  const [selectedForm, setSelectedForm] = useState('');
  const [selectedQuestion, setSelectedQuestion] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [questions, setQuestions] = useState([]);
  const [questionOptions, setQuestionOptions] = useState([]);
  const [analysisType, setAnalysisType] = useState('all');
  const [dynamicFilters, setDynamicFilters] = useState({});
  const [analysisData, setAnalysisData] = useState(null);
  const [loading, setLoading] = useState(false);
  
  // Load initial analysis info
  useEffect(() => {
    loadAnalysisInfo();
  }, []);
  
  const loadAnalysisInfo = async () => {
    try {
      const response = await fetch(getApiUrl('/api/analysis/info'), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setAnalysisInfo(data);
      }
    } catch (error) {
      // Error loading analysis info
    }
  };
  
  // Load hierarchical data when parent selection changes
  useEffect(() => {
    if (selectedLoksabha) {
      loadVidhansabhas(selectedLoksabha);
      setSelectedVidhansabha('');
      setSelectedBlock('');
      setSelectedPanchayat('');
      setSelectedVillage('');
      setSelectedBooth('');
    }
  }, [selectedLoksabha]);
  
  useEffect(() => {
    if (selectedVidhansabha) {
      loadBlocks(selectedVidhansabha);
      setSelectedBlock('');
      setSelectedPanchayat('');
      setSelectedVillage('');
      setSelectedBooth('');
    }
  }, [selectedVidhansabha]);
  
  useEffect(() => {
    if (selectedBlock) {
      loadPanchayats(selectedBlock);
      setSelectedPanchayat('');
      setSelectedVillage('');
      setSelectedBooth('');
    }
  }, [selectedBlock]);
  
  useEffect(() => {
    if (selectedPanchayat) {
      loadVillages(selectedPanchayat);
      setSelectedVillage('');
      setSelectedBooth('');
    }
  }, [selectedPanchayat]);
  
  useEffect(() => {
    if (selectedVillage) {
      loadBooths(selectedVillage);
      setSelectedBooth('');
    }
  }, [selectedVillage]);
  
  // Load forms when location is selected
  useEffect(() => {
    if (selectedBooth || selectedVillage || selectedPanchayat || selectedBlock || selectedVidhansabha || selectedLoksabha) {
      loadForms();
    }
  }, [selectedLoksabha, selectedVidhansabha, selectedBlock, selectedPanchayat, selectedVillage, selectedBooth]);
  
  // Load questions when form is selected and auto-select first question
  useEffect(() => {
    if (selectedForm) {
      loadQuestions(selectedForm);
      setAnalysisData(null); // Clear previous analysis
      setSelectedQuestion('');
      setSelectedAnswer('');
      setQuestionOptions([]);
    }
  }, [selectedForm]);

  // Auto-run analysis when form is selected (shows all questions)
  useEffect(() => {
    if (selectedForm && questions.length > 0 && !selectedQuestion) {
      // Run analysis for all questions when form is selected
      const timer = setTimeout(() => {
        runAnalysisForAllQuestions();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [selectedForm, questions, analysisType, selectedLoksabha, selectedVidhansabha, selectedBlock, selectedPanchayat, selectedVillage, selectedBooth]);

  // Auto-run analysis when specific question is selected
  useEffect(() => {
    if (selectedForm && selectedQuestion && questions.length > 0) {
      // populate options dropdown for the selected question (if any)
      const q = questions.find(q => q.id.toString() === selectedQuestion);
      const opts = Array.isArray(q?.options) ? q.options.map(o => o.option_text || o) : [];
      setQuestionOptions(opts);
      // reset selected answer when question changes
      setSelectedAnswer('');
      // Run analysis for specific question
      const timer = setTimeout(() => {
        runAnalysis();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [selectedQuestion, analysisType, selectedLoksabha, selectedVidhansabha, selectedBlock, selectedPanchayat, selectedVillage, selectedBooth]);

  // Auto-run analysis when analysis type changes (if form and question are already selected)
  useEffect(() => {
    if (!selectedForm || questions.length === 0) return;

    // When no question is selected, show overall analysis across all questions
    if (!selectedQuestion) {
      const timerAll = setTimeout(() => runAnalysisForAllQuestions(), 100);
      return () => clearTimeout(timerAll);
    }

    // If switching to segmented analysis and no answer selected yet, default to first option
    if (analysisType !== 'all' && !selectedAnswer && questionOptions.length > 0) {
      setSelectedAnswer(typeof questionOptions[0] === 'string' ? questionOptions[0] : (questionOptions[0]?.option_text || ''));
      return;
    }

    const timer = setTimeout(() => {
      runAnalysis();
    }, 100);
    return () => clearTimeout(timer);
  }, [analysisType]);

  // Re-run when selected answer changes
  useEffect(() => {
    if (!selectedForm || !selectedQuestion) return;
    // Only re-run for segmented analysis
    if (analysisType === 'all') return;
    const timer = setTimeout(() => runAnalysis(), 100);
    return () => clearTimeout(timer);
  }, [selectedAnswer]);
  
  const loadVidhansabhas = async (loksabhaId) => {
    try {
      const response = await fetch(getApiUrl(`/api/analysis/location-hierarchy?type=vidhansabha&parent_id=${loksabhaId}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setVidhansabhas(data.data);
      }
    } catch (error) {
      // Error loading vidhansabhas
    }
  };
  
  const loadBlocks = async (vidhansabhaId) => {
    try {
      const response = await fetch(getApiUrl(`/api/analysis/location-hierarchy?type=block&parent_id=${vidhansabhaId}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setBlocks(data.data);
      }
    } catch (error) {
      // Error loading blocks
    }
  };
  
  const loadPanchayats = async (blockId) => {
    try {
      const response = await fetch(getApiUrl(`/api/analysis/location-hierarchy?type=panchayat&parent_id=${blockId}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setPanchayats(data.data);
      }
    } catch (error) {
      // Error loading panchayats
    }
  };
  
  const loadVillages = async (panchayatId) => {
    try {
      const response = await fetch(getApiUrl(`/api/analysis/location-hierarchy?type=village&parent_id=${panchayatId}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setVillages(data.data);
      }
    } catch (error) {
      // Error loading villages
    }
  };
  
  const loadBooths = async (villageId) => {
    try {
      const response = await fetch(getApiUrl(`/api/analysis/location-hierarchy?type=booth&parent_id=${villageId}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setBooths(data.data);
      }
    } catch (error) {
      // Error loading booths
    }
  };
  
  const loadForms = async () => {
    try {
      const params = new URLSearchParams();
      if (selectedLoksabha) params.append('loksabha_id', selectedLoksabha);
      if (selectedVidhansabha) params.append('vidhansabha_id', selectedVidhansabha);
      if (selectedBlock) params.append('block_id', selectedBlock);
      if (selectedPanchayat) params.append('panchayat_id', selectedPanchayat);
      if (selectedVillage) params.append('village_id', selectedVillage);
      if (selectedBooth) params.append('booth_id', selectedBooth);
      
      const response = await fetch(getApiUrl(`/api/analysis/location-forms?${params.toString()}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setForms(data.forms);
      }
    } catch (error) {
      // Error loading forms
    }
  };
  
  const loadQuestions = async (formId) => {
    try {
      const response = await fetch(getApiUrl(`/api/analysis/form-questions?form_id=${formId}`), {
        headers: getAuthHeaders(user.token)
      });
      
      if (response.ok) {
        const data = await response.json();
        setQuestions(data.questions);
      }
    } catch (error) {
      // Error loading questions
    }
  };
  
  const runAnalysis = async () => {
    if (!selectedForm || !selectedQuestion) {
      alert('Please select a form and question');
      return;
    }
    
    setLoading(true);
    
    try {
      const params = {
        form_id: selectedForm,
        question_id: selectedQuestion,
        type: analysisType,
        answer: selectedAnswer || null,
        loksabha_id: selectedLoksabha || null,
        vidhansabha_id: selectedVidhansabha || null,
        block_id: selectedBlock || null,
        panchayat_id: selectedPanchayat || null,
        village_id: selectedVillage || null,
        booth_id: selectedBooth || null,
      };
      
      // Remove null values
      Object.keys(params).forEach(key => {
        if (params[key] === null) {
          delete params[key];
        }
      });
      
      const response = await fetch(getApiUrl('/api/analysis/analyze'), {
        method: 'POST',
        headers: {
          ...getAuthHeaders(user.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });
      
      if (response.ok) {
        const data = await response.json();
        setAnalysisData(data);
      } else {
        alert('Failed to run analysis');
      }
    } catch (error) {
      alert('Failed to run analysis');
    } finally {
      setLoading(false);
    }
  };

  const runAnalysisForAllQuestions = async () => {
    if (!selectedForm || questions.length === 0) {
      return;
    }
    
    setLoading(true);
    
    try {
      // Run analysis for all questions and combine results
      const allAnalyses = await Promise.all(
        questions.map(async (question) => {
          const params = {
            form_id: selectedForm,
            question_id: question.id,
            type: analysisType,
            loksabha_id: selectedLoksabha || null,
            vidhansabha_id: selectedVidhansabha || null,
            block_id: selectedBlock || null,
            panchayat_id: selectedPanchayat || null,
            village_id: selectedVillage || null,
            booth_id: selectedBooth || null,
          };

          // Remove null values
          Object.keys(params).forEach(key => {
            if (params[key] === null) {
              delete params[key];
            }
          });
          
          const response = await fetch(getApiUrl('/api/analysis/analyze'), {
            method: 'POST',
            headers: {
              ...getAuthHeaders(user.token),
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(params),
          });
          
          if (response.ok) {
            const data = await response.json();
            return {
              question: question,
              analysis: data
            };
          }
          return null;
        })
      );

      // Filter out failed analyses
      const successfulAnalyses = allAnalyses.filter(analysis => analysis !== null);
      
      if (successfulAnalyses.length > 0) {
        setAnalysisData({
          type: 'all_questions',
          questions: successfulAnalyses,
          total_questions: successfulAnalyses.length,
          total_responses: successfulAnalyses[0]?.analysis?.total_responses || 0
        });
      }
    } catch (error) {
      alert('Failed to analyze questions');
    } finally {
      setLoading(false);
    }
  };
  
  const downloadBase64 = (base64, mime, filename) => {
    try {
      const byteChars = atob(base64);
      const byteNumbers = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
      const blob = new Blob([new Uint8Array(byteNumbers)], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (_) {
      // fallback: open in new window
      window.open(`data:${mime};base64,${base64}`);
    }
  };

  const exportData = async (exportType, format = 'excel') => {
    if (!selectedForm || !selectedQuestion) {
      alert('Please select a form and question first');
      return;
    }
    
    try {
      const params = {
        form_id: selectedForm,
        question_id: selectedQuestion,
        loksabha_id: selectedLoksabha || null,
        vidhansabha_id: selectedVidhansabha || null,
        block_id: selectedBlock || null,
        panchayat_id: selectedPanchayat || null,
        village_id: selectedVillage || null,
        booth_id: selectedBooth || null,
        format,
      };
      
      Object.keys(params).forEach(key => {
        if (params[key] === null) delete params[key];
      });
      
      const response = await fetch(getApiUrl(`/api/export/${exportType}`), {
        method: 'POST',
        headers: {
          ...getAuthHeaders(user.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.file && data.content_type && data.filename) {
          downloadBase64(data.file, data.content_type, data.filename);
        } else {
          alert(`Export completed: ${data.filename || 'file'}`);
        }
      } else {
        alert('Failed to export data');
      }
    } catch (error) {
      alert('Failed to export data');
    }
  };

  // Export the currently displayed result to Excel with respondent details
  const exportCurrentResult = async () => {
    if (!selectedForm) {
      alert('Please select a form first');
      return;
    }

    // Decide export type based on current analysisType and selections
    let exportType = 'user-responses';
    const format = 'excel';

    if (analysisType === 'age') exportType = 'age-wise';
    else if (analysisType === 'gender') exportType = 'gender-wise';
    else if (analysisType === 'caste') exportType = 'caste-wise';
    else if (analysisType === 'education') exportType = 'education-wise';
    else if (analysisType === 'all') {
      // If a specific question + answer chosen, export those respondents only
      if (selectedQuestion && selectedAnswer) exportType = 'question-answer-wise';
      else exportType = 'user-responses';
    }

    // Build params shared with exportData()
    const params = {
      form_id: selectedForm,
      question_id: selectedQuestion || null,
      answer: selectedAnswer || null,
      loksabha_id: selectedLoksabha || null,
      vidhansabha_id: selectedVidhansabha || null,
      block_id: selectedBlock || null,
      panchayat_id: selectedPanchayat || null,
      village_id: selectedVillage || null,
      booth_id: selectedBooth || null,
      format,
    };

    // Remove nulls
    Object.keys(params).forEach((k) => params[k] === null && delete params[k]);

    try {
      const response = await fetch(getApiUrl(`/api/export/${exportType}`), {
        method: 'POST',
        headers: {
          ...getAuthHeaders(user.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.file && data.content_type && data.filename) {
          downloadBase64(data.file, data.content_type, data.filename);
        } else {
          alert('Export complete');
        }
      } else {
        alert('Failed to export');
      }
    } catch (_) {
      alert('Failed to export');
    }
  };
  
  return (
    <div className="analysis-container">
      <div className="analysis-header">
        <h1>📊 Survey Analysis System</h1>
        <p>Comprehensive analysis and reporting tools for survey data</p>
      </div>
      
      <div className="analysis-content">
        {/* Location Selection */}
        <div className="location-selection">
          <h2>📍 Location Selection</h2>
          <div className="location-filters">
            <div className="filter-group">
              <label>Lok Sabha</label>
              <select 
                value={selectedLoksabha} 
                onChange={(e) => setSelectedLoksabha(e.target.value)}
              >
                <option value="">Select Lok Sabha</option>
                {analysisInfo?.loksabhas?.map(loksabha => (
                  <option key={loksabha.id} value={loksabha.id}>
                    {loksabha.loksabha_name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="filter-group">
              <label>Vidhan Sabha</label>
              <select 
                value={selectedVidhansabha} 
                onChange={(e) => setSelectedVidhansabha(e.target.value)}
                disabled={!selectedLoksabha}
              >
                <option value="">Select Vidhan Sabha</option>
                {vidhansabhas.map(vidhansabha => (
                  <option key={vidhansabha.id} value={vidhansabha.id}>
                    {vidhansabha.vidhansabha_name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="filter-group">
              <label>Block</label>
              <select 
                value={selectedBlock} 
                onChange={(e) => setSelectedBlock(e.target.value)}
                disabled={!selectedVidhansabha}
              >
                <option value="">Select Block</option>
                {blocks.map(block => (
                  <option key={block.id} value={block.id}>
                    {block.block_name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="filter-group">
              <label>Panchayat</label>
              <select 
                value={selectedPanchayat} 
                onChange={(e) => setSelectedPanchayat(e.target.value)}
                disabled={!selectedBlock}
              >
                <option value="">Select Panchayat</option>
                {panchayats.map(panchayat => (
                  <option key={panchayat.id} value={panchayat.id}>
                    {panchayat.panchayat_name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="filter-group">
              <label>Village</label>
              <select 
                value={selectedVillage} 
                onChange={(e) => setSelectedVillage(e.target.value)}
                disabled={!selectedPanchayat}
              >
                <option value="">Select Village</option>
                {villages.map(village => (
                  <option key={village.id} value={village.id}>
                    {village.village_name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="filter-group">
              <label>Booth</label>
              <select 
                value={selectedBooth} 
                onChange={(e) => setSelectedBooth(e.target.value)}
                disabled={!selectedVillage}
              >
                <option value="">Select Booth</option>
                {booths.map(booth => (
                  <option key={booth.id} value={booth.id}>
                    {booth.booth_name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        
        {/* Form and Question Selection */}
        <div className="form-selection">
          <h2>📝 Form & Question Selection</h2>
          <div className="form-filters">
            <div className="filter-group">
              <label>Form</label>
              <select 
                value={selectedForm} 
                onChange={(e) => setSelectedForm(e.target.value)}
                disabled={forms.length === 0}
              >
                <option value="">Select Form</option>
                {forms.map(form => (
                  <option key={form.id} value={form.id}>
                    {form.name}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="filter-group">
              <label>Question (Optional)</label>
              <select 
                value={selectedQuestion} 
                onChange={(e) => setSelectedQuestion(e.target.value)}
                disabled={!selectedForm}
                title="Leave empty to see all questions, or select specific question for detailed analysis."
              >
                <option value="">All Questions (Form Overview)</option>
                {questions.map(question => (
                  <option key={question.id} value={question.id}>
                    {question.question_text}
                  </option>
                ))}
              </select>
              {selectedQuestion && questions.length > 0 && (
                <small className="selected-note">
                  📋 Selected: {questions.find(q => q.id.toString() === selectedQuestion)?.question_text}
                </small>
              )}
              {!selectedQuestion && selectedForm && (
                <small className="all-questions-note">
                  📊 Showing analysis for all questions in this form
                </small>
              )}
            </div>

            {selectedQuestion && questionOptions.length > 0 && (
              <div className="filter-group">
                <label>
                  Answer Option {analysisType !== 'all' ? '(Required for Age/Gender/Caste/Education)' : '(Optional)'}
                </label>
                <select
                  value={selectedAnswer}
                  onChange={(e) => setSelectedAnswer(e.target.value)}
                >
                  <option value="">All Options</option>
                  {questionOptions.map((opt, idx) => (
                    <option key={idx} value={typeof opt === 'string' ? opt : (opt?.option_text || '')}>
                      {typeof opt === 'string' ? opt : (opt?.option_text || '')}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            <div className="filter-group">
              <label>Analysis Type</label>
              <select 
                value={analysisType} 
                onChange={(e) => setAnalysisType(e.target.value)}
              >
                <option value="all">Overall Analysis</option>
                <option value="gender">Gender-wise Analysis</option>
                <option value="age">Age-wise Analysis</option>
                <option value="caste">Caste-wise Analysis</option>
                <option value="education">Education-wise Analysis</option>
              </select>
            </div>

            {/* No extra dynamic sub-filters in the original version */}
          </div>
          
          <div className="analysis-actions">
            <div className="auto-analysis-info">
              <span className="info-text">
                📊 Analysis runs automatically when you select a form
              </span>
              {loading && <span className="loading-text">Analyzing...</span>}
            </div>
            <button 
              className="btn btn-secondary btn-sm"
              onClick={runAnalysis}
              disabled={loading || !selectedForm || !selectedQuestion}
              title="Manually refresh analysis"
            >
              🔄 Refresh Analysis
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={exportCurrentResult}
              disabled={loading || !selectedForm}
              title="Export current result (with respondent details)"
            >
              ⬇️ Export Excel
            </button>
          </div>
        </div>
        
        {/* Analysis Results */}
        {analysisData && (
          <div className="analysis-results">
            <h2>📈 Analysis Results</h2>
            
            <div className="results-summary">
              <div className="summary-card">
                <h3>Total Responses</h3>
                <div className="summary-number">{analysisData.total_responses}</div>
              </div>
              
              {analysisData.location_info && (
                <div className="summary-card">
                  <h3>Location</h3>
                  <div className="summary-text">
                    {Object.values(analysisData.location_info).filter(Boolean).join(' > ')}
                  </div>
                </div>
              )}
            </div>
            
            {/* Display results based on analysis type */}
            {analysisType === 'all' && analysisData && (
              <>
                {/* Single Question Analysis */}
                {analysisData.answers && (
                  <div className="results-chart">
                    <div className="chart-section">
                      <h3>Answer Distribution - {analysisData.question}</h3>
                      <PieChart 
                        data={analysisData.answers} 
                        title="Response Distribution"
                        height={350}
                      />
                    </div>
                    <div className="chart-stats">
                      <h4>Response Statistics</h4>
                      <div className="stats-grid">
                        {analysisData.answers.map((answer, index) => (
                          <div key={index} className="stat-item">
                            <div className="stat-label">{answer.option}</div>
                            <div className="stat-value">
                              {answer.count} ({answer.percentage}%)
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* All Questions Analysis */}
                {analysisData.type === 'all_questions' && analysisData.questions && (
                  <div className="all-questions-analysis">
                    <h3>📊 Complete Form Analysis - All Questions</h3>
                    <div className="questions-grid">
                      {analysisData.questions.map((questionData, index) => (
                        <div key={index} className="question-analysis-card">
                          <div className="question-header">
                            <h4>Q{index + 1}: {questionData.question.question_text}</h4>
                            <div className="question-type-badge">
                              {questionData.question.question_type}
                            </div>
                          </div>
                          <div className="question-chart">
                            <PieChart 
                              data={questionData.analysis.answers || []} 
                              title={`Question ${index + 1} Responses`}
                              height={250}
                            />
                          </div>
                          <div className="question-stats">
                            <div className="stat-row">
                              <span className="stat-label">Total Responses:</span>
                              <span className="stat-value">{questionData.analysis.total_responses}</span>
                            </div>
                            {questionData.analysis.answers?.map((answer, answerIndex) => (
                              <div key={answerIndex} className="stat-row">
                                <span className="stat-label">{answer.option}:</span>
                                <span className="stat-value">{answer.count} ({answer.percentage}%)</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
            
            {analysisType === 'gender' && analysisData.gender_data && (
              <div className="results-chart">
                <h3>Gender-wise Distribution</h3>
                <div className="gender-chart-grid">
                  {Object.entries(analysisData.gender_data).map(([gender, answers]) => {
                    // Convert answers object to array format for PieChart
                    const chartData = Object.entries(answers).map(([option, count]) => ({
                      option,
                      count,
                      percentage: ((count / analysisData.total_responses) * 100).toFixed(1)
                    }));
                    
                    return (
                      <div key={gender} className="gender-section">
                        <div className="chart-section">
                          <h4>{gender}</h4>
                          <PieChart 
                            data={chartData} 
                            title={`${gender} Responses`}
                            height={250}
                          />
                        </div>
                        <div className="chart-stats">
                          <h5>{gender} Statistics</h5>
                          <div className="stats-list">
                            {Object.entries(answers).map(([option, count]) => (
                              <div key={option} className="stat-item">
                                <span className="stat-label">{option}:</span>
                                <span className="stat-value">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {analysisType === 'age' && analysisData.age_groups && (
              <div className="results-chart">
                <h3>Age-wise Distribution</h3>
                <div className="age-chart-grid">
                  {Object.entries(analysisData.age_groups).map(([ageGroup, answers]) => {
                    // Convert answers object to array format for PieChart
                    const chartData = Object.entries(answers).map(([option, count]) => ({
                      option,
                      count,
                      percentage: ((count / analysisData.total_responses) * 100).toFixed(1)
                    }));
                    
                    return (
                      <div key={ageGroup} className="age-section">
                        <div className="chart-section">
                          <h4>Age {ageGroup}</h4>
                          <PieChart 
                            data={chartData} 
                            title={`Age ${ageGroup} Responses`}
                            height={250}
                          />
                        </div>
                        <div className="chart-stats">
                          <h5>Age {ageGroup} Statistics</h5>
                          <div className="stats-list">
                            {Object.entries(answers).map(([option, count]) => (
                              <div key={option} className="stat-item">
                                <span className="stat-label">{option}:</span>
                                <span className="stat-value">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {analysisType === 'caste' && analysisData.caste_data && (
              <div className="results-chart">
                <h3>Caste-wise Distribution</h3>
                <div className="gender-chart-grid">
                  {Object.entries(analysisData.caste_data).map(([casteName, answers]) => {
                    const chartData = Object.entries(answers).map(([option, count]) => ({
                      option,
                      count,
                      percentage: ((count / analysisData.total_responses) * 100).toFixed(1)
                    }));

                    return (
                      <div key={casteName} className="gender-section">
                        <div className="chart-section">
                          <h4>{casteName}</h4>
                          <PieChart 
                            data={chartData} 
                            title={`${casteName} Responses`}
                            height={250}
                          />
                        </div>
                        <div className="chart-stats">
                          <h5>{casteName} Statistics</h5>
                          <div className="stats-list">
                            {Object.entries(answers).map(([option, count]) => (
                              <div key={option} className="stat-item">
                                <span className="stat-label">{option}:</span>
                                <span className="stat-value">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {analysisType === 'education' && analysisData.education_data && (
              <div className="results-chart">
                <h3>Education-wise Distribution</h3>
                <div className="gender-chart-grid">
                  {Object.entries(analysisData.education_data).map(([eduName, answers]) => {
                    const chartData = Object.entries(answers).map(([option, count]) => ({
                      option,
                      count,
                      percentage: ((count / analysisData.total_responses) * 100).toFixed(1)
                    }));

                    return (
                      <div key={eduName} className="gender-section">
                        <div className="chart-section">
                          <h4>{eduName}</h4>
                          <PieChart 
                            data={chartData} 
                            title={`${eduName} Responses`}
                            height={250}
                          />
                        </div>
                        <div className="chart-stats">
                          <h5>{eduName} Statistics</h5>
                          <div className="stats-list">
                            {Object.entries(answers).map(([option, count]) => (
                              <div key={option} className="stat-item">
                                <span className="stat-label">{option}:</span>
                                <span className="stat-value">{count}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* When no specific question is selected, show per-question summaries for non-overall types */}
            {analysisData.type === 'all_questions' && analysisType !== 'all' && (
              <div className="all-questions-analysis">
                <h3>📊 {analysisType[0].toUpperCase() + analysisType.slice(1)} Analysis - All Questions</h3>
                <div className="questions-grid">
                  {analysisData.questions.map((qdata, index) => {
                    // Build group sums per question depending on analysis type
                    let groupSums = {};
                    if (analysisType === 'age') {
                      // qdata.analysis.age_groups: { '18-25': {opt:count,...}, ... }
                      const groups = qdata.analysis.age_groups || {};
                      Object.keys(groups).forEach(g => {
                        groupSums[g] = Object.values(groups[g] || {}).reduce((a,b)=>a+(Number(b)||0),0);
                      });
                    } else if (analysisType === 'gender') {
                      const groups = qdata.analysis.gender_data || {};
                      Object.keys(groups).forEach(g => {
                        groupSums[g] = Object.values(groups[g] || {}).reduce((a,b)=>a+(Number(b)||0),0);
                      });
                    } else if (analysisType === 'caste') {
                      const groups = qdata.analysis.caste_data || {};
                      Object.keys(groups).forEach(g => {
                        groupSums[g] = Object.values(groups[g] || {}).reduce((a,b)=>a+(Number(b)||0),0);
                      });
                    } else if (analysisType === 'education') {
                      const groups = qdata.analysis.education_data || {};
                      Object.keys(groups).forEach(g => {
                        groupSums[g] = Object.values(groups[g] || {}).reduce((a,b)=>a+(Number(b)||0),0);
                      });
                    }

                    const labels = Object.keys(groupSums);
                    const dataVals = Object.values(groupSums);
                    const chartData = labels.map((label, i) => ({ option: label, count: dataVals[i], percentage: 0 }));

                    return (
                      <div key={index} className="question-analysis-card">
                        <div className="question-header">
                          <h4>Q{index + 1}: {qdata.question.question_text}</h4>
                          <div className="question-type-badge">{qdata.question.question_type}</div>
                        </div>
                        <div className="question-chart">
                          <PieChart 
                            data={chartData}
                            title={`Question ${index + 1} ${analysisType} distribution`}
                            height={250}
                          />
                        </div>
                        <div className="question-stats">
                          <div className="stat-row">
                            <span className="stat-label">Total Responses:</span>
                            <span className="stat-value">{qdata.analysis.total_responses || 0}</span>
                          </div>
                          {labels.map((g, gi) => (
                            <div key={gi} className="stat-row">
                              <span className="stat-label">{g}:</span>
                              <span className="stat-value">{groupSums[g]}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {/* Export Options removed as requested */}
          </div>
        )}
      </div>
    </div>
  );
};

export default Analysis;