import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { clearCurrentForm, submitFormResponse } from '../../store/slices/formSlice';
import { setActiveScreen } from '../../store/slices/uiSlice';

const FormFill = () => {
  const dispatch = useDispatch();
  const { currentForm, loading, error } = useSelector((s) => s.forms);
  const [answers, setAnswers] = React.useState({});

  const form = currentForm || null;

  const handleChange = (qid, type, value) => {
    if (type === 'multiple_choice') {
      const arr = Array.isArray(answers[qid]) ? answers[qid] : [];
      const exists = arr.includes(value);
      const next = exists ? arr.filter(v => v !== value) : [...arr, value];
      setAnswers({ ...answers, [qid]: next });
    } else {
      setAnswers({ ...answers, [qid]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formId = form?.id;
    if (!formId) return;
    const payload = {};
    (form.questions || []).forEach((q, idx) => {
      const qid = q.id || idx;
      const type = q.type || 'long_text';
      payload[qid] = answers[qid] ?? (type === 'multiple_choice' ? [] : '');
    });
    try {
      const ctx = (typeof window !== 'undefined' && window.__formFillContext) ? window.__formFillContext : {};
      await dispatch(submitFormResponse({ formId, responseData: { ...payload }, ...ctx })).unwrap();
      setAnswers({});
      alert('Submitted successfully');
    } catch (err) {
      alert(String(err));
    }
  };

  if (loading && !form) {
    return (
      <div className="component-container">
        <div className="component-header">
          <h1>Fill Form</h1>
          <p>Loading form...</p>
        </div>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="component-container">
        <div className="component-header">
          <h1>Fill Form</h1>
          <p>No form selected.</p>
        </div>
      </div>
    );
  }

  const questions = Array.isArray(form.questions) ? form.questions : [];

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>{form.name || 'Form'}</h1>
        <p>Please provide your responses and submit.</p>
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => dispatch(setActiveScreen('my-forms'))}
          >
            ← Back to My Forms
          </button>
        </div>
      </div>
      <div className="component-content">
        <form onSubmit={handleSubmit} className="content-card" style={{ padding: 16 }}>
          {questions.length === 0 ? (
            <div>No questions in this form.</div>
          ) : (
            questions.map((q, idx) => {
              const qid = q.id || idx;
              const type = q.type || 'long_text';
              const label = q.question || q.questionText || `Question ${idx + 1}`;
              return (
                <div key={qid} style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                    {label} {q.required ? <span style={{ color: '#ef4444' }}>*</span> : null}
                  </label>

                  {type === 'long_text' && (
                    <textarea rows={4} value={answers[qid] || ''} onChange={(e) => handleChange(qid, type, e.target.value)} style={{ width: '100%', padding: 10, border: '1px solid #e5e7eb', borderRadius: 6 }} />
                  )}

                  {type === 'single_choice' && (
                    <div>
                      {(q.options || []).map((opt, i) => (
                        <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <input type="radio" name={`q_${qid}`} value={opt} checked={(answers[qid] || '') === opt} onChange={(e) => handleChange(qid, type, e.target.value)} />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {type === 'multiple_choice' && (
                    <div>
                      {(q.options || []).map((opt, i) => (
                        <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <input type="checkbox" value={opt} checked={Array.isArray(answers[qid]) ? answers[qid].includes(opt) : false} onChange={() => handleChange(qid, type, opt)} />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="save-btn">Submit</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FormFill;


