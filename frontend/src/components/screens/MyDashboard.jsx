import React, { useMemo, useEffect, useState } from 'react';
import { useAppSelector, useAppDispatch } from '../../store/hooks';
import { fetchFormAssigns } from '../../store/slices/formAssignSlice';
import { fetchEmployeeById } from '../../store/slices/employeeSlice';
import { fetchFormById, setCurrentForm } from '../../store/slices/formSlice';
import { setActiveScreen } from '../../store/slices/uiSlice';

const MyDashboard = () => {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((s) => s.auth);
  const [status, setStatus] = useState({ loading: true, error: null });
  const [assignedForms, setAssignedForms] = useState([]);

  useEffect(() => {
    if (!user) return;

    const loadUserForms = async () => {
      setStatus({ loading: true, error: null });
      try {
        // Identify employee and booth - same approach as MyForms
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
          setStatus({ loading: false, error: 'No booth allocated' });
          return;
        }

        const assigns = await dispatch(fetchFormAssigns({ booth_id: boothId, per_page: 100 })).unwrap();
        const items = assigns?.items || [];
        setAssignedForms(items);
        setStatus({ loading: false, error: null });
      } catch (e) {
        setStatus({ loading: false, error: e?.message || 'Failed to load assigned forms' });
      }
    };

    loadUserForms();
  }, [dispatch, user]);

  const todayForms = useMemo(() => {
    if (!assignedForms || assignedForms.length === 0) return [];
    
    return assignedForms.map(formAssign => ({
      id: formAssign.id,
      form_name: formAssign?.form?.name || `Form #${formAssign.form_id}`,
      assigned_level: formAssign.booth_id ? 'Booth' : formAssign.village_id ? 'Village' : formAssign.panchayat_id ? 'Panchayat' : formAssign.block_id ? 'Block' : formAssign.vidhansabha_id ? 'Vidhan Sabha' : formAssign.loksabha_id ? 'Lok Sabha' : '-',
      form_id: formAssign.form_id,
      form: formAssign.form,
      formAssign: formAssign
    }));
  }, [assignedForms]);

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

  const metrics = useMemo(() => {
    const total = todayForms.length;
    const completed = 0; // We can implement this later based on form responses
    const pending = total - completed;
    const completionPct = total ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, completionPct };
  }, [todayForms]);

  const display = {
    name: user?.name || user?.full_name || 'User',
    email: user?.email || 'n/a',
    phone: user?.phone || user?.mobile || 'n/a',
    role: user?.role?.display_name || user?.role?.name || 'Member',
    employeeId: user?.employee_code || user?.employee_id || user?.id,
  };

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>Welcome</h1>
        <p>Your personal dashboard</p>
      </div>

      <div className="component-content" style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 360px) 1fr', gap: 16 }}>
        {/* ID Card */}
        <div className="content-card" style={{ padding: 16, minHeight: 420, display: 'flex', flexDirection: 'column' }}>
          {/* Photo/Avatar area */}
          <div style={{ display: 'grid', justifyItems: 'center', rowGap: 10 }}>
            <div style={{ width: 96, height: 96, borderRadius: '50%', border: '3px solid #e5e7eb', background: '#eef2ff', display: 'grid', placeItems: 'center', color: '#4f46e5', fontWeight: 800, fontSize: 28 }}>
              {String(display.name).slice(0,1).toUpperCase()}
            </div>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ margin: 0 }}>{display.name}</h2>
              <div style={{ color: '#6b7280', fontSize: 14 }}>{display.role}</div>
            </div>
          </div>

          {/* ID details */}
          <div style={{ marginTop: 16, background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>IDENTITY</div>
            <div style={{ display: 'grid', rowGap: 8 }}>
              <div><strong>Employee ID:</strong> {display.employeeId}</div>
              <div><strong>Email:</strong> {display.email}</div>
              <div><strong>Phone:</strong> {display.phone}</div>
            </div>
          </div>

          {/* Quick stats */}
          <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #eee' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
              <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
                <div style={{ color: '#64748b', fontSize: 12 }}>Today's Forms</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{metrics.total}</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
                <div style={{ color: '#64748b', fontSize: 12 }}>Completion</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{metrics.completionPct}%</div>
              </div>
            </div>
          </div>
        </div>

        {/* Today Forms Table */}
        <div className="content-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ marginTop: 0 }}>Today's Assigned Forms</h2>
              <div style={{ color: '#6b7280', fontSize: 12 }}>Date: {new Date().toLocaleDateString()}</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#f1f5f9', border: '1px solid #e2e8f0', padding: '6px 10px', borderRadius: 9999 }}>
                <div style={{ width: 120, height: 8, background: '#e5e7eb', borderRadius: 9999, overflow: 'hidden' }}>
                  <div style={{ width: `${metrics.completionPct}%`, height: '100%', background: '#22c55e' }} />
                </div>
                <span style={{ fontSize: 12, color: '#334155' }}>{metrics.completionPct}%</span>
              </div>
              <button className="save-btn">Start New</button>
            </div>
          </div>
          
          {status.loading && (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div style={{ color: '#6b7280' }}>Loading forms...</div>
            </div>
          )}
          
          {status.error && (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div style={{ color: '#ef4444', marginBottom: 16 }}>{status.error}</div>
              <button 
                className="save-btn" 
                onClick={() => window.location.reload()}
              >
                Retry
              </button>
            </div>
          )}
          
          {!status.loading && !status.error && (
            <div style={{ overflowX: 'auto' }}>
              {todayForms.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                  No forms assigned to your booth.
                </div>
              ) : (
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
                    {todayForms.map((f, idx) => (
                      <tr key={f.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                        <td style={{ padding: 12 }}>{idx + 1}</td>
                        <td style={{ padding: 12 }}>{f.form_name}</td>
                        <td style={{ padding: 12 }}>{f.assigned_level}</td>
                        <td style={{ padding: 12, display: 'flex', gap: 8 }}>
                          <button className="save-btn" onClick={() => handleFill(f.formAssign)}>Fill</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyDashboard;


