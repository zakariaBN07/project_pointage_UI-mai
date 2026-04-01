import React, { useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { NotificationContext, normalizeNotificationId, normalizeNotificationRole } from '../NotificationContext';
import './Notification.css';
import { FaBell, FaRegBell } from "react-icons/fa";

const NotificationPanel = ({ user }) => {
  const { notifications, dismissNotification, clearNotificationsByIds } = useContext(NotificationContext);
  const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';
  // Each role uses the correct API endpoint:
  // - chargeDAffaire imports/updates via /api/charge-daffaire
  // - admin reads via /api/ingenieur (sees all employees)
  const API_CDA = `${API_BASE}/charge-daffaire`;

  const currentUserRole = normalizeNotificationRole(user?.role);
  const currentUserId = normalizeNotificationId(user?.id);

  // Filter notifications by current user's role and optional specific recipient id
  const visibleNotifications = notifications.filter(n => {
    if (normalizeNotificationRole(n.recipientRole) !== currentUserRole) return false;
    if (normalizeNotificationId(n.recipientId) && normalizeNotificationId(n.recipientId) !== currentUserId) return false;
    return true;
  });

  const [isOpen, setIsOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  const getLegacyRowValue = (row, keys) => {
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(row, key)) {
        return row[key];
      }
    }
    return undefined;
  };

  const getTimeAgo = (timestamp) => {
    const seconds = Math.floor((new Date() - timestamp) / 1000);
    if (seconds < 60) return "À l'instant";
    if (seconds < 3600) return `Il y a ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `Il y a ${Math.floor(seconds / 3600)}h`;
    return `Il y a ${Math.floor(seconds / 86400)}j`;
  };

  /**
   * Chargé d'Affaire: imports pointage sent by an Ingénieur.
   * The Ingénieur passes raw DB employee objects (camelCase fields).
   * We match by matricule and PATCH the employee with fresh pointage values.
   */
  const handleImportToManager = async () => {
    if (!selectedNotification || !selectedNotification.data || isUploading) return;

    const rows = selectedNotification.data;
    if (!window.confirm(`Voulez-vous importer le pointage de ${rows.length} employé(s) dans votre liste ?`)) return;

    setIsUploading(true);
    try {
      const response = await fetch(`${API_CDA}/employees?chargeDAffaireId=${user.id}`);
      if (!response.ok) throw new Error("Erreur lors de la récupération des employés");
      const dbEmployees = await response.json();

      let successCount = 0;
      for (const row of rows) {
        // Detect format: raw DB object (from Ingenieur) vs Excel row (from legacy admin export)
        const isRawObject = 'matricule' in row || 'totHrsTravaillees' in row;

        const matricule = String(
          isRawObject ? (row.matricule || '') : (row['Matricule'] || '')
        ).trim();

        const empInDb = dbEmployees.find(e => String(e.matricule || '').trim() === matricule);
        if (!empInDb) continue;

        const updatedData = isRawObject
          ? {
              ...empInDb,
              status: row.status || empInDb.status,
              totHrsTravaillees: row.totHrsTravaillees ?? empInDb.totHrsTravaillees,
              nbrJrsTravaillees: row.nbrJrsTravaillees ?? empInDb.nbrJrsTravaillees,
              nbrJrsAbsence: row.nbrJrsAbsence ?? empInDb.nbrJrsAbsence,
              totHrsDimanche: row.totHrsDimanche ?? empInDb.totHrsDimanche,
              nbrJrsFeries: row.nbrJrsFeries ?? empInDb.nbrJrsFeries,
              nbrJrsFeriesTravailes: row.nbrJrsFeriesTravailes ?? empInDb.nbrJrsFeriesTravailes,
              nbrJrsConges: row.nbrJrsConges ?? empInDb.nbrJrsConges,
              nbrJrsDeplacementsMaroc: row.nbrJrsDeplacementsMaroc ?? empInDb.nbrJrsDeplacementsMaroc,
              nbrJrsPaniers: row.nbrJrsPaniers ?? empInDb.nbrJrsPaniers,
              nbrJrsDetente: row.nbrJrsDetente ?? empInDb.nbrJrsDetente,
              nbrJrsDeplacementsExpatrie: row.nbrJrsDeplacementsExpatrie ?? empInDb.nbrJrsDeplacementsExpatrie,
              nbrJrsRecuperation: row.nbrJrsRecuperation ?? empInDb.nbrJrsRecuperation,
              nbrJrsMaladie: row.nbrJrsMaladie ?? empInDb.nbrJrsMaladie,
              chantierAtelier: row.chantierAtelier || empInDb.chantierAtelier,
              chargeDAffaireId: user.id,
            }
          : {
              // Legacy Excel-formatted row
              ...empInDb,
              status: getLegacyRowValue(row, ['Statut']) || 'En attente',
              totHrsTravaillees: (typeof row['Hrs travailées'] === 'string')
                ? parseFloat(row['Hrs travailées'].replace('h', ''))
                : (row['Hrs travailées'] || 0),
              nbrJrsTravaillees: row['Jrs travaillés'] || 0,
              affaireNumero: row['Affaire N°'] || '-',
              client: row['Client'] || '-',
              site: row['Site'] || '-',
              plannedHours: row['Heures Planifiées'] || 0,
              chargeDAffaireId: user.id,
            };

        await fetch(`${API_CDA}/employees/${empInDb.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedData),
        });
        successCount++;
      }

      alert(`Importation terminée : ${successCount} employé(s) mis à jour dans votre liste.`);
      dismissNotification(selectedNotification.id);
      setSelectedNotification(null);
    } catch (error) {
      console.error("Error importing to manager:", error);
      alert("Une erreur est survenue lors de l'importation.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="notification-widget">
      <button
        className="notification-bell"
        onClick={() => setIsOpen(!isOpen)}
        title="Notifications"
      >
        <span className="bell-icon">
          {visibleNotifications.length > 0 ? <FaBell /> : <FaRegBell />}
        </span>
        {visibleNotifications.length > 0 && (
          <span className="notification-badge">{visibleNotifications.length}</span>
        )}
      </button>

      {isOpen && createPortal(
        <div className="notification-modal-overlay" role="dialog" aria-modal="true">
          <div className="notification-modal">
            <div className="notification-modal-header">
              <h2>📬 Notifications</h2>
              <button className="notification-modal-close" onClick={() => setIsOpen(false)} title="Fermer">✕</button>
            </div>

            <div className="notification-modal-toolbar">
              {visibleNotifications.length > 0 && (
                <button className="clear-btn" onClick={() => clearNotificationsByIds(visibleNotifications.map(n => n.id))}>
                  🗑️ Effacer tout
                </button>
              )}
            </div>

            <div className="notification-modal-content">
              {visibleNotifications.length === 0 ? (
                <div className="empty-notifications-large">
                  <span>✓</span>
                  <p>Aucune notification</p>
                </div>
              ) : (
                <div className="notifications-grid">
                  {visibleNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`notification-card notification-${notification.type} ${notification.data ? 'has-action' : ''}`}
                      onClick={() => notification.data && setSelectedNotification(notification)}
                    >
                      <div className="notification-card-header">
                        <h3>
                          {typeof notification.message === 'object'
                            ? (notification.message.message || 'Notification')
                            : notification.message}
                        </h3>
                        <button
                          className="card-dismiss-btn"
                          onClick={(e) => { e.stopPropagation(); dismissNotification(notification.id); }}
                          title="Fermer"
                        >✕</button>
                      </div>

                      {notification.senderName && (
                        <div className="notification-card-sender">
                          De : <strong>{notification.senderName}</strong>
                          {notification.senderRole && (
                            <span style={{ marginLeft: '6px', opacity: 0.7, fontSize: '0.8em' }}>
                              ({notification.senderRole === 'ingenieur'
                                ? 'Ingénieur'
                                : notification.senderRole === 'chargeDAffaire'
                                ? "Chargé d'Affaire"
                                : notification.senderRole})
                            </span>
                          )}
                        </div>
                      )}

                      <div className="notification-card-footer">
                        <span className="card-time">{getTimeAgo(notification.timestamp)}</span>
                        {notification.data && (
                          <span className="card-action-badge">
                            {currentUserRole === 'chargeDAffaire' && notification.category === 'pointage_submission'
                              ? '📥 Importer le pointage'
                              : currentUserRole === 'admin'
                              ? '📊 Voir le rapport'
                              : '📊 Voir détail'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {selectedNotification && selectedNotification.data && createPortal(
        <div className="notification-detail-overlay" onClick={() => setSelectedNotification(null)} role="dialog" aria-modal="true">
          <div className="notification-detail-modal" onClick={e => e.stopPropagation()}>
            <div className="detail-modal-header">
              <div className="detail-modal-header-info">
                <h2>📊 Détail du Rapport</h2>
                <p>
                  {typeof selectedNotification.message === 'object'
                    ? (selectedNotification.message.message || 'Notification')
                    : selectedNotification.message}
                </p>
                {selectedNotification.senderName && (
                  <p style={{ fontSize: '0.85em', opacity: 0.8, marginTop: '4px' }}>
                    Envoyé par : <strong>{selectedNotification.senderName}</strong>
                  </p>
                )}
              </div>
              <button className="detail-modal-close" onClick={() => setSelectedNotification(null)} title="Fermer">✕</button>
            </div>

            <div className="detail-modal-content">
              <div className="detail-table-container">
                <table className="detail-table">
                  <thead>
                    <tr>
                      {selectedNotification.data.length > 0 &&
                        Object.keys(selectedNotification.data[0]).map((key) => <th key={key}>{key}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedNotification.data.map((row, index) => (
                      <tr key={index}>
                        {Object.values(row).map((value, i) => (
                          <td key={i}>{value != null ? String(value) : '-'}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="detail-modal-footer">
              <span className="detail-total-count">
                Total : {selectedNotification.data.length} employé(s)
              </span>
              {/* Only Chargé d'Affaire can import pointage submissions from Ingénieurs */}
              {currentUserRole === 'chargeDAffaire' && selectedNotification.category === 'pointage_submission' && (
                <button
                  className="save-btn-alt"
                  onClick={handleImportToManager}
                  disabled={isUploading}
                  style={{ marginLeft: '1rem' }}
                >
                  {isUploading ? '⏳ Import en cours...' : '📥 Importer dans ma liste'}
                </button>
              )}
              <button
                className="cancel-btn-alt"
                onClick={() => setSelectedNotification(null)}
                style={{ marginLeft: '0.5rem' }}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default NotificationPanel;
