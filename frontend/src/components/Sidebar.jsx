import React from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { 
  setSidebarCollapsed, 
  setActiveScreen, 
  toggleCategory,
  setExpandedCategories,
} from "../store/slices/uiSlice";
import "./css/Sidebar.css";

const Sidebar = () => {
  const dispatch = useAppDispatch();
  const { 
    sidebarCollapsed, 
    activeScreen, 
    expandedCategories 
  } = useAppSelector((state) => state.ui);
  const { user } = useAppSelector((state) => state.auth);

  const isAdminRole = () => {
    const roleId = user?.role?.id ?? user?.role_id ?? null;
    const roleName = user?.role?.name ?? user?.role_name ?? '';
    // Support array roles as well
    const rolesArray = Array.isArray(user?.roles) ? user.roles : [];
    const hasAdminInArray = rolesArray.some((r) => (r?.id ?? r) === 1);
    const hasAdminByName = roleName.toLowerCase().includes('admin') || roleName.toLowerCase().includes('super');
    
    return roleId === 1 || hasAdminInArray || hasAdminByName;
  };

  const hasPermission = (perm) => {
    // Force admin to see everything
    if (isAdminRole()) {
      return true;
    }
    
    if (!perm) return true; // no perm requirement -> visible
    const perms = user?.role?.permissions || user?.permissions || [];
    
    return perms.some((p) => (p?.name || p) === perm);
  };

  const isTeamLead = () => {
    const uid = user?.id;
    if (!uid) return false;
    if (user?.is_team_lead === true) return true;
    const roleName = String(user?.team_role || '').toLowerCase();
    if (roleName.includes('lead')) return true;
    const teams = user?.teams || user?.my_teams || [];
    const matchFromArray = Array.isArray(teams) && teams.some((t) => {
      const leadId = t?.lead_id ?? t?.team_lead_id ?? t?.leader_id ?? t?.manager_id ?? t?.created_by;
      const leadObjId = t?.lead?.id ?? t?.leader?.id ?? t?.manager?.id;
      return leadId === uid || leadObjId === uid;
    });
    return Boolean(matchFromArray);
  };

  const menuItems = [
    {
      id: 'dashboard',  
      label: 'Dashboard',
      icon: '📋',
      description: 'Your Dashboard',
      perm: 'view_dashboard',
      subItems: []
    },
    {
      id: 'my-dashboard',  
      label: 'My Dashboard',
      icon: '🏠',
      description: 'Personal Dashboard',
      perm: null, // visible for everyone; admins still see but we'll route non-admin here by default
      subItems: []
    },
    {
      id: 'master-data',
      label: 'Master Data',
      icon: '📋',
      description: 'Setup & Configuration',
      perm: null, // Remove permission requirement for category
      subItems: [
        { id: 'employee-management', label: 'Employee Management', icon: '👥', perm: 'view_employee_management' },
        { id: 'caste-ratio', label: 'Caste Ratio', icon: '📊', perm: 'view_caste_ratio' },
        { id: 'village-description', label: 'Village Description', icon: '🏘️', perm: 'view_village_description' }
      ]
    },
    {
      id: 'user-management',
      label: 'User Management',
      icon: '👤',
      description: 'Users & Roles Management',
      perm: 'view_user_management',
      subItems: [
        { id: 'users', label: 'Users', icon: '👥', perm: 'view_user_management' },
        { id: 'role-management', label: 'Role Management', icon: '🔐', perm: 'view_role_management' },
        { id: 'permission-management', label: 'Permission Management', icon: '🛡️', perm: 'view_permission_management' }
      ]
    },
    {
      id: 'parliament',
      label: 'Parliament',
      icon: '🏛️',
      description: 'Parliamentary Management',
      perm: 'view_parliament_management',
      subItems: [
        // { id: 'add-parliament', label: 'Add Parliament', icon: '🏛️', perm: 'view_parliament_management' },
        { id: 'add-lok-sabha', label: 'Add Lok Sabha', icon: '🏛️', perm: 'view_lok_sabha' },
        { id: 'add-vidhan-sabha', label: 'Add Vidhan Sabha', icon: '🏛️', perm: 'view_vidhan_sabha' },
        { id: 'add-block', label: 'Add Block', icon: '🏛️', perm: 'view_blocks' },
        { id: 'add-panchayat', label: 'Add Panchayat', icon: '🏛️', perm: 'view_panchayats' },
        { id: 'add-village', label: 'Add Village', icon: '🏘️', perm: 'view_villages' },
        { id: 'add-booth', label: 'Add Booth', icon: '📊', perm: 'view_booths' }
      ]
    },
    {
      id: 'data-collection',
      label: 'Data Collection & Forms',
      icon: '📝',
      description: 'Forms & Information Gathering',
      perm: 'view_form_builder',
      subItems: [
        { id: 'employee-dashboard', label: 'Employee Dashboard', icon: '📊', perm: 'view_my_forms' },
        { id: 'form-builder', label: 'Form Builder', icon: '🔨', perm: 'view_form_builder' },
        { id: 'form-list', label: 'Form List', icon: '📋', perm: 'view_form_list' },
        { id: 'my-forms', label: 'My Forms', icon: '⭐', perm: 'view_my_forms' },
        { id: 'respondent-table', label: 'Respondent Table', icon: '📋', perm: 'view_respondent_table' },
        { id: 'respondents', label: 'Respondent Management', icon: '👤', perm: 'add_respondents' },
        { id: 'teams', label: 'Teams', icon: '👥', perm: 'view_teams' },
        { id: 'my-team', label: 'My Team', icon: '👤', perm: 'view_my_team' }
      ]
    },
    {
      id: 'analysis-tools',
      label: 'Analysis & Tools',
      icon: '📈',
      description: 'Reports & Performance Tracking',
      perm: 'view_employee_analysis',
      subItems: [
        { id: 'employee-analysis', label: 'Employee Analysis', icon: '👥', perm: 'view_employee_analysis' },
        { id: 'analysis', label: 'Analysis', icon: '🔍', perm: 'view_analysis' },
        { id: 'cache-clear', label: 'Cache Clear', icon: '🗑️', perm: 'view_cache_clear' }
      ]
    },
    {
      id: 'software-setup',
      label: 'Software Setup',
      icon: '⚙️',
      description: 'System Configuration',
      perm: 'view_software_setup',
      subItems: [
        { id: 'education-management', label: 'Add Education', icon: '🎓', perm: 'view_education_management' },
        { id: 'add-caste', label: 'Add Caste', icon: '🏷️', perm: 'view_caste_management' },
        { id: 'employee-types', label: 'Add Employee Types', icon: '🏷️', perm: 'view_employee_types' },
        { id: 'category', label: 'Add Expense', icon: '📂', perm: 'view_category_management' }
      ]
    }
  ];

  const filterByPermissions = (items) => {
    if (isAdminRole()) {
      // Admin sees all categories and items except "My Dashboard"
      return items.filter(item => item.id !== 'my-dashboard');
    }

    return items
      .map(cat => {
        const subItems = (cat.subItems || []).filter(si => hasPermission(si.perm));
        const categoryAllowed = !cat.perm || hasPermission(cat.perm) || subItems.length > 0;
        if (!categoryAllowed) return null;
        // For group categories: hide if they originally had subItems but none are visible
        if ((cat.subItems || []).length > 0 && subItems.length === 0) return null;
        return { ...cat, subItems };
      })
      .filter(Boolean);
  };

  const visibleMenu = filterByPermissions(menuItems);

  // Ensure sidebar categories start collapsed by default on first mount
  React.useEffect(() => {
    if (Array.isArray(expandedCategories) && expandedCategories.length > 0) {
      dispatch(setExpandedCategories([]));
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleSidebar = () => {
    dispatch(setSidebarCollapsed(!sidebarCollapsed));
  };

  const handleCategoryToggle = (categoryId) => {
    dispatch(toggleCategory(categoryId));
  };

  const handleItemClick = (itemId) => {
    dispatch(setActiveScreen(itemId));
  };

  return (
    <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <button 
          className="collapse-btn"
          onClick={handleToggleSidebar}
        >
          {sidebarCollapsed ? '→' : '←'}
        </button>
      </div>
      
      <nav className="sidebar-nav">
        <ul className="nav-list">
          {visibleMenu.map((category) => (
            <li key={category.id} className="nav-category">
              <button
                className={`category-header ${category.id === 'dashboard' ? (activeScreen === 'dashboard' ? 'active' : '') : ''} ${category.id === 'my-dashboard' ? (activeScreen === 'my-dashboard' ? 'active' : '') : ''}`}
                onClick={() => {
                  if (category.id === 'dashboard' || category.id === 'my-dashboard') {
                    handleItemClick(category.id);
                  } else {
                    handleCategoryToggle(category.id);
                  }
                }}
              >
                <span className="category-icon">{category.icon}</span>
                {!sidebarCollapsed && (
                  <>
                    <div className="category-info">
                      <span className="category-label">{category.label}</span>
                      <span className="category-description">{category.description}</span>
                    </div>
                    <span className="expand-icon">
                      {category.id === 'dashboard' || category.id === 'my-dashboard'
                        ? null
                        : expandedCategories.includes(category.id) ? '▼' : '▶'}
                    </span>
                  </>
                )}
              </button>
              
              {expandedCategories.includes(category.id) && !sidebarCollapsed && category.subItems && category.subItems.length > 0 && (
                <ul className="sub-menu">
                  {category.subItems.map((item) => (
                    <li key={item.id} className="sub-item">
                      <button
                        className={`sub-link ${activeScreen === item.id ? 'active' : ''}`}
                        onClick={() => handleItemClick(item.id)}
                      >
                        <span className="sub-icon">{item.icon}</span>
                        <span className="sub-label">{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </nav>
      
      <div className="sidebar-footer">
        <div className="sidebar-info">
          {!sidebarCollapsed && (
            <>
              <div className="version">v1.0.0</div>
              <div className="status">Online</div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
