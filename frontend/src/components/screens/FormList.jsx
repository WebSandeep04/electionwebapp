import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchForms,
  deleteForm as deleteFormAction,
  fetchFormById,
  setCurrentForm,
} from "../../store/slices/formSlice";
import { setActiveScreen } from "../../store/slices/uiSlice";
import { fetchLokSabhas } from "../../store/slices/lokSabhaSlice";
import { fetchVidhanSabhasByLokSabha } from "../../store/slices/vidhanSabhaSlice";
import { fetchBlocksByVidhanSabha } from "../../store/slices/blockSlice";
import { fetchPanchayatsByBlock } from "../../store/slices/panchayatSlice";
import { fetchVillagesByPanchayat } from "../../store/slices/villageSlice";
import { fetchBoothsByVillage } from "../../store/slices/boothSlice";
import { createFormAssign, assignFormToHierarchy } from "../../store/slices/formAssignSlice";
import "./css/FormList.css";

const FormList = () => {
  const dispatch = useDispatch();
  const { forms, meta, loading, error } = useSelector((state) => state.forms);
  const { token } = useSelector((state) => state.auth || {});
  const { lokSabhas } = useSelector((s) => s.lokSabha);
  // Global selectors kept for fallback, but filtered lists are managed locally
  const { vidhanSabhas } = useSelector((s) => s.vidhanSabha);
  const { blocks } = useSelector((s) => s.block);
  const { panchayats } = useSelector((s) => s.panchayat);
  const { villages } = useSelector((s) => s.village);
  const { booths } = useSelector((s) => s.booth);

  const [search, setSearch] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignFormId, setAssignFormId] = useState(null);
  const [assign, setAssign] = useState({ loksabha_id: "", vidhansabha_id: "", block_id: "", panchayat_id: "", village_id: "", booth_id: "" });
  const [useAutoCascade, setUseAutoCascade] = useState(true);
  const [assignmentResult, setAssignmentResult] = useState(null);

  // Local filtered options for dependent dropdowns
  const [filteredVidhanSabhas, setFilteredVidhanSabhas] = useState([]);
  const [filteredBlocks, setFilteredBlocks] = useState([]);
  const [filteredPanchayats, setFilteredPanchayats] = useState([]);
  const [filteredVillages, setFilteredVillages] = useState([]);
  const [filteredBooths, setFilteredBooths] = useState([]);

  const formsList = useMemo(() => {
    const list = Array.isArray(forms) ? forms : (Array.isArray(forms?.data) ? forms.data : []);
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter((f) => (f?.name || "").toLowerCase().includes(q));
  }, [forms, search]);

  // Note: Employee auto-open behavior is implemented in MyForms.jsx

  // Helper function to determine the selected hierarchy level
  const getSelectedHierarchyLevel = () => {
    if (assign.booth_id) return 'Booth';
    if (assign.village_id) return 'Village';
    if (assign.panchayat_id) return 'Panchayat';
    if (assign.block_id) return 'Block';
    if (assign.vidhansabha_id) return 'Vidhan Sabha';
    if (assign.loksabha_id) return 'Lok Sabha';
    return null;
  };

  const selectedLevel = getSelectedHierarchyLevel();

  useEffect(() => {
    if (token) {
      dispatch(fetchForms());
      dispatch(fetchLokSabhas(1));
    }
  }, [dispatch, token]);

  // Fetch dependent options when parent selection changes
  useEffect(() => {
    const id = assign.loksabha_id;
    if (id) {
      dispatch(fetchVidhanSabhasByLokSabha(id))
        .unwrap()
        .then((list) => setFilteredVidhanSabhas(Array.isArray(list) ? list : []))
        .catch(() => setFilteredVidhanSabhas([]));
    } else {
      setFilteredVidhanSabhas([]);
      setFilteredBlocks([]);
      setFilteredPanchayats([]);
      setFilteredVillages([]);
      setFilteredBooths([]);
    }
  }, [assign.loksabha_id, dispatch]);

  useEffect(() => {
    const id = assign.vidhansabha_id;
    if (id) {
      dispatch(fetchBlocksByVidhanSabha(id))
        .unwrap()
        .then((list) => setFilteredBlocks(Array.isArray(list) ? list : []))
        .catch(() => setFilteredBlocks([]));
    } else {
      setFilteredBlocks([]);
      setFilteredPanchayats([]);
      setFilteredVillages([]);
      setFilteredBooths([]);
    }
  }, [assign.vidhansabha_id, dispatch]);

  useEffect(() => {
    const id = assign.block_id;
    if (id) {
      dispatch(fetchPanchayatsByBlock(id))
        .unwrap()
        .then((list) => setFilteredPanchayats(Array.isArray(list) ? list : []))
        .catch(() => setFilteredPanchayats([]));
    } else {
      setFilteredPanchayats([]);
      setFilteredVillages([]);
      setFilteredBooths([]);
    }
  }, [assign.block_id, dispatch]);

  useEffect(() => {
    const id = assign.panchayat_id;
    if (id) {
      dispatch(fetchVillagesByPanchayat(id))
        .unwrap()
        .then((list) => setFilteredVillages(Array.isArray(list) ? list : []))
        .catch(() => setFilteredVillages([]));
    } else {
      setFilteredVillages([]);
      setFilteredBooths([]);
    }
  }, [assign.panchayat_id, dispatch]);

  useEffect(() => {
    const id = assign.village_id;
    if (id) {
      dispatch(fetchBoothsByVillage(id))
        .unwrap()
        .then((list) => setFilteredBooths(Array.isArray(list) ? list : []))
        .catch(() => setFilteredBooths([]));
    } else {
      setFilteredBooths([]);
    }
  }, [assign.village_id, dispatch]);

  const handleRefresh = () => {
    dispatch(fetchForms({ page: meta?.page || 1, perPage: meta?.per_page || 10, search }));
  };

  const handleOpen = (form) => {
    dispatch(fetchFormById(form.id))
      .unwrap()
      .then((full) => {
        dispatch(setCurrentForm(full));
        dispatch(setActiveScreen("form-builder"));
      })
      .catch(() => {
        dispatch(setCurrentForm(form));
        dispatch(setActiveScreen("form-builder"));
      });
  };

  const handleDelete = (id) => {
    if (confirm("Delete this form?")) {
      dispatch(deleteFormAction(id));
    }
  };

  const openAssign = (formId) => {
    setAssignFormId(formId);
    setAssign({ loksabha_id: "", vidhansabha_id: "", block_id: "", panchayat_id: "", village_id: "", booth_id: "" });
    setUseAutoCascade(true);
    setAssignmentResult(null);
    setFilteredVidhanSabhas([]);
    setFilteredBlocks([]);
    setFilteredPanchayats([]);
    setFilteredVillages([]);
    setFilteredBooths([]);
    setAssignOpen(true);
  };

  const submitAssign = async (e) => {
    e.preventDefault();
    if (!assignFormId) return;
    const toNullableId = (v) => (v && String(v).trim() !== "" ? Number(v) : null);
    
    try {
      if (useAutoCascade) {
        // Use auto-cascade assignment
        const hierarchyData = {
          loksabha_id: toNullableId(assign.loksabha_id),
          vidhansabha_id: toNullableId(assign.vidhansabha_id),
          block_id: toNullableId(assign.block_id),
          panchayat_id: toNullableId(assign.panchayat_id),
          village_id: toNullableId(assign.village_id),
          booth_id: toNullableId(assign.booth_id),
        };
        
        const result = await dispatch(assignFormToHierarchy({ 
          formId: Number(assignFormId), 
          hierarchyData 
        })).unwrap();
        
        setAssignmentResult(result);
        // Keep modal open to show results
      } else {
        // Use traditional single assignment
        const payload = {
          loksabha_id: toNullableId(assign.loksabha_id),
          vidhansabha_id: toNullableId(assign.vidhansabha_id),
          block_id: toNullableId(assign.block_id),
          panchayat_id: toNullableId(assign.panchayat_id),
          village_choosing: null,
          village_id: toNullableId(assign.village_id),
          booth_id: toNullableId(assign.booth_id),
          form_id: Number(assignFormId),
        };
        await dispatch(createFormAssign(payload));
        setAssignOpen(false);
      }
    } catch (error) {
      // Assignment failed
    }
  };

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>Forms</h1>
        <p>View and manage all created forms</p>
      </div>

      {/* Search input */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <input
            type="text"
            placeholder="Search forms by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "10px 14px", border: "1px solid #e5e7eb", borderRadius: 8, minWidth: 320, width: "100%", maxWidth: 480 }}
          />
        </div>
      </div>

      <div className="component-content">
        <div className="content-card">
          {/* List header with count and refresh on right */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ margin: 0 }}>Form List</h2>
              <div style={{ color: '#6b7280', fontSize: 14 }}>Showing {formsList.length} form{formsList.length !== 1 ? 's' : ''}</div>
            </div>
            <div>
              <button onClick={handleRefresh} className="save-btn" disabled={loading}>
                {loading ? "Loading..." : "Refresh"}
              </button>
            </div>
          </div>

          {error && (
            <div style={{ color: "#c0392b", marginBottom: 12 }}>Error: {String(error)}</div>
          )}

          {loading ? (
            <div className="loading-state"><p>Loading forms...</p></div>
          ) : formsList.length === 0 ? (
            <div className="empty-forms-state"><p>No forms found.</p></div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                <thead>
                  <tr style={{ textAlign: "left", background: "#f8f9fa" }}>
                    <th style={{ padding: 12, borderBottom: "1px solid #eee" }}>#</th>
                    <th style={{ padding: 12, borderBottom: "1px solid #eee" }}>Name</th>
                    <th style={{ padding: 12, borderBottom: "1px solid #eee" }}>Questions</th>
                    <th style={{ padding: 12, borderBottom: "1px solid #eee" }}>Updated</th>
                    <th style={{ padding: 12, borderBottom: "1px solid #eee" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {formsList.map((form, idx) => (
                    <tr key={form.id} style={{ borderBottom: "1px solid #f0f0f0" }}>
                      <td style={{ padding: 12 }}>{idx + 1}</td>
                      <td style={{ padding: 12 }}>{form.name}</td>
                      <td style={{ padding: 12 }}>{Array.isArray(form.questions) ? form.questions.length : (form.questions_count ?? "-")}</td>
                      <td style={{ padding: 12 }}>{form.updated_at ? new Date(form.updated_at).toLocaleString() : (form.updatedAt ? new Date(form.updatedAt).toLocaleString() : "-")}</td>
                      <td style={{ padding: 12, display: "flex", gap: 8 }}>
                        <button className="preview-btn" onClick={() => handleOpen(form)}>Open</button>
                        <button className="delete-form-btn" onClick={() => handleDelete(form.id)} disabled={loading}>🗑️</button>
                        <button className="save-btn" onClick={() => openAssign(form.id)}>Assign Form</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Assign Modal */}
      {assignOpen && (
        <div className="modal-overlay">
          <div className="modal-content large-modal">
            <div className="modal-header">
              <h2>Assign Form to Hierarchy</h2>
              <button className="btn-close" onClick={() => setAssignOpen(false)}>✕</button>
            </div>
            
            {/* Auto-Cascade Toggle */}
            <div style={{ marginBottom: 20, padding: 15, backgroundColor: '#f8f9fa', borderRadius: 8, border: '1px solid #e9ecef' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={useAutoCascade}
                  onChange={(e) => setUseAutoCascade(e.target.checked)}
                  style={{ margin: 0 }}
                />
                <div>
                  <strong>Auto-Cascade Assignment</strong>
                  <div style={{ fontSize: 14, color: '#6b7280', marginTop: 4 }}>
                    When enabled, selecting any hierarchy level will automatically assign the form to ALL related records below that level.
                    <br />
                    <strong>Example:</strong> Selecting Lok Sabha will assign to all Vidhan Sabhas, Blocks, Panchayats, Villages, and Booths under it.
                  </div>
                </div>
              </label>
            </div>

            {/* Auto-Cascade Preview */}
            {useAutoCascade && selectedLevel && (
              <div style={{ marginBottom: 20, padding: 15, backgroundColor: '#e3f2fd', borderRadius: 8, border: '1px solid #bbdefb' }}>
                <h4 style={{ margin: '0 0 10px 0', color: '#1976d2' }}>🎯 Auto-Cascade Preview</h4>
                <div style={{ color: '#1976d2', fontSize: 14 }}>
                  <strong>Selected Level:</strong> {selectedLevel}
                  <br />
                  <strong>Will assign form to:</strong>
                  <ul style={{ margin: '8px 0 0 20px', padding: 0 }}>
                    {selectedLevel === 'Lok Sabha' && <li>All Vidhan Sabhas, Blocks, Panchayats, Villages, and Booths under this Lok Sabha</li>}
                    {selectedLevel === 'Vidhan Sabha' && <li>All Blocks, Panchayats, Villages, and Booths under this Vidhan Sabha</li>}
                    {selectedLevel === 'Block' && <li>All Panchayats, Villages, and Booths under this Block</li>}
                    {selectedLevel === 'Panchayat' && <li>All Villages and Booths under this Panchayat</li>}
                    {selectedLevel === 'Village' && <li>All Booths under this Village</li>}
                    {selectedLevel === 'Booth' && <li>Only this specific Booth</li>}
                  </ul>
                </div>
              </div>
            )}

            {/* Assignment Results */}
            {assignmentResult && (
              <div style={{ marginBottom: 20, padding: 15, backgroundColor: '#d4edda', borderRadius: 8, border: '1px solid #c3e6cb' }}>
                <h3 style={{ margin: '0 0 10px 0', color: '#155724' }}>✅ Assignment Successful!</h3>
                <div style={{ color: '#155724' }}>
                  <strong>Assignments Created:</strong> {assignmentResult.assignments_created || 0}
                  <br />
                  <strong>Level:</strong> {assignmentResult.hierarchy_level || 'Unknown'}
                  {assignmentResult.message && (
                    <div style={{ marginTop: 8, fontSize: 14 }}>
                      {assignmentResult.message}
                    </div>
                  )}
                </div>
                <button 
                  type="button" 
                  onClick={() => setAssignOpen(false)}
                  style={{ marginTop: 10, padding: '8px 16px', backgroundColor: '#28a745', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}
                >
                  Close
                </button>
              </div>
            )}

            <form className="modal-form" onSubmit={submitAssign}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Lok Sabha</label>
                  <select value={assign.loksabha_id} onChange={(e) => setAssign((p) => ({ ...p, loksabha_id: e.target.value, vidhansabha_id: "", block_id: "", panchayat_id: "", village_id: "", booth_id: "" }))}>
                    <option value="">Select Lok Sabha</option>
                    {(lokSabhas || []).map((l) => <option key={l.id} value={l.id}>{l.loksabha_name || l.name || `Lok ${l.id}`}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Vidhan Sabha</label>
                  <select value={assign.vidhansabha_id} onChange={(e) => setAssign((p) => ({ ...p, vidhansabha_id: e.target.value, block_id: "", panchayat_id: "", village_id: "", booth_id: "" }))}>
                    <option value="">Select Vidhan Sabha</option>
                    {(filteredVidhanSabhas.length ? filteredVidhanSabhas : (vidhanSabhas || [])).map((v) => (
                      <option key={v.id} value={v.id}>{v.vidhansabha_name || v.name || `Vidhan ${v.id}`}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Block</label>
                  <select value={assign.block_id} onChange={(e) => setAssign((p) => ({ ...p, block_id: e.target.value, panchayat_id: "", village_id: "", booth_id: "" }))}>
                    <option value="">Select Block</option>
                    {(filteredBlocks.length ? filteredBlocks : (blocks || [])).map((b) => (
                      <option key={b.id} value={b.id}>{b.block_name || b.name || `Block ${b.id}`}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Panchayat</label>
                  <select value={assign.panchayat_id} onChange={(e) => setAssign((p) => ({ ...p, panchayat_id: e.target.value, village_id: "", booth_id: "" }))}>
                    <option value="">Select Panchayat</option>
                    {(filteredPanchayats.length ? filteredPanchayats : (panchayats || [])).map((p) => (
                      <option key={p.id} value={p.id}>{p.panchayat_name || p.name || `Panchayat ${p.id}`}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Village</label>
                  <select value={assign.village_id} onChange={(e) => setAssign((p) => ({ ...p, village_id: e.target.value, booth_id: "" }))}>
                    <option value="">Select Village</option>
                    {(filteredVillages.length ? filteredVillages : (villages || [])).map((v) => (
                      <option key={v.id} value={v.id}>{v.village_name || v.name || `Village ${v.id}`}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Booth</label>
                  <select value={assign.booth_id} onChange={(e) => setAssign((p) => ({ ...p, booth_id: e.target.value }))}>
                    <option value="">Select Booth</option>
                    {(filteredBooths.length ? filteredBooths : (booths || [])).map((b) => (
                      <option key={b.id} value={b.id}>{b.booth_name || b.name || `Booth ${b.id}`}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setAssignOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={assignmentResult}>
                  {useAutoCascade ? 'Auto-Assign to Hierarchy' : 'Assign to Selected Level'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FormList;
