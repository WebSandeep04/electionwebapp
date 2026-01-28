import React, { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveScreenWithParams } from '../../store/slices/uiSlice';
import { API_CONFIG, getApiUrl, getAuthHeaders } from '../../config/api';
// Hierarchy thunks and employee update for inline Assign Booth
import { fetchLokSabhas } from '../../store/slices/lokSabhaSlice';
import { fetchVidhanSabhas, fetchVidhanSabhasByLokSabha } from '../../store/slices/vidhanSabhaSlice';
import { fetchBlocks, fetchBlocksByVidhanSabha } from '../../store/slices/blockSlice';
import { fetchPanchayats, fetchPanchayatsByBlock } from '../../store/slices/panchayatSlice';
import { fetchVillages, fetchVillagesByPanchayat } from '../../store/slices/villageSlice';
import { fetchBooths, fetchBoothsByVillage } from '../../store/slices/boothSlice';
import { fetchVillageChoosings } from '../../store/slices/villageChoosingSlice';
import { updateEmployee, fetchEmployeeById } from '../../store/slices/employeeSlice';

const MyTeams = () => {
  const dispatch = useDispatch();
  const { token } = useSelector((s) => s.auth);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [teams, setTeams] = React.useState([]);
  const [memberDetails, setMemberDetails] = React.useState({});
  const getEmployeeId = React.useCallback((m) => (m?.id || m?.employee_id || m?.emp_id || m?.user_id), []);
  const [teamMemberIdsMap, setTeamMemberIdsMap] = React.useState({}); // team_id -> [employee_id]
  const [teamSearchMap, setTeamSearchMap] = React.useState({}); // team_id -> search text
  // Inline Assign Booth modal state
  const [showAssignModal, setShowAssignModal] = React.useState(false);
  const [assigningEmployee, setAssigningEmployee] = React.useState(null);
  const [selectedLokSabhaId, setSelectedLokSabhaId] = React.useState('');
  const [selectedVidhanSabhaId, setSelectedVidhanSabhaId] = React.useState('');
  const [selectedBlockId, setSelectedBlockId] = React.useState('');
  const [selectedPanchayatId, setSelectedPanchayatId] = React.useState('');
  const [selectedVillageId, setSelectedVillageId] = React.useState('');
  const [selectedVillageChoosingId, setSelectedVillageChoosingId] = React.useState('');
  const [selectedBoothId, setSelectedBoothId] = React.useState('');
  
  // Filtered hierarchy data for cascading dropdowns
  const [filteredVidhanSabhas, setFilteredVidhanSabhas] = React.useState([]);
  const [filteredBlocks, setFilteredBlocks] = React.useState([]);
  const [filteredPanchayats, setFilteredPanchayats] = React.useState([]);
  const [filteredVillages, setFilteredVillages] = React.useState([]);
  const [filteredBooths, setFilteredBooths] = React.useState([]);
  
  // Store booth details for employees
  const [boothDetails, setBoothDetails] = React.useState({});

  // Hierarchy lists from Redux store
  const { lokSabhas } = useSelector((s) => s.lokSabha || {});
  const { vidhanSabhas } = useSelector((s) => s.vidhanSabha || {});
  const { blocks } = useSelector((s) => s.block || {});
  const { panchayats } = useSelector((s) => s.panchayat || {});
  const { villages } = useSelector((s) => s.village || {});
  const { booths } = useSelector((s) => s.booth || {});
  const { villageChoosings } = useSelector((s) => s.villageChoosing || {});
  const getStatusStyles = (status) => {
    const s = String(status || '').toLowerCase();
    if (s === 'inactive' || s === '0') return { bg: '#fff7ed', color: '#c2410c', border: '#fdba74' };
    if (s === 'terminated') return { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' };
    return { bg: '#ecfdf5', color: '#065f46', border: '#a7f3d0' }; // active/default
  };
  const cellStyle = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
  const sectionTitleStyle = { fontSize: 12, color: '#64748b', marginBottom: 8 };
  const chip = (text, bg, color, border) => (
    <span style={{ padding: '2px 8px', background: bg, color, border: border ? `1px solid ${border}` : 'transparent', borderRadius: 9999, fontSize: 12 }}>{text}</span>
  );

  useEffect(() => {
    const fetchMyTeams = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.MY_TEAMS), {
          method: 'GET',
          headers: getAuthHeaders(token),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Failed to load my teams');
        const list = data.teams || data.data || [];
        setTeams(Array.isArray(list) ? list : []);
      } catch (e) {
        setError(e.message || 'Network error');
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchMyTeams();
  }, [token]);

  useEffect(() => {
    const allMemberIds = new Set();
    (Array.isArray(teams) ? teams : []).forEach(t => {
      let members = [];
      if (Array.isArray(t.employees) && t.employees.length) {
        members = t.employees;
      } else if (Array.isArray(t.team_employees) && t.team_employees.length) {
        members = t.team_employees.map(te => {
          const empObj = te.employee || te.member || {};
          const id = empObj.id || te.employee_id || te.emp_id || te.user_id || te.id;
          return id ? { id, ...empObj } : (empObj.id ? empObj : te);
        });
      }
      // Fallback: if no usable ids in team payload, try team-employees endpoint to discover member ids
      const computedIds = members.map(m => getEmployeeId(m)).filter(Boolean);
      if ((!computedIds || computedIds.length === 0) && t?.id && !teamMemberIdsMap[t.id]) {
        (async () => {
          try {
            const res = await fetch(getApiUrl(`/api/team-employees?team_id=${t.id}`), { headers: getAuthHeaders(token) });
            const data = await res.json().catch(() => ({}));
            const items = Array.isArray(data.team_employees) ? data.team_employees : (Array.isArray(data.data) ? data.data : []);
            const ids = items.map(r => (r.employee_id || r.emp_id || r.user_id || r?.employee?.id)).filter(Boolean);
            if (ids && ids.length) {
              setTeamMemberIdsMap(prev => ({ ...prev, [t.id]: Array.from(new Set(ids)) }));
            }
          } catch (_) {}
        })();
      }
      (computedIds.length ? computedIds : (teamMemberIdsMap[t.id] || [])).forEach(id => allMemberIds.add(id));
    });
    if (allMemberIds.size === 0) return;
    const fetchOne = async (id) => {
      try {
        const res = await fetch(getApiUrl(`/api/employees/${id}`), { headers: getAuthHeaders(token) });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          const payload = data.data || data.employee || data;
          setMemberDetails(prev => ({ ...prev, [id]: payload }));
        }
      } catch (_) {}
    };
    Array.from(allMemberIds).forEach(id => { if (!memberDetails[id]) fetchOne(id); });
  }, [teams, token, getEmployeeId, memberDetails, teamMemberIdsMap]);

  const teamsList = useMemo(() => Array.isArray(teams) ? teams : [], [teams]);

  // Fetch booth details for employees with booth_id
  useEffect(() => {
    const fetchBoothDetails = async () => {
      const boothIds = new Set();
      
      // Collect all unique booth_ids from member details
      Object.values(memberDetails).forEach(employee => {
        if (employee.booth_id && !boothDetails[employee.booth_id]) {
          boothIds.add(employee.booth_id);
        }
      });
      
      if (boothIds.size === 0) return;
      
      // Fetch booth details for each booth_id
      const fetchPromises = Array.from(boothIds).map(async (boothId) => {
        try {
          const res = await fetch(getApiUrl(`/api/booths/${boothId}`), {
            headers: getAuthHeaders(token),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            const booth = data.data || data.booth || data;
            setBoothDetails(prev => ({
              ...prev,
              [boothId]: booth
            }));
          }
        } catch (error) {
          // Error fetching booth details
        }
      });
      
      await Promise.all(fetchPromises);
    };
    
    if (token && Object.keys(memberDetails).length > 0) {
      fetchBoothDetails();
    }
  }, [memberDetails, token, boothDetails]);

  // Effect to set Vidhan Sabha when filtered data is available
  useEffect(() => {
    if (showAssignModal && selectedLokSabhaId && filteredVidhanSabhas.length > 0) {
      // Find the Vidhan Sabha that matches the team's Vidhan Sabha ID
      const teamVidhanSabha = filteredVidhanSabhas.find(vs => vs.id.toString() === selectedVidhanSabhaId);
      
      if (teamVidhanSabha && selectedVidhanSabhaId) {
        // Vidhan Sabha is already set correctly
      } else {
        // Force set the Vidhan Sabha ID if it exists
        if (selectedVidhanSabhaId) {
          setSelectedVidhanSabhaId(selectedVidhanSabhaId);
        }
      }
    }
  }, [showAssignModal, selectedLokSabhaId, filteredVidhanSabhas, selectedVidhanSabhaId]);

  // Additional effect to ensure Vidhan Sabha is set when modal opens
  useEffect(() => {
    if (showAssignModal && selectedVidhanSabhaId && !filteredVidhanSabhas.length) {
      // This effect ensures that when the modal opens, we have the selected Vidhan Sabha ID
      // but the filtered data might not be loaded yet
    }
  }, [showAssignModal, selectedVidhanSabhaId, filteredVidhanSabhas.length]);

  // Handle Lok Sabha selection and fetch related Vidhan Sabhas
  const handleLokSabhaChange = async (e) => {
    const loksabhaId = e.target.value;
    
    setSelectedLokSabhaId(loksabhaId);
    setSelectedVidhanSabhaId('');
    setSelectedBlockId('');
    setSelectedPanchayatId('');
    setSelectedVillageId('');
    setSelectedBoothId('');
    
    if (loksabhaId) {
      try {
        const result = await dispatch(fetchVidhanSabhasByLokSabha(loksabhaId));
        if (result.payload) {
          setFilteredVidhanSabhas(result.payload);
        }
      } catch (error) {
        setFilteredVidhanSabhas([]);
      }
    } else {
      setFilteredVidhanSabhas([]);
    }
  };

  // Handle Vidhan Sabha selection and fetch related Blocks
  const handleVidhanSabhaChange = async (e) => {
    const vidhansabhaId = e.target.value;
    
    setSelectedVidhanSabhaId(vidhansabhaId);
    setSelectedBlockId('');
    setSelectedPanchayatId('');
    setSelectedVillageId('');
    setSelectedBoothId('');
    
    if (vidhansabhaId) {
      try {
        const result = await dispatch(fetchBlocksByVidhanSabha(vidhansabhaId));
        if (result.payload) {
          setFilteredBlocks(result.payload);
        }
      } catch (error) {
        setFilteredBlocks([]);
      }
    } else {
      setFilteredBlocks([]);
    }
  };

  // Handle Block selection and fetch related Panchayats
  const handleBlockChange = async (e) => {
    const blockId = e.target.value;
    
    setSelectedBlockId(blockId);
    setSelectedPanchayatId('');
    setSelectedVillageId('');
    setSelectedBoothId('');
    
    if (blockId) {
      try {
        const result = await dispatch(fetchPanchayatsByBlock(blockId));
        if (result.payload) {
          setFilteredPanchayats(result.payload);
        }
      } catch (error) {
        setFilteredPanchayats([]);
      }
    } else {
      setFilteredPanchayats([]);
    }
  };

  // Handle Panchayat selection and fetch related Villages
  const handlePanchayatChange = async (e) => {
    const panchayatId = e.target.value;
    
    setSelectedPanchayatId(panchayatId);
    setSelectedVillageId('');
    setSelectedBoothId('');
    
    if (panchayatId) {
      try {
        const result = await dispatch(fetchVillagesByPanchayat(panchayatId));
        if (result.payload) {
          setFilteredVillages(result.payload);
        }
      } catch (error) {
        setFilteredVillages([]);
      }
    } else {
      setFilteredVillages([]);
    }
  };

  // Handle Village selection and fetch related Booths
  const handleVillageChange = async (e) => {
    const villageId = e.target.value;
    
    setSelectedVillageId(villageId);
    setSelectedBoothId('');
    
    if (villageId) {
      try {
        const result = await dispatch(fetchBoothsByVillage(villageId));
        if (result.payload) {
          setFilteredBooths(result.payload);
        }

        // Auto-select village choosing based on selected village
        const selectedVillage = Array.isArray(filteredVillages) 
          ? filteredVillages.find(v => v.id == villageId)
          : null;
        
        if (selectedVillage && selectedVillage.village_choosing_id) {
          // Auto-set village choosing based on the selected village
          setSelectedVillageChoosingId(selectedVillage.village_choosing_id.toString());
        } else {
          setSelectedVillageChoosingId('');
        }
      } catch (error) {
        setFilteredBooths([]);
      }
    } else {
      setFilteredBooths([]);
    }
  };

  // Handle assign booth
  const handleAssignBooth = (employee, team) => {
    setAssigningEmployee(employee);
    
    // Get team's Lok Sabha and Vidhan Sabha from vidhan_connects
    const connects = team?.vidhan_connects || [];
    const teamLokSabhaId = connects[0]?.loksabha_id || connects[0]?.lok_sabha_id || '';
    const teamVidhanSabhaId = connects[0]?.vidhansabha_id || connects[0]?.vidhan_sabha_id || '';
    
    // Get team connection data for pre-population
    
    // Pre-populate with team's Lok Sabha and Vidhan Sabha (read-only)
    setSelectedLokSabhaId(teamLokSabhaId?.toString() || '');
    setSelectedVidhanSabhaId(teamVidhanSabhaId?.toString() || '');
    
    // Set other fields from employee
    setSelectedBoothId(employee.booth_id?.toString() || '');
    setSelectedBlockId(employee.block_id?.toString() || '');
    setSelectedPanchayatId(employee.panchayat_id?.toString() || '');
    setSelectedVillageId(employee.village_id?.toString() || '');
    setSelectedVillageChoosingId(employee.village_choosing_id?.toString() || '');
    
    // Ensure hierarchy data is loaded when modal opens
    dispatch(fetchLokSabhas(1));
    dispatch(fetchVidhanSabhas(1));
    dispatch(fetchBlocks(1));
    dispatch(fetchPanchayats(1));
    dispatch(fetchVillages(1));
    dispatch(fetchBooths(1));
    dispatch(fetchVillageChoosings());
    
    // Fetch Vidhan Sabhas for the selected Lok Sabha if available
    if (teamLokSabhaId) {
      dispatch(fetchVidhanSabhasByLokSabha(teamLokSabhaId)).then((result) => {
        // Set the filtered Vidhan Sabhas from the result
        if (result.payload) {
          setFilteredVidhanSabhas(result.payload);
        }
        
        // Fetch Blocks for the selected Vidhan Sabha if available
        if (teamVidhanSabhaId) {
          dispatch(fetchBlocksByVidhanSabha(teamVidhanSabhaId)).then((blockResult) => {
            if (blockResult.payload) {
              setFilteredBlocks(blockResult.payload);
            }
            // Show modal after all data is fetched
            setShowAssignModal(true);
          });
        } else {
          setShowAssignModal(true);
        }
      });
    } else {
      setShowAssignModal(true);
    }
  };

  // Handle booth assignment submission
  const handleBoothAssignment = async (e) => {
    e.preventDefault();
    
    if (!assigningEmployee) return;

    const hierarchyData = {
      loksabha_id: selectedLokSabhaId ? parseInt(selectedLokSabhaId) : null,
      vidhansabha_id: selectedVidhanSabhaId ? parseInt(selectedVidhanSabhaId) : null,
      block_id: selectedBlockId ? parseInt(selectedBlockId) : null,
      panchayat_id: selectedPanchayatId ? parseInt(selectedPanchayatId) : null,
      village_id: selectedVillageId ? parseInt(selectedVillageId) : null,
      village_choosing_id: selectedVillageChoosingId ? parseInt(selectedVillageChoosingId) : null,
      booth_id: selectedBoothId ? parseInt(selectedBoothId) : null,
    };

    const result = await dispatch(updateEmployee({ 
      id: assigningEmployee.id, 
      employeeData: hierarchyData
    }));

    if (result && result.meta && result.meta.requestStatus === 'fulfilled') {
      // Update the member details with the new booth assignment
      const updatedEmployee = result.payload;
      
      if (updatedEmployee) {
        setMemberDetails(prev => ({
          ...prev,
          [assigningEmployee.id]: {
            ...prev[assigningEmployee.id],
            ...updatedEmployee,
            booth_id: selectedBoothId ? parseInt(selectedBoothId) : null,
            loksabha_id: selectedLokSabhaId ? parseInt(selectedLokSabhaId) : null,
            vidhansabha_id: selectedVidhanSabhaId ? parseInt(selectedVidhanSabhaId) : null,
            block_id: selectedBlockId ? parseInt(selectedBlockId) : null,
            panchayat_id: selectedPanchayatId ? parseInt(selectedPanchayatId) : null,
            village_id: selectedVillageId ? parseInt(selectedVillageId) : null,
            village_choosing_id: selectedVillageChoosingId ? parseInt(selectedVillageChoosingId) : null,
          }
        }));
        
        // Fetch booth details for the newly assigned booth
        if (selectedBoothId && !boothDetails[selectedBoothId]) {
          fetch(getApiUrl(`/api/booths/${selectedBoothId}`), {
            headers: getAuthHeaders(token),
          })
          .then(res => res.json().catch(() => ({})))
          .then(data => {
            if (data.data || data.booth || data) {
              const booth = data.data || data.booth || data;
              setBoothDetails(prev => ({
                ...prev,
                [selectedBoothId]: booth
              }));
            }
          })
          .catch(error => {
            // Error fetching booth details
          });
        }
      }
      
      setShowAssignModal(false);
      setAssigningEmployee(null);
      setSelectedBoothId('');
      setSelectedLokSabhaId('');
      setSelectedVidhanSabhaId('');
      setSelectedBlockId('');
      setSelectedPanchayatId('');
      setSelectedVillageId('');
      setSelectedVillageChoosingId('');
      setFilteredVidhanSabhas([]);
      setFilteredBlocks([]);
      setFilteredPanchayats([]);
      setFilteredVillages([]);
      setFilteredBooths([]);
    }
  };

  return (
    <div className="component-container">
      <div className="component-header">
        <h1>My Teams</h1>
        <p>View your teams, members, and related connections</p>
      </div>

      <div className="component-content">
        <div className="content-card" style={{ padding: 16 }}>
          {error && (
            <div style={{ color: '#c0392b', marginBottom: 12 }}>Error: {String(error)}. Ensure the role has permission 'view_my_team'.</div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
            <button className="btn btn-secondary" onClick={async () => {
              setLoading(true);
              setError(null);
              try {
                const res = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.MY_TEAMS), {
                  method: 'GET',
                  headers: getAuthHeaders(token),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.message || 'Failed to load my teams');
                const list = data.teams || data.data || [];
                setTeams(Array.isArray(list) ? list : []);
              } catch (e) {
                setError(e.message || 'Network error');
              } finally {
                setLoading(false);
              }
            }}>Refresh</button>
          </div>
          {loading ? (
            <div className="loading-state"><p>Loading teams...</p></div>
          ) : teamsList.length === 0 ? (
            <div className="empty-state"><p>No teams found.</p></div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {teamsList.map((t) => {
                const leader = t.leader || t.team_leader || t.leader_employee || t.leaderEmployee || t.lead || null;
                let members = [];
                if (Array.isArray(t.employees) && t.employees.length) {
                  members = t.employees;
                } else if (Array.isArray(t.team_employees) && t.team_employees.length) {
                  // map team_employee records to employee objects if present
                  members = t.team_employees.map(te => {
                    const empObj = te.employee || te.member || {};
                    const id = empObj.id || te.employee_id || te.emp_id || te.user_id || te.id;
                    return id ? { id, ...empObj } : (empObj.id ? empObj : te);
                  });
                }
                const connects = Array.isArray(t.vidhan_connects) ? t.vidhan_connects : (t.vidhanConnects || t.connects || []);
                const getEmployeeId = (m) => m?.id || m?.employee_id || m?.emp_id || m?.user_id;
                const memberIds = members.map(m => getEmployeeId(m)).filter(Boolean);
                const allLoaded = memberIds.length === 0 || memberIds.every(id => Boolean(memberDetails[id]));
                const teamStatusStyle = getStatusStyles(t.status);
                return (
                  <div key={t.id} className="content-card" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 12, boxShadow: '0 1px 2px rgba(0,0,0,0.04)', background: '#fff' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div>
                        <h2 style={{ margin: 0 }}>{t.team_name || t.name || `Team #${t.id}`}</h2>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 4 }}>
                          <span style={{ padding: '2px 8px', background: teamStatusStyle.bg, color: teamStatusStyle.color, border: `1px solid ${teamStatusStyle.border}`, borderRadius: 9999, fontSize: 12 }}>
                            {t.status || 'active'}
                          </span>
                          {chip(`Members: ${(Array.isArray(t.employees) ? t.employees.length : (Array.isArray(t.team_employees) ? t.team_employees.length : 0))}`, '#eff6ff', '#1d4ed8', '#bfdbfe')}
                          {chip(`Connects: ${(Array.isArray(t.vidhan_connects) ? t.vidhan_connects.length : (Array.isArray(t.vidhanConnects) ? t.vidhanConnects.length : 0))}`, '#f5f3ff', '#6d28d9', '#ddd6fe')}
                        </div>
                        <div style={{ color: '#6b7280', fontSize: 13, marginTop: 4 }}>Created: {t.created_at ? new Date(t.created_at).toLocaleString() : '-'}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input
                          type="text"
                          placeholder="Search members..."
                          value={teamSearchMap[t.id] || ''}
                          onChange={(e) => setTeamSearchMap(prev => ({ ...prev, [t.id]: e.target.value }))}
                          style={{ height: 34, border: '1px solid #e5e7eb', borderRadius: 8, padding: '0 10px', outline: 'none' }}
                        />
                      </div>
                    </div>

                    {/* Left-Right Layout: Team Details and Vidhan Connects */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
                      {/* Left Side: Team Details */}
                          <div>
                        <div style={{ marginBottom: 16 }}>
                          <div style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>
                            Leader: {leader?.emp_name || leader?.name || 'Unknown Leader'}
                          </div>
                        </div>
                      </div>

                      {/* Right Side: Vidhan Connects */}
                      <div>
                        <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>Vidhan Connects</div>
                        {connects.length === 0 && (
                          <div style={{ color: '#6b7280' }}>No connections</div>
                        )}
                        {connects.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {connects.map((c, idx) => {
                              const connect = typeof c === 'string' ? { name: c } : c;
                              
                              // Try to get names from various possible structures
                              const lokSabhaName = connect?.lok_sabha?.loksabha_name || 
                                                 connect?.lok_sabha?.name || 
                                                 connect?.lok_sabha_name || 
                                                 connect?.lokSabha?.loksabha_name ||
                                                 connect?.lokSabha?.name || '';
                                                 
                              const vidhanSabhaName = connect?.vidhan_sabha?.vidhansabha_name || 
                                                    connect?.vidhan_sabha?.name || 
                                                    connect?.vidhan_sabha_name || 
                                                    connect?.vidhanSabha?.vidhansabha_name ||
                                                    connect?.vidhanSabha?.name || 
                                                    connect?.name || 
                                                    connect?.vidhan_name || '';
                              
                              // If we have IDs but no names, show the IDs
                              const lokSabhaId = connect?.loksabha_id || connect?.lok_sabha_id;
                              const vidhanSabhaId = connect?.vidhansabha_id || connect?.vidhan_sabha_id;
                              
                              return (
                                <div key={idx} style={{ 
                                  padding: '8px 12px', 
                                  background: '#f8fafc', 
                                  border: '1px solid #e2e8f0', 
                                  borderRadius: 8, 
                                  fontSize: 12 
                                }}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    {(lokSabhaName || lokSabhaId) && (
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ color: '#64748b', fontWeight: 500 }}>Lok Sabha:</span>
                                        <span style={{ color: '#1e293b', fontWeight: 600 }}>
                                          {lokSabhaName || `ID: ${lokSabhaId}`}
                                        </span>
                                      </div>
                                    )}
                                    {(vidhanSabhaName || vidhanSabhaId) && (
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ color: '#64748b', fontWeight: 500 }}>Vidhan Sabha:</span>
                                        <span style={{ color: '#4338ca', fontWeight: 600 }}>
                                          {vidhanSabhaName || `ID: ${vidhanSabhaId}`}
                                        </span>
                                      </div>
                                    )}
                                    {!lokSabhaName && !vidhanSabhaName && !lokSabhaId && !vidhanSabhaId && (
                                      <span style={{ color: '#4338ca', fontWeight: 600 }}>
                                        {connect?.name || connect?.vidhan_name || `Connection #${idx+1}`}
                                      </span>
                                    )}
                                  </div>
                              </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom: Members Table */}
                    <div style={{ marginTop: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <div style={sectionTitleStyle}>Members ({members.length})</div>
                        <div style={{ fontSize: 12, color: '#9ca3af', fontWeight: 'bold' }}>💡 Scroll horizontally to view all columns →</div>
                      </div>
                      {!allLoaded ? (
                        <div className="modern-table-container" style={{ overflowX: 'auto', width: '100%', maxWidth: '100%' }}>
                          <table className="modern-table" style={{ width: '1400px', minWidth: '1400px' }}>
                            <thead>
                              <tr>
                                <th style={{ width: 60 }}>Sr.No</th>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Actions</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Type</th>
                                <th>Designation</th>
                                <th>Status</th>
                                <th>Joining</th>
                                <th>Booth</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[0,1,2].map((i) => (
                                <tr key={i}>
                                  <td colSpan={11}>
                                    <div style={{ height: 10, background: '#e5e7eb', borderRadius: 6 }} />
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : members.length === 0 ? (
                          <div style={{ color: '#6b7280' }}>No members</div>
                        ) : (
                        <div className="modern-table-container" style={{ overflowX: 'auto', overflowY: 'hidden', WebkitOverflowScrolling: 'touch', display: 'block', border: '1px solid #e5e7eb', borderRadius: 8, width: '100%', maxWidth: '100%' }}>
                          <table className="modern-table" style={{ tableLayout: 'fixed', width: '1400px', minWidth: '1400px', borderCollapse: 'separate', borderSpacing: 0, whiteSpace: 'nowrap' }}>
                            <thead>
                              <tr>
                                <th style={{ width: 60 }}>Sr.No</th>
                                <th style={{ width: 110 }}>Code</th>
                                <th style={{ width: 170 }}>Name</th>
                                <th style={{ width: 120 }}>Actions</th>
                                <th style={{ width: 190 }}>Email</th>
                                <th style={{ width: 130 }}>Phone</th>
                                <th style={{ width: 110 }}>Type</th>
                                <th style={{ width: 150 }}>Designation</th>
                                <th style={{ width: 110 }}>Status</th>
                                <th style={{ width: 110 }}>Joining</th>
                                <th style={{ width: 140 }}>Booth</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(members.filter(m => {
                                const id = getEmployeeId(m);
                                const d = (id && memberDetails[id]) ? memberDetails[id] : m || {};
                                const hay = `${d.emp_code||''} ${d.emp_name||d.name||''} ${d.emp_email||d.email||''} ${d.emp_phone||d.phone||''}`.toLowerCase();
                                const q = (teamSearchMap[t.id] || '').toLowerCase().trim();
                                return q ? hay.includes(q) : true;
                              })).map((m, idx) => (
                                <tr key={getEmployeeId(m) || idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                                  <td>#{idx + 1}</td>
                                  {(() => {
                                    const id = getEmployeeId(m);
                                    const d = (id && memberDetails[id]) ? memberDetails[id] : m || {};
                                    // try multiple common key variants to maximize filled cells
                                    const code = d.emp_code || d.code || d.employee_code || d.empId || d.id || '';
                                    const name = d.emp_name || d.emp_full_name || d.employee_name || d.full_name || d.name || `Emp #${m.id}`;
                                    const email = d.emp_email || d.email || d.email_id || '';
                                    const phone = d.emp_phone || d.phone || d.mobile || d.mobile_no || d.contact_number || '';
                                    const typeName = d.employee_type?.type_name || d.type_name || d.type || '';
                                    const designation = d.emp_designation || d.designation || '';
                                    const status = d.emp_status || d.status || (d.is_active === 0 || d.is_active === 1 ? (d.is_active ? 'active' : 'inactive') : '');
                                    const joinRaw = d.joining_date || d.join_date || d.created_at || '';
                                    const join = joinRaw ? new Date(joinRaw).toLocaleDateString() : '';
                                    const boothName = d.booth?.booth_name || d.booth_name || d.assigned_booth_name || '';
                                    const show = (v) => (v === undefined || v === null || v === '' ? '-' : v);
                                     return (
                                       <>
                                         <td style={cellStyle}>{show(code)}</td>
                                         <td style={cellStyle}>{show(name)}</td>
                                         <td>
                                           {(() => {
                                             const id = getEmployeeId(m);
                                             const d = (id && memberDetails[id]) ? memberDetails[id] : m || {};
                                             
                                             // Get booth details from boothDetails state
                                             const boothInfo = d.booth_id ? boothDetails[d.booth_id] : null;
                                             const boothName = boothInfo?.booth_name || 
                                                             boothInfo?.name || 
                                                             d.booth?.booth_name || 
                                                             d.booth?.name || 
                                                             d.booth_name || 
                                                             d.assigned_booth_name || 
                                                             '';
                                             
                                             // Check if booth_id exists (more reliable than name)
                                             const hasBoothId = d.booth_id && d.booth_id !== null && d.booth_id !== '';
                                             const hasBoothName = boothName && boothName !== '-' && boothName !== '';
                                             const hasBooth = hasBoothId || hasBoothName;
                                             
                                             return (
                                               <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                                 {hasBooth && (
                                                   <div style={{ fontSize: 11, color: '#059669', fontWeight: 'bold' }}>
                                                     {boothName || `Booth #${d.booth_id}`}
                                                   </div>
                                                 )}
                                                 <button
                                                   className="btn btn-outline"
                                                   title={hasBooth ? "Re-assign Booth" : "Assign Booth"}
                                                   style={{ fontSize: 10, padding: '3px 6px' }}
                                                   onClick={() => {
                                                     handleAssignBooth(d, t);
                                                   }}
                                                 >
                                                   {hasBooth ? 'Re-assign' : 'Assign'}
                                                 </button>
                              </div>
                                             );
                                           })()}
                                         </td>
                                         <td style={cellStyle}>{show(email)}</td>
                                         <td style={cellStyle}>{show(phone)}</td>
                                         <td style={cellStyle}>{typeName ? chip(typeName, '#eef2ff', '#4338ca', '#c7d2fe') : '-'}</td>
                                         <td style={cellStyle}>{show(designation)}</td>
                                         <td>
                                           {(() => {
                                             if (!status) return '-';
                                             const { bg, color, border } = getStatusStyles(status);
                                             return <span style={{ padding: '2px 8px', background: bg, color, border: `1px solid ${border}`, borderRadius: 9999, fontSize: 12 }}>{status}</span>;
                                           })()}
                                         </td>
                                         <td style={cellStyle}>{show(join)}</td>
                                         <td style={cellStyle}>{show(boothName)}</td>
                                       </>
                                     );
                                  })()}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {showAssignModal && (
        <div className="modal-overlay" style={{ 
          position: 'fixed', 
          inset: 0, 
          background: 'rgba(0,0,0,0.5)', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          zIndex: 1000,
          backdropFilter: 'blur(4px)'
        }}>
          <div className="modal-card" style={{ 
            width: 800, 
            maxWidth: '95%', 
            maxHeight: '90vh',
            background: '#fff', 
            borderRadius: 16, 
            boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
            overflow: 'hidden'
          }}>
            {/* Header */}
            <div style={{ 
              padding: '20px 24px', 
              borderBottom: '1px solid #f1f5f9', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              background: '#fafbfc'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: '#1e293b' }}>Assign Booth</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: 14, color: '#64748b' }}>
                  {assigningEmployee ? `Assigning booth for ${assigningEmployee.emp_name || assigningEmployee.name || 'Employee'}` : ''}
                </p>
              </div>
              <button 
                className="btn btn-ghost" 
                onClick={() => setShowAssignModal(false)}
                style={{ 
                  width: 32, 
                  height: 32, 
                  borderRadius: 8, 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  fontSize: 16,
                  color: '#64748b'
                }}
              >
                ✕
              </button>
            </div>
            
            {/* Content */}
            <div style={{ padding: 24, overflowY: 'auto', maxHeight: 'calc(90vh - 120px)' }}>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
                gap: 20 
              }}>
                {/* Lok Sabha */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>Lok Sabha *</label>
                  <select 
                    value={selectedLokSabhaId} 
                    onChange={handleLokSabhaChange}
                    disabled={true}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 14,
                      background: '#f9fafb',
                      outline: 'none',
                      transition: 'border-color 0.2s',
                      color: '#6b7280',
                      cursor: 'not-allowed'
                    }}
                  >
                    <option value="">Select Lok Sabha</option>
                    {Array.isArray(lokSabhas) && lokSabhas.map(ls => (
                      <option key={ls.id} value={ls.id}>{ls.loksabha_name || ls.name || `#${ls.id}`}</option>
                    ))}
                  </select>
                </div>

                {/* Vidhan Sabha */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>Vidhan Sabha *</label>
                  <select 
                    value={selectedVidhanSabhaId} 
                    onChange={handleVidhanSabhaChange}
                    disabled={true}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 14,
                      background: '#f9fafb',
                      outline: 'none',
                      transition: 'border-color 0.2s',
                      color: '#6b7280',
                      cursor: 'not-allowed'
                    }}
                  >
                    <option value="">Select Vidhan Sabha</option>
                    {Array.isArray(filteredVidhanSabhas) && filteredVidhanSabhas.map(vs => (
                      <option key={vs.id} value={vs.id}>{vs.vidhansabha_name || vs.name || `#${vs.id}`}</option>
                    ))}
                  </select>
                </div>

                {/* Block */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>Block *</label>
                  <select 
                    value={selectedBlockId} 
                    onChange={handleBlockChange}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 14,
                      background: '#fff',
                      outline: 'none',
                      transition: 'border-color 0.2s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                  >
                    <option value="">Select Block</option>
                    {Array.isArray(filteredBlocks) && filteredBlocks.map(b => (
                      <option key={b.id} value={b.id}>{b.block_name || b.name || `#${b.id}`}</option>
                    ))}
                  </select>
                </div>

                {/* Panchayat */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>Panchayat *</label>
                  <select 
                    value={selectedPanchayatId} 
                    onChange={handlePanchayatChange}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 14,
                      background: '#fff',
                      outline: 'none',
                      transition: 'border-color 0.2s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                  >
                    <option value="">Select Panchayat</option>
                    {Array.isArray(filteredPanchayats) && filteredPanchayats.map(p => (
                      <option key={p.id} value={p.id}>{p.panchayat_name || p.name || `#${p.id}`}</option>
                    ))}
                  </select>
                </div>

                {/* Village */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>Village *</label>
                  <select 
                    value={selectedVillageId} 
                    onChange={handleVillageChange}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 14,
                      background: '#fff',
                      outline: 'none',
                      transition: 'border-color 0.2s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                  >
                    <option value="">Select Village</option>
                    {Array.isArray(filteredVillages) && filteredVillages.map(v => (
                      <option key={v.id} value={v.id}>{v.village_name || v.name || `#${v.id}`}</option>
                    ))}
                  </select>
                </div>

                {/* Village Type */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>Village Type</label>
                  <select 
                    value={selectedVillageChoosingId} 
                    onChange={(e) => setSelectedVillageChoosingId(e.target.value)}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 14,
                      background: '#fff',
                      outline: 'none',
                      transition: 'border-color 0.2s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                  >
                    <option value="">Select Village Type</option>
                    {Array.isArray(villageChoosings) && villageChoosings.map(vc => (
                      <option key={vc.id} value={vc.id}>{vc.name || `#${vc.id}`}</option>
                    ))}
                  </select>
                </div>

                {/* Booth */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ fontSize: 14, fontWeight: 500, color: '#374151' }}>Booth *</label>
                  <select 
                    value={selectedBoothId} 
                    onChange={(e) => setSelectedBoothId(e.target.value)}
                    style={{
                      padding: '12px 16px',
                      border: '1px solid #d1d5db',
                      borderRadius: 8,
                      fontSize: 14,
                      background: '#fff',
                      outline: 'none',
                      transition: 'border-color 0.2s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                  >
                    <option value="">Select Booth</option>
                    {Array.isArray(filteredBooths) && filteredBooths.map(b => (
                      <option key={b.id} value={b.id}>{b.booth_name || b.name || `#${b.id}`}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            
            {/* Footer */}
            <div style={{ 
              padding: '20px 24px', 
              borderTop: '1px solid #f1f5f9', 
              display: 'flex', 
              justifyContent: 'flex-end', 
              gap: 12,
              background: '#fafbfc'
            }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => setShowAssignModal(false)}
                style={{
                  padding: '10px 20px',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 500,
                  border: '1px solid #d1d5db',
                  background: '#fff',
                  color: '#374151',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = '#f9fafb';
                  e.target.style.borderColor = '#9ca3af';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = '#fff';
                  e.target.style.borderColor = '#d1d5db';
                }}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleBoothAssignment}
                style={{
                  padding: '10px 20px',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 500,
                  border: 'none',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: '#fff',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-1px)';
                  e.target.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.5)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                }}
              >
                Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyTeams;


