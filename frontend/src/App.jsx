import React from 'react';
import { useAppSelector, useAppDispatch } from './store/hooks';
import { setActiveScreen } from './store/slices/uiSlice';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import NotificationToast from './components/NotificationToast';
import Login from './components/Login';
import Dashboard from './components/screens/Dashboard';
import Analytics from './components/screens/Analytics';
import Users from './components/screens/Users';
import Settings from './components/screens/Settings';
import RoleManagement from './components/screens/RoleManagement';
import PermissionManagement from './components/screens/PermissionManagement';

// Master Data Components
import EmployeeManagement from './components/screens/EmployeeManagement';
import AddCaste from './components/screens/AddCaste';
import CasteRatio from './components/screens/CasteRatio';
import VillageDescription from './components/screens/VillageDescription';
import EducationManagement from './components/screens/EducationManagement';
import AddParliament from './components/screens/AddParliament';
import ExpenseCategoryManagement from './components/screens/ExpenseCategoryManagement';
import EmployeeTypes from './components/screens/EmployeeTypes';

// Parliament Components
import AddLokSabha from './components/screens/AddLokSabha';
import AddVidhanSabha from './components/screens/AddVidhanSabha';
import AddBlock from './components/screens/AddBlock';
import AddPanchayat from './components/screens/AddPanchayat';
import AddVillage from './components/screens/AddVillage';
import AddBooth from './components/screens/AddBooth';

// Data Collection Components
import FormBuilder from './components/screens/FormBuilder';
import FormList from './components/screens/FormList';
import RespondentTable from './components/screens/RespondentTable';
import Respondent from './components/screens/Respondent';
import Teams from './components/screens/Teams';
import MyTeams from './components/screens/MyTeams';
import MyForms from './components/screens/MyForms';

// Analysis Components
import EmployeeAnalysis from './components/screens/EmployeeAnalysis';
import Analysis from './components/screens/Analysis';
import CacheClear from './components/screens/CacheClear';
import MyDashboard from './components/screens/MyDashboard';
import FormFill from './components/screens/FormFill';

// Employee Survey Components
import EmployeeDashboard from './components/screens/EmployeeDashboard';
import SurveyBasicDetails from './components/screens/SurveyBasicDetails';
import SurveyForm from './components/screens/SurveyForm';
import EmployeeResponses from './components/screens/EmployeeResponses';

import './App.css';
import './components/css/Components.css';

function App() {
  const dispatch = useAppDispatch();
  const { activeScreen } = useAppSelector((state) => state.ui);
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  // Default landing: non-admin -> My Dashboard, admin -> Dashboard
  React.useEffect(() => {
    if (!user) return;
    const roleName = String(user?.role?.name || user?.role_name || '').toLowerCase();
    const roleId = user?.role?.id ?? user?.role_id ?? null;
    const rolesArray = Array.isArray(user?.roles) ? user.roles : [];
    const hasAdminInArray = rolesArray.some((r) => (r?.name || r)?.toString().toLowerCase().includes('admin'));
    const isAdmin = roleId === 1 || roleName.includes('admin') || roleName.includes('super') || hasAdminInArray;

    // Redirect defaults based on role only when we're on the opposite default
    if (isAdmin && activeScreen === 'my-dashboard') {
      dispatch(setActiveScreen('dashboard'));
    } else if (!isAdmin && activeScreen === 'dashboard') {
      dispatch(setActiveScreen('my-dashboard'));
    }
  }, [user, activeScreen, dispatch]);

  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return (
      <>
        <Login />
        <NotificationToast />
      </>
    );
  }

  const isAdmin = () => {
    const roleName = String(user?.role?.name || user?.role_name || '').toLowerCase();
    const roleId = user?.role?.id ?? user?.role_id ?? null;
    const rolesArray = Array.isArray(user?.roles) ? user.roles : [];
    const hasAdminInArray = rolesArray.some((r) => (r?.name || r)?.toString().toLowerCase().includes('admin'));
    return roleId === 1 || roleName.includes('admin') || roleName.includes('super') || hasAdminInArray;
  };

  const renderContent = () => {
    switch (activeScreen) {
      // Legacy components
      case 'dashboard':
        return <Dashboard />;
      case 'my-dashboard':
        return <MyDashboard />;
      case 'analytics':
        return <Analytics />;
      case 'users':
        return <Users />;
      case 'role-management':
        return <RoleManagement />;
      case 'permission-management':
        return <PermissionManagement />;
      case 'settings':
        return <Settings />;
      
      // Master Data Components
      case 'employee-management':
        return <EmployeeManagement />;
      case 'add-caste':
        return <AddCaste />;
      case 'caste-ratio':
        return <CasteRatio />;
      case 'village-description':
        return <VillageDescription />;
      case 'education-management':
        return <EducationManagement />;
      case 'category':
        return <ExpenseCategoryManagement />;
      case 'employee-types':
        return <EmployeeTypes />;
      
      // Parliament Components
      case 'add-parliament':
        return <AddParliament />;
      case 'add-lok-sabha':
        return <AddLokSabha />;
      case 'add-vidhan-sabha':
        return <AddVidhanSabha />;
      case 'add-block':
        return <AddBlock />;
      case 'add-panchayat':
        return <AddPanchayat />;
      case 'add-village':
        return <AddVillage />;
      case 'add-booth':
        return <AddBooth />;
      
      // Data Collection Components
      case 'form-builder':
        return <FormBuilder />;
      case 'form-list':
        return <FormList />;
      
      case 'respondent-table':
        return <RespondentTable />;
      case 'respondents':
        return <Respondent />;
      case 'my-forms':
        return <MyForms />;
      case 'teams':
        return <Teams />;
      case 'my-team':
        return <MyTeams />;
      
      // Analysis Components
      case 'employee-analysis':
        return <EmployeeAnalysis />;
      case 'analysis':
        return <Analysis />;
      case 'cache-clear':
        return <CacheClear />;
      case 'form-fill':
        return <FormFill />;
      
      // Employee Survey Components
      case 'employee-dashboard':
        return <EmployeeDashboard />;
      case 'survey-basic-details':
        return <SurveyBasicDetails />;
      case 'survey-form':
        return <SurveyForm />;
      case 'employee-responses':
        return <EmployeeResponses />;
      
      default:
        // For non-admin users, default to My Dashboard; admins default to Dashboard
        return isAdmin() ? <Dashboard /> : <MyDashboard />;
    }
  };

  return (
    <div className="app">
      <Sidebar />
      <div className="main-content">
        <Header />
        <main className="content-area">
          {renderContent()}
        </main>
      </div>
      <NotificationToast />
    </div>
  );
}

export default App;
