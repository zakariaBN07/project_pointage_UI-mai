import React, { useContext, useState } from 'react';
import {
  NotificationContext,
  normalizeNotificationId,
  normalizeNotificationRole
} from '../../../notifications/NotificationContext';
import './Historique.css';

const Historique = ({ user }) => {
  const { history, deleteFromHistory, deleteMultipleFromHistory } = useContext(NotificationContext);
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [filter, setFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const currentUserRole = normalizeNotificationRole(user?.role);
  const currentUserId = normalizeNotificationId(user?.id);

  const visibleHistory = history.filter((notification) => {
    const recipientRole = normalizeNotificationRole(notification.recipientRole);
    const recipientId = normalizeNotificationId(notification.recipientId);
    const senderId = normalizeNotificationId(notification.senderId);

    const isRecipient =
      recipientRole === currentUserRole &&
      (!recipientId || recipientId === currentUserId);

    const isSender = senderId && senderId === currentUserId;

    return isRecipient || isSender;
  });

  const getTimeAgo = (timestamp) => {
    if (!timestamp) return 'Date inconnue';
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return 'Date inconnue';

    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return "A l'instant";
    if (seconds < 3600) return `Il y a ${Math.floor(seconds / 60)} min`;
    if (seconds < 86400) return `Il y a ${Math.floor(seconds / 3600)}h`;
    if (seconds < 604800) return `Il y a ${Math.floor(seconds / 86400)}j`;
    return `Il y a ${Math.floor(seconds / 604800)}sem`;
  };

  const filteredHistory = filter === 'all'
    ? visibleHistory
    : visibleHistory.filter(notification => notification.type === filter);

  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage);
  const paginatedHistory = filteredHistory.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setCurrentPage(1);
    setSelectedIds([]);
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(paginatedHistory.map(notification => notification.id));
      return;
    }
    setSelectedIds([]);
  };

  const handleSelectOne = (e, id) => {
    e.stopPropagation();
    if (e.target.checked) {
      setSelectedIds(prev => [...prev, id]);
      return;
    }
    setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
  };

  const handleDeleteSelected = () => {
    if (!window.confirm(`Supprimer les ${selectedIds.length} notifications selectionnees ?`)) {
      return;
    }

    deleteMultipleFromHistory(selectedIds);
    setSelectedIds([]);
    if (paginatedHistory.length === selectedIds.length && currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleClearHistory = () => {
    if (!window.confirm("Etes-vous sur de vouloir effacer tout l'historique visible ?")) {
      return;
    }

    deleteMultipleFromHistory(visibleHistory.map(notification => notification.id));
    setSelectedIds([]);
    setCurrentPage(1);
  };

  const FILTERS = [
    { key: 'all', label: 'Tous', cls: '' },
    { key: 'info', label: 'Infos', cls: 'info' },
    { key: 'success', label: 'Succes', cls: 'success' },
    { key: 'warning', label: 'Avertissements', cls: 'warning' },
    { key: 'error', label: 'Erreurs', cls: 'error' },
  ];

  return (
    <>
      <div className="historique-container">
        <div className="historique-header">
          <h2>Historique des Notifications</h2>
          <div className="historique-header-actions">
            {selectedIds.length > 0 && (
              <button onClick={handleDeleteSelected} className="delete-selected-btn">
                Supprimer la selection ({selectedIds.length})
              </button>
            )}
            {visibleHistory.length > 0 && (
              <button onClick={handleClearHistory} className="clear-history-btn">
                Tout effacer
              </button>
            )}
          </div>
        </div>

        {visibleHistory.length === 0 ? (
          <div className="hist-empty">
            <p>Aucune notification dans l'historique</p>
          </div>
        ) : (
          <>
            <div className="hist-filter-row">
              <div className="hist-filter-bar">
                {FILTERS.map(({ key, label, cls }) => {
                  const count = key === 'all'
                    ? visibleHistory.length
                    : visibleHistory.filter(notification => notification.type === key).length;

                  return (
                    <button
                      key={key}
                      onClick={() => handleFilterChange(key)}
                      className={`hist-filter-btn ${cls} ${filter === key ? 'active' : ''}`}
                    >
                      {label} <span style={{ opacity: 0.7 }}>({count})</span>
                    </button>
                  );
                })}
              </div>

              {paginatedHistory.length > 0 && (
                <div className="hist-select-all">
                  <label>
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={selectedIds.length === paginatedHistory.length && paginatedHistory.length > 0}
                    />
                    Tout selectionner
                  </label>
                </div>
              )}
            </div>

            <div className="hist-list">
              {filteredHistory.length === 0 ? (
                <div className="hist-empty">
                  <p>Aucune notification de ce type</p>
                </div>
              ) : (
                <>
                  {paginatedHistory.map((notification) => (
                    <div
                      key={notification.id}
                      className={`hist-card type-${notification.type} ${notification.data ? 'clickable' : ''} ${selectedIds.includes(notification.id) ? 'selected' : ''}`}
                      onClick={() => notification.data && setSelectedNotification(notification)}
                    >
                      <div className="hist-card-checkbox" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(notification.id)}
                          onChange={(e) => handleSelectOne(e, notification.id)}
                        />
                      </div>
                      <div className="hist-card-content">
                        <div className="hist-card-top">
                          <h3 className="hist-card-message">
                            {typeof notification.message === 'object'
                              ? (notification.message.message || 'Notification')
                              : notification.message}
                          </h3>
                          <div className="hist-card-meta">
                            <span className="hist-time-badge">{getTimeAgo(notification.timestamp)}</span>
                            <button
                              className="hist-delete-btn"
                              title="Supprimer"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm('Supprimer cette notification ?')) {
                                  deleteFromHistory(notification.id);
                                  setSelectedIds(prev => prev.filter(id => id !== notification.id));
                                }
                              }}
                            >
                              x
                            </button>
                          </div>
                        </div>
                        {notification.senderName && (
                          <div className="hist-card-sender">
                            De {notification.senderName}
                          </div>
                        )}
                        <div className="hist-card-footer">
                          <span className={`hist-type-badge ${notification.type}`}>
                            {notification.type}
                          </span>
                          {notification.data && (
                            <span className="hist-detail-link">Voir detail</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {totalPages > 1 && (
                    <div className="hist-pagination">
                      <button
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(prev => prev - 1)}
                        className="pagination-btn"
                      >
                        Precedent
                      </button>

                      <div className="pagination-pages">
                        {[...Array(totalPages)].map((_, i) => (
                          <button
                            key={i + 1}
                            onClick={() => setCurrentPage(i + 1)}
                            className={`pagination-page-btn ${currentPage === i + 1 ? 'active' : ''}`}
                          >
                            {i + 1}
                          </button>
                        ))}
                      </div>

                      <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(prev => prev + 1)}
                        className="pagination-btn"
                      >
                        Suivant
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>

      {selectedNotification && selectedNotification.data && (
        <div className="hist-modal-overlay" onClick={() => setSelectedNotification(null)}>
          <div className="hist-modal" onClick={(e) => e.stopPropagation()}>
            <button className="hist-modal-close" onClick={() => setSelectedNotification(null)}>x</button>
            <h2>Detail de la notification</h2>
            <span className="hist-modal-subtitle">
              {typeof selectedNotification.message === 'object'
                ? (selectedNotification.message.message || 'Notification')
                : selectedNotification.message}
            </span>

            <div className="hist-detail-table-wrap">
              <table className="hist-detail-table">
                <thead>
                  <tr>
                    {selectedNotification.data.length > 0 &&
                      Object.keys(selectedNotification.data[0]).map((key) => (
                        <th key={key}>{key}</th>
                      ))}
                  </tr>
                </thead>
                <tbody>
                  {selectedNotification.data.map((row, index) => (
                    <tr key={index}>
                      {Object.values(row).map((value, i) => (
                        <td key={i}>{value}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="hist-modal-footer">
              Total : <strong>{selectedNotification.data.length}</strong> element(s)
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Historique;
