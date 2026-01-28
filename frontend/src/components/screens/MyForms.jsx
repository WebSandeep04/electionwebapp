import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFormAssigns } from '../../store/slices/formAssignSlice';
import { fetchEmployeeById } from '../../store/slices/employeeSlice';
import { fetchFormById, setCurrentForm } from '../../store/slices/formSlice';
import { setActiveScreen } from '../../store/slices/uiSlice';

const MyForms = () => {
  const dispatch = useDispatch();
  const { token, user } = useSelector((s) => s.auth || {});
  const [status, setStatus] = useState({ loading: true, error: null });
  const [assignedForms, setAssignedForms] = useState([]);

  useEffect(() => {
    if (!token) return;

    const run = async () => {
      setStatus({ loading: true, error: null });
      try {
        // Identify employee and booth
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
          setStatus({ loading: false, error: 'No booth alocated' });
          return;
        }

        const assigns = await dispatch(fetchFormAssigns({ booth_id: boothId, per_page: 100 })).unwrap();
        const items = assigns?.items || [];
        setAssignedForms(items);

        // No auto-redirect here; show list and let the user pick one to fill
        setStatus({ loading: false, error: null });
      } catch (e) {
        setStatus({ loading: false, error: e?.message || 'Failed to load assigned forms' });
      }
    };

    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleFill = async (formAssign) => {
    const formId = formAssign?.form_id || formAssign?.form?.id;
    if (!formId) return;
    try {
      const full = await dispatch(fetchFormById(formId)).unwrap();
      dispatch(setCurrentForm(full));
    } catch (_) {
      dispatch(setCurrentForm({ id: formId }));
    }
    // Pass context so backend can store location/employee
    const ctx = {
      loksabha_id: formAssign.loksabha_id || null,
      vidhansabha_id: formAssign.vidhansabha_id || null,
      block_id: formAssign.block_id || null,
      panchayat_id: formAssign.panchayat_id || null,
      village_id: formAssign.village_id || null,
      booth_id: formAssign.booth_id || null,
    };
    // Stash on window (simple) or extend Redux; keeping minimal for now
    window.__formFillContext = ctx;
    dispatch(setActiveScreen('form-fill'));
  };

  // UI: show assigned forms list and allow only filling (no edit/delete)
  return (
    <div className="component-container">
      <div className="component-header">
        <h1>My Forms</h1>
        <p>Your assigned forms based on booth allocation</p>
      </div>
      <div className="component-content">
        {status.loading ? (
          <div className="loading-state"><p>Loading your assigned forms...</p></div>
        ) : status.error ? (
          <div style={{ color: '#c0392b' }}>{status.error}</div>
        ) : assignedForms.length === 0 ? (
          <div className="empty-forms-state"><p>No forms assigned to your booth.</p></div>
        ) : (
          <div className="content-card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead>
                <tr style={{ textAlign: 'left', background: '#f8f9fa' }}>
                  <th style={{ padding: 12, borderBottom: '1px solid #eee' }}>#</th>
                  <th style={{ padding: 12, borderBottom: '1px solid #eee' }}>Form Name</th>
                  <th style={{ padding: 12, borderBottom: '1px solid #eee' }}>Assigned Level</th>
                  <th style={{ padding: 12, borderBottom: '1px solid #eee' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignedForms.map((fa, idx) => (
                  <tr key={fa.id || idx} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: 12 }}>{idx + 1}</td>
                    <td style={{ padding: 12 }}>{fa?.form?.name || `Form #${fa.form_id}`}</td>
                    <td style={{ padding: 12 }}>
                      {fa.booth_id ? 'Booth' : fa.village_id ? 'Village' : fa.panchayat_id ? 'Panchayat' : fa.block_id ? 'Block' : fa.vidhansabha_id ? 'Vidhan Sabha' : fa.loksabha_id ? 'Lok Sabha' : '-'}
                    </td>
                    <td style={{ padding: 12, display: 'flex', gap: 8 }}>
                      <button className="save-btn" onClick={() => handleFill(fa)}>Fill</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyForms;


