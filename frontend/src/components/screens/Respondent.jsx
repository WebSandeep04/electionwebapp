import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchRespondents,
  createRespondent,
  updateRespondent,
  deleteRespondent,
  bulkDeleteRespondents,
  clearRespondentError,
  clearRespondentSuccess,
  setRespondentPage,
} from '../../store/slices/respondentSlice';
import { fetchCasteCategories } from '../../store/slices/casteCategorySlice';
import { fetchCastes, fetchCastesByCategory } from '../../store/slices/casteSlice';
import { fetchEducations } from '../../store/slices/educationSlice';
import { fetchLokSabhas } from '../../store/slices/lokSabhaSlice';
import { fetchVidhanSabhas, fetchVidhanSabhasByLokSabha } from '../../store/slices/vidhanSabhaSlice';
import { fetchBlocks, fetchBlocksByVidhanSabha } from '../../store/slices/blockSlice';
import { fetchPanchayats, fetchPanchayatsByBlock } from '../../store/slices/panchayatSlice';
import { fetchVillages, fetchVillagesByPanchayat } from '../../store/slices/villageSlice';
import { fetchBooths, fetchBoothsByVillage } from '../../store/slices/boothSlice';
import { fetchPanchayatChoosings } from '../../store/slices/panchayatChoosingSlice';
import { fetchVillageChoosings } from '../../store/slices/villageChoosingSlice';
import { fetchForms } from '../../store/slices/formSlice';
import { getUser } from '../../store/slices/authSlice';
import { hasPermission } from '../../utils/permissions';
import './css/Respondent.css';

const PlusIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>);
const EditIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="m18.5 2.5 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>);
const DeleteIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="m19,6v14a2,2 0 0,1 -2,2H7a2,2 0 0,1 -2,-2V6m3,0V4a2,2 0 0,1 2,-2h4a2,2 0 0,1 2,2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>);
const RefreshIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23,4 23,10 17,10"/><polyline points="1,20 1,14 7,14"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15"/></svg>);
const SearchIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>);
const FilterIcon = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22,3 2,3 10,12.46 10,19 14,21 14,12.46"/></svg>);
const CloseIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>);

const Respondent = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const { items, pagination, loading, error, success } = useSelector((s) => s.respondents);

  const { categories: casteCategories = [] } = useSelector((s) => s.casteCategories || {});
  const { castes = [] } = useSelector((s) => s.caste || {});
  const { items: educations = [] } = useSelector((s) => s.educations || {});
  const { lokSabhas = [] } = useSelector((s) => s.lokSabha || {});
  const { vidhanSabhas = [] } = useSelector((s) => s.vidhanSabha || {});
  const { blocks = [] } = useSelector((s) => s.block || {});
  const { panchayats = [] } = useSelector((s) => s.panchayat || {});
  const { villages = [] } = useSelector((s) => s.village || {});
  const { booths = [] } = useSelector((s) => s.booth || {});
  const { panchayatChoosings = [] } = useSelector((s) => s.panchayatChoosing || {});
  const { villageChoosings = [] } = useSelector((s) => s.villageChoosing || {});
  const { items: forms = [] } = useSelector((s) => s.forms || {});

  const canAddRespondents = user && hasPermission(user, 'add_respondents');
  const canManageRespondents = user && hasPermission(user, 'manage_respondents');

  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [filters, setFilters] = useState({ 
    sort_by: 'created_at', 
    sort_order: 'desc',
    loksabha_id: '',
    vidhansabha_id: '',
    block_id: '',
    panchayat_id: '',
    village_id: '',
    booth_id: '',
    caste_category_id: '',
    caste_id: '',
    gender: '',
    status: ''
  });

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
    panchayat_choosing_id: '',
    panchayat_id: '',
    village_choosing_id: '',
    village_id: '',
    booth_id: '',
    form_id: '',
    form_responses: {},
    status: 'pending',
    notes: ''
  });

  // Fetch data on component mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token && !user) {
      dispatch(getUser());
    }
    
    if (token) {
      dispatch(fetchRespondents({ page: 1, search, ...filters }));
      dispatch(fetchCasteCategories());
      dispatch(fetchCastes());
      dispatch(fetchEducations());
      dispatch(fetchLokSabhas(1));
      dispatch(fetchVidhanSabhas(1));
      dispatch(fetchBlocks(1));
      dispatch(fetchPanchayats(1));
      dispatch(fetchVillages(1));
      dispatch(fetchBooths(1));
      dispatch(fetchPanchayatChoosings());
      dispatch(fetchVillageChoosings());
      dispatch(fetchForms({ per_page: 100 }));
    }
  }, []);

  // Clear success/error messages
  useEffect(() => {
    if (success) setTimeout(() => dispatch(clearRespondentSuccess()), 3000);
  }, [success, dispatch]);
  
  useEffect(() => {
    if (error) setTimeout(() => dispatch(clearRespondentError()), 3000);
  }, [error, dispatch]);

  // Handle hierarchy changes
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
      await dispatch(fetchVidhanSabhasByLokSabha(loksabhaId));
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
      await dispatch(fetchBlocksByVidhanSabha(vidhansabhaId));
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
      await dispatch(fetchPanchayatsByBlock(blockId));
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
      await dispatch(fetchVillagesByPanchayat(panchayatId));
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
      await dispatch(fetchBoothsByVillage(villageId));
    }
  };

  // Handle Caste Category selection and fetch related Castes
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
      // If no category selected, fetch all castes
      try {
        await dispatch(fetchCastes());
      } catch (error) {
        // Error fetching all castes
      }
    }
  };

  const openCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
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
      panchayat_choosing_id: '',
      panchayat_id: '',
      village_choosing_id: '',
      village_id: '',
      booth_id: '',
      form_id: '',
      form_responses: {},
      status: 'pending',
      notes: ''
    });
    setShowModal(true);
  };

  const openEdit = (row) => {
    setIsEditing(true);
    setEditingId(row.id);
    setFormData({
      name: row.name || '',
      father_name: row.father_name || '',
      phone: row.phone || '',
      email: row.email || '',
      gender: row.gender || 'male',
      date_of_birth: row.date_of_birth || '',
      age: row.age || '',
      address: row.address || '',
      caste_category_id: row.caste_category_id || '',
      caste_id: row.caste_id || '',
      education_id: row.education_id || '',
      loksabha_id: row.loksabha_id || '',
      vidhansabha_id: row.vidhansabha_id || '',
      block_id: row.block_id || '',
      panchayat_choosing_id: row.panchayat_choosing_id || '',
      panchayat_id: row.panchayat_id || '',
      village_choosing_id: row.village_choosing_id || '',
      village_id: row.village_id || '',
      booth_id: row.booth_id || '',
      form_id: row.form_id || '',
      form_responses: row.form_responses || {},
      status: row.status || 'pending',
      notes: row.notes || ''
    });
    setShowModal(true);
  };

  const submitForm = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) return;
    
    if (isEditing) {
      await dispatch(updateRespondent({ id: editingId, payload: formData }));
    } else {
      await dispatch(createRespondent(formData));
    }
    
    setShowModal(false);
    dispatch(fetchRespondents({ page: 1, search, ...filters }));
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this respondent?')) return;
    await dispatch(deleteRespondent(id));
    dispatch(fetchRespondents({ page: pagination.current_page, search, ...filters }));
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!window.confirm(`Delete ${selectedIds.length} respondent(s)?`)) return;
    await dispatch(bulkDeleteRespondents(selectedIds));
    setSelectedIds([]);
    dispatch(fetchRespondents({ page: pagination.current_page, search, ...filters }));
  };

  const handlePage = (page) => {
    dispatch(setRespondentPage(page));
    dispatch(fetchRespondents({ page, search, ...filters }));
  };

  const handleRefresh = () => {
    dispatch(fetchRespondents({ page: pagination.current_page, search, ...filters }));
  };

  const handleFilterChange = (name, value) => {
    setFilters(prev => ({ ...prev, [name]: value }));
    dispatch(fetchRespondents({ page: 1, search, ...filters, [name]: value }));
  };

  // Handle filter caste category change and fetch related castes
  const handleFilterCasteCategoryChange = async (categoryId) => {
    setFilters(prev => ({
      ...prev,
      caste_category_id: categoryId,
      caste_id: '' // Clear caste filter when category changes
    }));

    if (categoryId) {
      try {
        await dispatch(fetchCastesByCategory(categoryId));
      } catch (error) {
        // Error fetching castes by category for filter
      }
    } else {
      // If no category selected, fetch all castes
      try {
        await dispatch(fetchCastes());
      } catch (error) {
        // Error fetching all castes for filter
      }
    }

    // Update respondents with new filter
    dispatch(fetchRespondents({ page: 1, search, ...filters, caste_category_id: categoryId, caste_id: '' }));
  };

  const clearAllFilters = () => {
    setFilters({ 
      sort_by: 'created_at', 
      sort_order: 'desc',
      loksabha_id: '',
      vidhansabha_id: '',
      block_id: '',
      panchayat_id: '',
      village_id: '',
      booth_id: '',
      caste_category_id: '',
      caste_id: '',
      gender: '',
      status: ''
    });
    setSearch('');
    dispatch(fetchRespondents({ page: 1 }));
  };

  const toggleSelection = (id) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map(item => item.id));
    }
  };

  const generatePageNumbers = () => {
    const pages = [];
    const current = pagination.current_page;
    const last = pagination.last_page;
    
    if (current > 3) {
      pages.push(1);
      if (current > 4) pages.push('...');
    }
    
    for (let i = Math.max(1, current - 1); i <= Math.min(last, current + 1); i++) {
      pages.push(i);
    }
    
    if (current < last - 2) {
      if (current < last - 3) pages.push('...');
      pages.push(last);
    }
    
    return pages;
  };

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      dispatch(fetchRespondents({ page: 1, search, ...filters }));
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [search]);

  const getStatusBadgeClass = (status) => {
    switch(status) {
      case 'verified': return 'badge-success';
      case 'pending': return 'badge-warning';
      case 'rejected': return 'badge-danger';
      default: return 'badge-secondary';
    }
  };

  return (
    <div className="respondent">
      <div className="resp-header">
        <div className="header-content">
          <h1>Respondent Management</h1>
          <p>Manage survey respondents and their information</p>
        </div>
        <div className="header-actions">
          {selectedIds.length > 0 && canManageRespondents && (
            <button 
              className="btn btn-danger bulk-delete-btn"
              onClick={handleBulkDelete}
              disabled={loading}
            >
              <DeleteIcon />
              Delete Selected ({selectedIds.length})
            </button>
          )}
          {canAddRespondents && (
            <button 
              className="btn btn-primary add-btn"
              onClick={openCreate}
              disabled={loading}
            >
              <PlusIcon />
              Add Respondent
            </button>
          )}
        </div>
      </div>

      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="search-filters-section">
        <div className="search-box">
          <SearchIcon />
          <input 
            type="text" 
            placeholder="Search by name, phone, or father's name..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            disabled={loading} 
          />
        </div>
        <button 
          className="btn btn-secondary filter-toggle" 
          onClick={() => setFilters(f => ({ ...f, _show: !f._show }))} 
          disabled={loading}
        >
          <FilterIcon />
          Filters
        </button>
      </div>

      {filters._show && (
        <div className="advanced-filters">
          <div className="filter-row">
            <div className="filter-group">
              <label>Gender</label>
              <select 
                value={filters.gender} 
                onChange={(e) => handleFilterChange('gender', e.target.value)} 
                disabled={loading}
              >
                <option value="">All Genders</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Status</label>
              <select 
                value={filters.status} 
                onChange={(e) => handleFilterChange('status', e.target.value)} 
                disabled={loading}
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Caste Category</label>
              <select 
                value={filters.caste_category_id} 
                onChange={(e) => handleFilterCasteCategoryChange(e.target.value)} 
                disabled={loading}
              >
                <option value="">All Categories</option>
                {(casteCategories || []).map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label>Caste</label>
              <select 
                value={filters.caste_id} 
                onChange={(e) => handleFilterChange('caste_id', e.target.value)} 
                disabled={loading || !filters.caste_category_id}
              >
                <option value="">
                  {!filters.caste_category_id ? 'Select a category first' : 'All Castes'}
                </option>
                {(castes || []).map(caste => (
                  <option key={caste.id} value={caste.id}>{caste.caste}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="filter-row">
            <div className="filter-group">
              <label>Lok Sabha</label>
              <select 
                value={filters.loksabha_id} 
                onChange={(e) => handleFilterChange('loksabha_id', e.target.value)} 
                disabled={loading}
              >
                <option value="">All Lok Sabhas</option>
                {(lokSabhas || []).map(ls => (
                  <option key={ls.id} value={ls.id}>{ls.loksabha_name || ls.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label>Vidhan Sabha</label>
              <select 
                value={filters.vidhansabha_id} 
                onChange={(e) => handleFilterChange('vidhansabha_id', e.target.value)} 
                disabled={loading}
              >
                <option value="">All Vidhan Sabhas</option>
                {(vidhanSabhas || []).map(vs => (
                  <option key={vs.id} value={vs.id}>{vs.vidhansabha_name || vs.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label>Block</label>
              <select 
                value={filters.block_id} 
                onChange={(e) => handleFilterChange('block_id', e.target.value)} 
                disabled={loading}
              >
                <option value="">All Blocks</option>
                {(blocks || []).map(block => (
                  <option key={block.id} value={block.id}>{block.block_name || block.name}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label>Village</label>
              <select 
                value={filters.village_id} 
                onChange={(e) => handleFilterChange('village_id', e.target.value)} 
                disabled={loading}
              >
                <option value="">All Villages</option>
                {(villages || []).map(village => (
                  <option key={village.id} value={village.id}>{village.village_name || village.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="filter-row">
            <div className="filter-group">
              <label>Sort By</label>
              <select 
                value={filters.sort_by} 
                onChange={(e) => handleFilterChange('sort_by', e.target.value)} 
                disabled={loading}
              >
                <option value="created_at">Created Date</option>
                <option value="name">Name</option>
                <option value="phone">Phone</option>
                <option value="status">Status</option>
              </select>
            </div>
            <div className="filter-group">
              <label>Order</label>
              <select 
                value={filters.sort_order} 
                onChange={(e) => handleFilterChange('sort_order', e.target.value)} 
                disabled={loading}
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>
            <button className="btn btn-outline" onClick={clearAllFilters} disabled={loading}>
              Clear Filters
            </button>
          </div>
        </div>
      )}

      <div className="resp-list-section">
        <div className="list-header">
          <div className="list-header-left">
            <h2>Respondents</h2>
            <div className="pagination-info">
              Showing {((pagination.current_page - 1) * pagination.per_page) + 1} to {Math.min(pagination.current_page * pagination.per_page, pagination.total)} of {pagination.total} respondents
            </div>
          </div>
          <div className="list-header-right">
            <button 
              className="btn btn-secondary refresh-btn" 
              onClick={handleRefresh} 
              disabled={loading}
            >
              <RefreshIcon />
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="modern-table-container">
          <table className="modern-table">
            <thead>
              <tr>
                {canManageRespondents && (
                  <th className="checkbox-cell">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.length === items.length && items.length > 0}
                      onChange={toggleSelectAll}
                    />
                  </th>
                )}
                <th>ID</th>
                <th>Name</th>
                <th>Father's Name</th>
                <th>Phone</th>
                <th>Gender</th>
                <th>Age</th>
                <th>Caste</th>
                <th>Village</th>
                <th>Status</th>
                <th>Created</th>
                {canManageRespondents && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {(items || []).map((row) => (
                <tr key={row.id}>
                  {canManageRespondents && (
                    <td className="checkbox-cell">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleSelection(row.id)}
                      />
                    </td>
                  )}
                  <td className="id-cell">#{row.id}</td>
                  <td className="name-cell">{row.name}</td>
                  <td>{row.father_name || '-'}</td>
                  <td>{row.phone}</td>
                  <td className="capitalize">{row.gender}</td>
                  <td>{row.age || '-'}</td>
                  <td>{row.caste?.caste || '-'}</td>
                  <td>{row.village?.village_name || row.village?.name || '-'}</td>
                  <td>
                    <span className={`badge ${getStatusBadgeClass(row.status)}`}>
                      {row.status}
                    </span>
                  </td>
                  <td>{new Date(row.created_at).toLocaleDateString()}</td>
                  {canManageRespondents && (
                    <td className="actions-cell">
                      <button 
                        className="btn btn-icon btn-edit" 
                        onClick={() => openEdit(row)} 
                        title="Edit"
                      >
                        <EditIcon />
                      </button>
                      <button 
                        className="btn btn-icon btn-delete" 
                        onClick={() => handleDelete(row.id)} 
                        title="Delete"
                      >
                        <DeleteIcon />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pagination && pagination.last_page > 1 && pagination.total > 0 && (
        <div className="pagination-section">
          <div className="pagination-info">Page {pagination.current_page} of {pagination.last_page}</div>
          <div className="pagination-controls">
            <button 
              className="btn btn-outline pagination-btn" 
              onClick={() => handlePage(pagination.current_page - 1)} 
              disabled={pagination.current_page <= 1}
            >
              Previous
            </button>
            <div className="page-numbers">
              {generatePageNumbers().map((page, idx) => (
                <button 
                  key={idx} 
                  className={`page-btn ${page === pagination.current_page ? 'active' : ''}`} 
                  onClick={() => typeof page === 'number' && handlePage(page)} 
                  disabled={page === '...'}
                >
                  {page}
                </button>
              ))}
            </div>
            <button 
              className="btn btn-outline pagination-btn" 
              onClick={() => handlePage(pagination.current_page + 1)} 
              disabled={pagination.current_page >= pagination.last_page}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal modal-large">
            <div className="modal-header">
              <h2>{isEditing ? 'Edit Respondent' : 'Add New Respondent'}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            <form className="modal-form" onSubmit={submitForm}>
              {/* Basic Details Section */}
              <div className="form-section">
                <h3>Basic Details</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="name">Name *</label>
                    <input 
                      id="name"
                      type="text"
                      value={formData.name} 
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                      required 
                      placeholder="Enter name"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="father_name">Father's Name</label>
                    <input 
                      id="father_name"
                      type="text"
                      value={formData.father_name} 
                      onChange={(e) => setFormData({ ...formData, father_name: e.target.value })} 
                      placeholder="Enter father's name"
                    />
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="phone">Phone *</label>
                    <input 
                      id="phone"
                      type="tel"
                      value={formData.phone} 
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })} 
                      required 
                      placeholder="Enter phone number"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="email">Email</label>
                    <input 
                      id="email"
                      type="email"
                      value={formData.email} 
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                      placeholder="Enter email"
                    />
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="gender">Gender *</label>
                    <select 
                      id="gender"
                      value={formData.gender} 
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })} 
                      required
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
                      type="date"
                      value={formData.date_of_birth} 
                      onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} 
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="age">Age</label>
                    <input 
                      id="age"
                      type="number"
                      value={formData.age} 
                      onChange={(e) => setFormData({ ...formData, age: e.target.value })} 
                      placeholder="Enter age"
                      min="0"
                      max="150"
                    />
                  </div>
                </div>
                
                <div className="form-group">
                  <label htmlFor="address">Address</label>
                  <textarea 
                    id="address"
                    value={formData.address} 
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })} 
                    rows={2}
                    placeholder="Enter address"
                  />
                </div>
              </div>

              {/* Caste & Education Section */}
              <div className="form-section">
                <h3>Caste & Education</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="caste_category_id">Caste Category</label>
                    <select 
                      id="caste_category_id"
                      value={formData.caste_category_id} 
                      onChange={handleCasteCategoryChange} 
                    >
                      <option value="">Select Category (Optional)</option>
                      {(casteCategories || []).map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="caste_id">Caste</label>
                    <select 
                      id="caste_id"
                      value={formData.caste_id} 
                      onChange={(e) => setFormData({ ...formData, caste_id: e.target.value })}
                      disabled={!formData.caste_category_id}
                    >
                      <option value="">
                        {!formData.caste_category_id ? 'Select a category first' : 'Select Caste (Optional)'}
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
                  <div className="form-group">
                    <label htmlFor="education_id">Education</label>
                    <select 
                      id="education_id"
                      value={formData.education_id} 
                      onChange={(e) => setFormData({ ...formData, education_id: e.target.value })} 
                    >
                      <option value="">Select Education (Optional)</option>
                      {(educations || []).map(edu => (
                        <option key={edu.id} value={edu.id}>{edu.education_name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Location Hierarchy Section */}
              <div className="form-section">
                <h3>Location Details</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="loksabha_id">Lok Sabha</label>
                    <select 
                      id="loksabha_id"
                      value={formData.loksabha_id} 
                      onChange={handleLokSabhaChange} 
                    >
                      <option value="">Select Lok Sabha (Optional)</option>
                      {(lokSabhas || []).map(ls => (
                        <option key={ls.id} value={ls.id}>{ls.loksabha_name || ls.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="vidhansabha_id">Vidhan Sabha</label>
                    <select 
                      id="vidhansabha_id"
                      value={formData.vidhansabha_id} 
                      onChange={handleVidhanSabhaChange} 
                      disabled={!formData.loksabha_id}
                    >
                      <option value="">Select Vidhan Sabha (Optional)</option>
                      {(vidhanSabhas || []).map(vs => (
                        <option key={vs.id} value={vs.id}>{vs.vidhansabha_name || vs.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="block_id">Block</label>
                    <select 
                      id="block_id"
                      value={formData.block_id} 
                      onChange={handleBlockChange} 
                      disabled={!formData.vidhansabha_id}
                    >
                      <option value="">Select Block (Optional)</option>
                      {(blocks || []).map(block => (
                        <option key={block.id} value={block.id}>{block.block_name || block.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="panchayat_id">Panchayat</label>
                    <select 
                      id="panchayat_id"
                      value={formData.panchayat_id} 
                      onChange={handlePanchayatChange} 
                      disabled={!formData.block_id}
                    >
                      <option value="">Select Panchayat (Optional)</option>
                      {(panchayats || []).map(panchayat => (
                        <option key={panchayat.id} value={panchayat.id}>{panchayat.panchayat_name || panchayat.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="village_id">Village</label>
                    <select 
                      id="village_id"
                      value={formData.village_id} 
                      onChange={handleVillageChange} 
                      disabled={!formData.panchayat_id}
                    >
                      <option value="">Select Village (Optional)</option>
                      {(villages || []).map(village => (
                        <option key={village.id} value={village.id}>{village.village_name || village.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="booth_id">Booth</label>
                    <select 
                      id="booth_id"
                      value={formData.booth_id} 
                      onChange={(e) => setFormData({ ...formData, booth_id: e.target.value })} 
                      disabled={!formData.village_id}
                    >
                      <option value="">Select Booth (Optional)</option>
                      {(booths || []).map(booth => (
                        <option key={booth.id} value={booth.id}>{booth.booth_name || booth.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Additional Info Section */}
              <div className="form-section">
                <h3>Additional Information</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="status">Status</label>
                    <select 
                      id="status"
                      value={formData.status} 
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })} 
                    >
                      <option value="pending">Pending</option>
                      <option value="verified">Verified</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="form_id">Survey Form (Optional)</label>
                    <select 
                      id="form_id"
                      value={formData.form_id} 
                      onChange={(e) => setFormData({ ...formData, form_id: e.target.value })} 
                    >
                      <option value="">No Form Selected</option>
                      {(forms || []).map(form => (
                        <option key={form.id} value={form.id}>{form.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="form-group">
                  <label htmlFor="notes">Notes</label>
                  <textarea 
                    id="notes"
                    value={formData.notes} 
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })} 
                    rows={3}
                    placeholder="Enter any additional notes"
                  />
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : isEditing ? 'Update Respondent' : 'Create Respondent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Respondent;

