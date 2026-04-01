import React, { useEffect, useState } from 'react';
import { FaEdit, FaTrash, FaExclamationTriangle, FaCheckCircle, FaProjectDiagram , FaSearch } from 'react-icons/fa';
import { AffairesApi } from '../../../services/affaires';
import '../styles/AffairesList.css';

/**
 * Shared affaires page for admin, chargé d'affaire and ingénieur
 */
const AffairesListPage = ({
  setCurrentPage,
  onSelectAffaire,
  onEditAffaire,
  canManage = true,
  pageTitle = 'Affaire Monitoring'
}) => {
  const [Affaires, setAffaires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all'); // all, behind
  const [searchQuery, setSearchQuery] = useState('');

  const handleDeleteAffaire = async (AffaireId) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce projet ? Cette action est irréversible.')) {
      return;
    }

    try {
      setLoading(true);
      await AffairesApi.deleteAffaire(AffaireId);
      setAffaires(prev => prev.filter(p => (p.id || p.AffaireId) !== AffaireId));
      setError(null);
    } catch (err) {
      setError("Erreur lors de la suppression: " + err.message);
    } finally {
      setLoading(false);
    }
  };
  
  // Pagination state
  const [currentPageNum, setCurrentPageNum] = useState(1);
  const AffairesPerPage = 10; // More items per page for table view

  useEffect(() => {
    const fetchAffaires = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await AffairesApi.listAffaires();
        console.log( data);
        // Sort Affaires: monitored first, then by codeAffaire
        const sortedData = [...data].sort((a, b) => {
          if (a.isMonitored && !b.isMonitored) return -1;
          if (!a.isMonitored && b.isMonitored) return 1;
          return String(a.codeAffaire || '').localeCompare(String(b.codeAffaire || ''), undefined, { numeric: true });
        });
        setAffaires(sortedData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAffaires();
  }, []);

  const filteredAffaires = Affaires.filter(p => {
    const matchesFilter = filter === 'behind' ? p.timeExceedsProgress : true;
    const query = searchQuery.toLowerCase().trim();
    if (!query) return matchesFilter;

    const matchesSearch = 
      (p.name && p.name.toLowerCase().includes(query)) || 
      (p.affaireNumero && p.affaireNumero.toString().toLowerCase().includes(query)) ||
      (p.codeAffaire && p.codeAffaire.toString().toLowerCase().includes(query));
    
    return matchesFilter && matchesSearch;
  });

  // Calculate counts for badges
  const behindCount = Affaires.filter(p => p.timeExceedsProgress).length;

  // Pagination calculation
  const totalPages = Math.ceil(filteredAffaires.length / AffairesPerPage);
  const indexOfLastAffaire = currentPageNum * AffairesPerPage;
  const indexOfFirstAffaire = indexOfLastAffaire - AffairesPerPage;
  const currentAffaires = filteredAffaires.slice(indexOfFirstAffaire, indexOfLastAffaire);

  const handlePageChange = (pageNumber) => {
    setCurrentPageNum(pageNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reset to first page when filter or search changes
  useEffect(() => {
    setCurrentPageNum(1);
  }, [filter, searchQuery]);

  return (
    <div className="Affaires-page">
      <div className="page-header">
        <h1>{pageTitle}</h1>
        {canManage && (
          <button
            className="btn btn-primary"
            onClick={() => setCurrentPage('create-affaire')}
          >
            + New Affaire
          </button>
        )}
      </div>

      <div className="filter-actions-row">
        <div className="filter-bar">
          <button
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Affaires ({Affaires.length})
          </button>
          <button
            className={`filter-btn ${filter === 'behind' ? 'active' : ''}`}
            onClick={() => setFilter('behind')}
          >
            Behind Schedule ({behindCount})
          </button>
        </div>

        <div className="search-box-premium">
          <FaSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button 
              className="clear-search-btn" 
              onClick={() => setSearchQuery('')}
              title="Clear search"
            >
              &times;
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="loading-container">
          <div className="loader"></div>
          <p>Loading Affaires...</p>
        </div>
      )}
      
      {error && <div className="error-message">Error: {error}</div>}

      {!loading && !error && filteredAffaires.length === 0 && (
        <div className="empty-state">
          <p>No Affaires {filter === 'behind' ? 'behind schedule' : 'yet'}</p>
          {filter === 'all' && canManage && (
            <button
              className="btn btn-primary"
              onClick={() => setCurrentPage('create-affaire')}
            >
              Create First Affaire
            </button>
          )}
        </div>
      )}

      {!loading && !error && filteredAffaires.length > 0 && (
        <>
          <div className="table-container-premium">
            <table className="Affaires-table">
              <thead>
                <tr>
                  <th>Identification</th>
                  <th>Client / Resp.</th>
                  <th>Status</th>
                  <th>Progress</th>
                  <th>Hours (Cons./Plan.)</th>
                  <th>Remaining</th>
                </tr>
              </thead>
              <tbody>
                {currentAffaires.map((Affaire) => (
                  <tr
                    key={Affaire.AffaireId || Affaire.id || Affaire.codeAffaire}
                    className="clickable-row"
                    onClick={() => onSelectAffaire?.(Affaire.id || Affaire.AffaireId, Affaire)}
                  >
                    <td>
                      <div className="Affaire-info-cell">
                        <div className="Affaire-icon-mini">
                          <FaProjectDiagram  />
                        </div>
                        <div className="Affaire-titles-mini">
                          <span className="Affaire-name-main">{Affaire.name}</span>
                          <span className="Affaire-code-sub">#{Affaire.affaireNumero}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="client-cell">
                        <span className="client-name-main">{Affaire.username || 'N/A'}</span>
                      </div>
                    </td>
                    <td>
                      <div className={`status-badge-mini ${Affaire.timeExceedsProgress ? 'behind' : 'on-track'}`}>
                        {Affaire.timeExceedsProgress ? (
                          <><FaExclamationTriangle /> <span>Behind</span></>
                        ) : (
                          <><FaCheckCircle /> <span>On Track</span></>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="progress-cell-mini">
                        <div className="progress-track-mini">
                          <div 
                            className={`progress-fill-mini ${Affaire.timeExceedsProgress ? 'warning' : ''}`} 
                            style={{ width: `${Math.min(Affaire.progressPercent, 100)}%` }}
                          />
                        </div>
                        <span className="progress-percentage-mini">{Number(Affaire.progressPercent).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td>
                      <div className="hours-cell">
                        <span className="consumed">{Number(Affaire.consumedHours).toFixed(1)}</span>
                        <span className="hours-separator">/</span>
                        <span className="planned">{Number(Affaire.plannedHours).toFixed(1)}h</span>
                      </div>
                    </td>
                    <td>
                      <span className="remaining-hours-text">
                        {Number(Affaire.remainingHours).toFixed(1)}h
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination-wrapper">
              <button 
                className="pagination-arrow"
                onClick={() => handlePageChange(currentPageNum - 1)}
                disabled={currentPageNum === 1}
              >
                &larr; Préc
              </button>
              
              <div className="page-numbers">
                {(() => {
                  const pages = [];
                  const leftSide = Math.max(1, currentPageNum - 2);
                  const rightSide = Math.min(totalPages, currentPageNum + 2);

                  // Always show page 1
                  if (leftSide > 1) {
                    pages.push(1);
                    if (leftSide > 2) pages.push('...');
                  }

                  // Show pages around current
                  for (let i = leftSide; i <= rightSide; i++) {
                    pages.push(i);
                  }

                  // Always show last page
                  if (rightSide < totalPages) {
                    if (rightSide < totalPages - 1) pages.push('...');
                    pages.push(totalPages);
                  }

                  return pages.map((p, i) => (
                    p === '...' ? (
                      <span key={`ellipsis-${i}`} className="pagination-ellipsis">...</span>
                    ) : (
                      <button
                        key={p}
                        className={`page-number ${currentPageNum === p ? 'active' : ''}`}
                        onClick={() => handlePageChange(p)}
                      >
                        {p}
                      </button>
                    )
                  ));
                })()}
              </div>

              <button 
                className="pagination-arrow"
                onClick={() => handlePageChange(currentPageNum + 1)}
                disabled={currentPageNum === totalPages}
              >
                Suiv &rarr;
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AffairesListPage;
