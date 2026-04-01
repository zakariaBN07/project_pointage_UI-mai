import React, { useState, useEffect } from 'react'
import './App.css'
import logoImg from '../assets/images/logos/ca2e-removebg-preview.png'
import LoginPage from '../features/auth/pages/LoginPage'
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage'
import AdminPage from '../features/dashboard/pages/AdminPage'
import ChargeDAffairePage from '../features/employees/pages/ChargeDAffaires/ChargeDAffairePage'
import IngenieurPage from '../features/employees/pages/Ingenieurs/IngenieurPage'
import IngenieurNewPointagePage from '../features/employees/pages/Ingenieurs/IngenieurNewPointagePage'
import IngenieurListePointagePage from '../features/employees/pages/Ingenieurs/IngenieurListePointagePage'
import EmployeePage from '../features/employees/pages/EmployeePage'
import NotificationPanel from '../features/notifications/components/NotificationBell'
import SettingsPage from '../features/settings/pages/SettingsPage'
import GestionnairesPage from '../features/employees/pages/GestionnairesPage'
import VueGlobalePage from '../features/employees/pages/VueGlobalePage'
import AffairesListPage from '../features/affaires/pages/AffairesListPage'
import CreateAffairePage from '../features/affaires/pages/CreateAffairePage'
import AffaireDetailPage from '../features/affaires/pages/AffaireDetailPage'
import RemarquesPage from '../features/employees/pages/ChargeDAffaires/RemarquesPage'
import { MdHome, MdPeople, MdEventNote, MdSettings, MdAssignment, MdChat, MdPostAdd } from "react-icons/md";

const getRoleKey = (roleValue) => {
  const role = String(roleValue ?? '').trim().toLowerCase();
  if (!role) return '';
  if (role.includes('admin')) return 'admin';
  if (role.includes('charge')) return 'chargeDAffaire';
  // Handle both "ingenieur" and "ingénieur"
  if (role.includes('ingenieur') || role.includes('ingénieur')) return 'ingenieur';
  // Handles "employé" and common encoding issues like "employÃ©"
  if (role.includes('employ')) return 'employe';
  return role;
};

function App() {
  const [user, setUser] = useState(null)
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [selectedAffaireId, setSelectedAffaireId] = useState(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (token) {
      setShowResetPassword(true);
    }
    // No longer checking localStorage on startup to ensure login page is always first
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleResetComplete = () => {
    setShowResetPassword(false);
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  if (showResetPassword) {
    return <ResetPasswordPage onResetComplete={handleResetComplete} />;
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  const roleKey = getRoleKey(user?.role);

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <img
            src={logoImg}
            alt="Logo"
            className="logo-icon"
            onClick={() => setCurrentPage('dashboard')}
          />
        </div>
        <nav className="sidebar-nav">
          <div
            className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`}
            onClick={() => setCurrentPage('dashboard')}
            style={{ cursor: 'pointer' }}
          >
            <MdHome size={20} />
            <span>Tableau de bord</span>
          </div>

          {/* Projects */}
          {(roleKey === 'chargeDAffaire' || roleKey === 'admin' || roleKey === 'ingenieur') && (
            <div
              className={`nav-item ${currentPage === 'affaires' ? 'active' : ''}`}
              onClick={() => setCurrentPage('affaires')}
              style={{ cursor: 'pointer' }}
            >
              <MdAssignment size={20} />
              <span>Affaires</span>
            </div>
          )}

          {roleKey === 'ingenieur' && (
            <>
              <div
                className={`nav-item ${currentPage === 'liste-pointage' ? 'active' : ''}`}
                onClick={() => setCurrentPage('liste-pointage')}
                style={{ cursor: 'pointer' }}
              >
                <MdEventNote size={20} />
                <span>Liste pointage</span>
              </div>
              <div
                className={`nav-item ${currentPage === 'new-pointage' ? 'active' : ''}`}
                onClick={() => {
                  setSelectedAffaireId(null)
                  setCurrentPage('new-pointage')
                }}
                style={{ cursor: 'pointer' }}
              >
                <MdPostAdd size={20} />
                <span>Nouveau pointage</span>
              </div>
            </>
          )}

          {roleKey === 'chargeDAffaire' && (
            <div
              className={`nav-item ${currentPage === 'remarque' ? 'active' : ''}`}
              onClick={() => setCurrentPage('remarque')}
              style={{ cursor: 'pointer' }}
            >
              <MdChat size={20} />
              <span>Remarques</span>
            </div>
          )}

          {/* Espace Employee */}
          {roleKey === 'employe' && (
            <div
              className={`nav-item ${currentPage === 'employee' ? 'active' : ''}`}
              onClick={() => setCurrentPage('employee')}
              style={{ cursor: 'pointer' }}
            >
              <MdPeople size={20} />
              <span>Espace Employé</span>
            </div>
          )}

          {(roleKey === 'chargeDAffaire' || roleKey === 'admin' || roleKey === 'ingenieur') && (
            <div
              className={`nav-item ${currentPage === 'parametre' ? 'active' : ''}`}
              onClick={() => setCurrentPage('parametre')}
              style={{ cursor: 'pointer' }}
            >
              <MdSettings size={20} />
              <span>Paramètres</span>
            </div>
          )}

          {roleKey === 'admin' && (
            <>
              <div
                className={`nav-item ${currentPage === 'lists' ? 'active' : ''}`}
                onClick={() => setCurrentPage('lists')}
                style={{ cursor: 'pointer' }}
              >
                <MdPeople size={20} />
                <span>Gestionnaires</span>
              </div>
              <div
                className={`nav-item ${currentPage === 'pointage' ? 'active' : ''}`}
                onClick={() => setCurrentPage('pointage')}
                style={{ cursor: 'pointer' }}
              >
                <MdEventNote size={20} />
                <span>Pointages</span>
              </div>
            </>
          )}
        </nav>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-actions">
            {(roleKey === 'admin' || roleKey === 'chargeDAffaire' || roleKey === 'ingenieur') && (
              <NotificationPanel user={user} />
            )}
            <div className="user-profile">
              <div className="user-info">
                <span className="user-name">{user.name || user.username}</span>
                <span className="user-role">{user.role}</span>
              </div>
              <button onClick={handleLogout} className="logout-btn">
                Déconnexion
              </button>
            </div>
          </div>
        </header>

        <main className="content-body">
          {currentPage === 'affaires' && (roleKey === 'chargeDAffaire' || roleKey === 'admin' || roleKey === 'ingenieur') ? (
            <AffairesListPage
              setCurrentPage={setCurrentPage}
              canManage={roleKey !== 'ingenieur'}
              pageTitle={roleKey === 'ingenieur' ? 'Mes affaires' : 'Affaire Monitoring'}
              onSelectAffaire={(affaireId, affaireData) => {
                const resolvedAffaireId =
                  affaireData?.id
                  || affaireData?.AffaireId
                  || affaireId
                  || affaireData?.affaireNumero
                  || affaireData?.codeAffaire

                setSelectedAffaireId(resolvedAffaireId)
                setCurrentPage('affaire-detail')
              }}
              onEditAffaire={(affaireId) => {
                setSelectedAffaireId(affaireId)
                setCurrentPage('edit-affaire')
              }}
            />
          ) : currentPage === 'liste-pointage' && roleKey === 'ingenieur' ? (
            <IngenieurListePointagePage
              user={user}
              onCreatePointage={(affaireNumero = null) => {
                setSelectedAffaireId(affaireNumero)
                setCurrentPage('new-pointage')
              }}
            />
          ) : currentPage === 'new-pointage' && roleKey === 'ingenieur' ? (
            <IngenieurNewPointagePage user={user} setCurrentPage={setCurrentPage} selectedAffaireId={selectedAffaireId} />
          ) : currentPage === 'create-affaire' && (roleKey === 'chargeDAffaire' || roleKey === 'admin') ? (
            <CreateAffairePage setCurrentPage={setCurrentPage} />
          ) : currentPage === 'edit-affaire' && (roleKey === 'chargeDAffaire' || roleKey === 'admin') && selectedAffaireId ? (
            <CreateAffairePage 
              setCurrentPage={setCurrentPage} 
              AffaireId={selectedAffaireId} 
              mode="edit" 
            />
          ) : currentPage === 'affaire-detail' && (roleKey === 'chargeDAffaire' || roleKey === 'admin' || roleKey === 'ingenieur') && selectedAffaireId ? (
            <AffaireDetailPage
              AffaireId={selectedAffaireId}
              user={user}
              onCreatePointage={(affaireId) => {
                setSelectedAffaireId(affaireId)
                setCurrentPage('new-pointage')
              }}
              onBack={() => setCurrentPage('affaires')}
            />
          ) : currentPage === 'parametre' && (roleKey === 'admin' || roleKey === 'chargeDAffaire' || roleKey === 'ingenieur') ? (
            <SettingsPage user={user} />
          ) : currentPage === 'lists' && roleKey === 'admin' ? (
            <GestionnairesPage />
          ) : currentPage === 'pointage' && roleKey === 'admin' ? (
            <VueGlobalePage />
          ) : currentPage === 'remarque' && roleKey === 'chargeDAffaire' ? (
            <RemarquesPage user={user} />
          ) : (
            <>
              {roleKey === 'admin' && <AdminPage />}
              {roleKey === 'chargeDAffaire' && <ChargeDAffairePage user={user} />}
              {roleKey === 'ingenieur' && <IngenieurPage user={user} setCurrentPage={setCurrentPage} />}
              {roleKey === 'employe' && <EmployeePage user={user} />}
            </>
          )}
        </main>
      </div>
    </div >

  )
}

export default App
