import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FaChevronLeft,
  FaChevronRight,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
  FaProjectDiagram,
  FaUserTie,
  FaClock,
  FaCheckCircle,
  FaHourglassHalf,
  FaUsers,
  FaCalendarAlt,
  FaExclamationTriangle,

} from 'react-icons/fa';
import './VueGlobale.css';

const VueGlobalePage = () => {
  const API_ADMIN = import.meta.env.VITE_APP_API_ADMIN_URL;
  const API_EMPLOYEE = import.meta.env.VITE_APP_API_EMPLOYEE_URL;
  const API_AFFAIRES = import.meta.env.VITE_APP_API_AFFAIRES_URL || 'http://localhost:8081/api/affaires';
  const [gestionnaires, setGestionnaires] = useState([]);
  const [allPointage, setAllPointage] = useState([]);
  const [affaireMetrics, setAffaireMetrics] = useState({});
  const [pointageLoading, setPointageLoading] = useState(false);

  // ─── Formatting Helpers ───────────────────────────────────────────────
  const formatHours = (h) => (h == null || parseFloat(h) === 0) ? '0h' : `${Math.round(h)}h`;
  const formatDays = (d) => (d == null || parseFloat(d) === 0) ? 0 : Math.max(1, Math.round(d));

  const [filterManagers, setFilterManagers] = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterSiteWorkshop, setFilterSiteWorkshop] = useState('');
  const [filterMinHours, setFilterMinHours] = useState('');
  const [filterMinDays, setFilterMinDays] = useState('');
  const [managerDropdownOpen, setManagerDropdownOpen] = useState(false);
  const managerDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (managerDropdownRef.current && !managerDropdownRef.current.contains(e.target)) {
        setManagerDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchGestionnaires = async () => {
    try {
      const response = await fetch(`${API_ADMIN}/gestionnaires`);
      if (response.ok) {
        const data = await response.json();
        const sanitizedData = data.map(({ password, ...rest }) => rest);
        setGestionnaires(sanitizedData);
        return sanitizedData;
      }
    } catch (error) {
      console.error("Error fetching gestionnaires:", error);
    }
    return [];
  };

  const fetchAffaireMetrics = async () => {
    try {
      const response = await fetch(`${API_AFFAIRES}`);
      if (response.ok) {
        const data = await response.json();
        const metricsMap = {};
        data.forEach(affaire => {
          const key = affaire.codeAffaire || affaire.affaireNumero;
          if (key) {
            metricsMap[key] = affaire;
          }
        });
        setAffaireMetrics(metricsMap);
      }
    } catch (error) {
      console.error("Error fetching affaire metrics:", error);
    }
  };

  const fetchAllPointage = async (gestList) => {
    try {
      setPointageLoading(true);
      const response = await fetch(`${API_EMPLOYEE}/employees`);
      if (response.ok) {
        const data = await response.json();
        const managerMap = Object.fromEntries((gestList || gestionnaires).map(g => [g.id, g.name]));
        const seen = new Set();
        const enriched = data
          .filter(emp => {
            if (emp.role !== 'employé' && emp.role) return false;
            const safeName = String(emp.name || emp.nom || '').toLowerCase().trim();
            const safeMatricule = String(emp.matricule || '').toLowerCase().trim();
            const key = `${safeName}_${safeMatricule}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          })
          .map(emp => ({
            id: emp.id,
            projectId: emp.projectId,
            // Check both chargeDAffaireId and ingenieurId to find the manager's name
            managerName: managerMap[emp.chargeDAffaireId] || managerMap[emp.ingenieurId] || 'Inconnu',
            name: emp.name || (emp.nom && emp.prenom ? `${emp.nom} ${emp.prenom}` : emp.nom || 'Inconnu'),
            matricule: emp.matricule,
            status: emp.status || 'En attente',
            date: emp.date || null,
            totHrsTravaillees: emp.totHrsTravaillees || 0,
            nbrJrsTravaillees: emp.nbrJrsTravaillees || 0,
            nbrJrsAbsence: emp.nbrJrsAbsence || 0,
            totHrsDimanche: emp.totHrsDimanche || 0,
            nbrJrsFeries: emp.nbrJrsFeries || 0,
            nbrJrsFeriesTravailes: emp.nbrJrsFeriesTravailes || 0,
            nbrJrsConges: emp.nbrJrsConges || 0,
            nbrJrsDeplacementsMaroc: emp.nbrJrsDeplacementsMaroc || 0,
            nbrJrsPaniers: emp.nbrJrsPaniers || 0,
            nbrJrsDetente: emp.nbrJrsDetente || 0,
            nbrJrsDeplacementsExpatrie: emp.nbrJrsDeplacementsExpatrie || 0,
            nbrJrsRecuperation: emp.nbrJrsRecuperation || 0,
            nbrJrsMaladie: emp.nbrJrsMaladie || 0,
            chantierAtelier: emp.chantierAtelier || emp.siteWorkshop || '-',
            affaireNumero: emp.affaireNumero || '-',
            client: emp.client || '-',
            site: emp.site || '-',
            plannedHours: emp.plannedHours || 0,
          }));
        setAllPointage(enriched);
      }
    } catch (error) {
      console.error("Error fetching all pointage:", error);
    } finally {
      setPointageLoading(false);
    }
  };

  useEffect(() => {
    fetchGestionnaires().then(data => fetchAllPointage(data));
    fetchAffaireMetrics();
  }, []);

  const allManagers = useMemo(
    () => gestionnaires
      .filter(g => {
        const r = g.role.toLowerCase();
        return r.includes('charge') || r.includes('ingenieur') || r.includes('ingénieur');
      })
      .map(g => g.name)
      .sort(),
    [gestionnaires]
  );

  const allStatuses = useMemo(
    () => [...new Set(allPointage.map(r => r.status).filter(Boolean))].sort(),
    [allPointage]
  );

  const filteredPointage = useMemo(() => {
    return allPointage.filter(row => {
      if (filterManagers.length > 0 && !filterManagers.includes(row.managerName)) return false;
      if (filterStatus && row.status !== filterStatus) return false;
      if (filterSiteWorkshop && !row.chantierAtelier.toLowerCase().includes(filterSiteWorkshop.toLowerCase())) return false;
      if (filterMinHours && row.totHrsTravaillees < parseFloat(filterMinHours)) return false;
      if (filterMinDays && row.nbrJrsTravaillees < parseFloat(filterMinDays)) return false;
      return true;
    });
  }, [allPointage, filterManagers, filterStatus, filterSiteWorkshop, filterMinHours, filterMinDays]);

  // ─── Grouping and Metrics ───────────────────────────────────────────────
  const groupedPointage = useMemo(() => {
    const groups = {};

    filteredPointage.forEach(emp => {
      const groupKey = `${emp.affaireNumero || 'Sans Affaire'}_${emp.managerName}`;
      if (!groups[groupKey]) {
        const affaireMetric = affaireMetrics[emp.affaireNumero] || {};
        groups[groupKey] = {
          id: groupKey,
          affaireNumero: emp.affaireNumero || '-',
          managerName: emp.managerName,
          totalHours: 0,
          totalAbsences: 0,
          totalSundayHours: 0,
          presentCount: 0,
          // Physical progress stays from project-level or fallback to employee data
          progressPercent: affaireMetric.progressPercent || emp.projectProgress || 0,
          // Derive planning from employee data (fresh from Ingénieur) OR project record
          plannedHours: emp.plannedHours || affaireMetric.heuresEstimees || affaireMetric.plannedHours || 0,
          chrono: affaireMetric.affairesCodeAffaireUnique || affaireMetric.chrono || emp.chrono || null,
          denomination: affaireMetric.categorie || affaireMetric.denomination || emp.denomination || null,
          employees: []
        };
      }

      groups[groupKey].employees.push(emp);
      groups[groupKey].totalHours += (emp.totHrsTravaillees || 0);
      groups[groupKey].totalAbsences += (emp.nbrJrsAbsence || 0);
      groups[groupKey].totalSundayHours += (emp.totHrsDimanche || 0);
      if (emp.status === 'Présent' || emp.status === 'Sortie') {
        groups[groupKey].presentCount += 1;
      }

      // Keep picking largest planned hours if mixed (shouldn't happen but for robustness)
      if (emp.plannedHours > groups[groupKey].plannedHours) {
        groups[groupKey].plannedHours = emp.plannedHours;
      }
      // Same for physical progress
      if (emp.projectProgress > groups[groupKey].progressPercent) {
        groups[groupKey].progressPercent = emp.projectProgress;
      }
    });

    return Object.values(groups).map(group => {
      const ph = group.plannedHours || 0;
      const th = group.totalHours || 0;
      const tp = ph > 0 ? (th / ph) * 100 : 0;

      return {
        ...group,
        consumedHours: th,
        remainingHours: Math.max(0, ph - th),
        timePercent: tp,
        presenceRate: group.employees.length > 0
          ? Math.round((group.presentCount / group.employees.length) * 100)
          : 0,
        timeExceedsProgress: tp > (group.progressPercent || 0)
      };
    });
  }, [filteredPointage, affaireMetrics]);

  const [expandedId, setExpandedId] = useState(null);
  const [showProgressGroup, setShowProgressGroup] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailPage, setDetailPage] = useState(1);
  const detailPageSize = 10;

  useEffect(() => {
    setDetailPage(1);
  }, [expandedId]);

  useEffect(() => {
    setCurrentPage(1);
    setExpandedId(null);
  }, [filterManagers, filterStatus, filterSiteWorkshop, filterMinHours, filterMinDays]);

  const totalPages = Math.ceil(groupedPointage.length / pageSize);
  const indexOfLastItem = currentPage * pageSize;
  const indexOfFirstItem = indexOfLastItem - pageSize;
  const paginatedGroups = useMemo(
    () => groupedPointage.slice(indexOfFirstItem, indexOfLastItem),
    [groupedPointage, indexOfFirstItem, indexOfLastItem]
  );

  const getAffaireMetric = (empAffaire) => {
    if (!empAffaire || empAffaire === '-') return {};
    const normalized = String(empAffaire).trim().toLowerCase();
    // Try direct match from map then search if needed
    if (affaireMetrics[normalized]) return affaireMetrics[normalized];
    
    const key = Object.keys(affaireMetrics).find(k => k.trim().toLowerCase() === normalized);
    return key ? affaireMetrics[key] : {};
  };

  const generatePages = (current, total) => {
    const pages = [];
    const side = 2;
    const left = current - side;
    const right = current + side;

    for (let i = 1; i <= total; i++) {
      if (i === 1 || i === total || (i >= left && i <= right)) {
        pages.push(i);
      } else if (i === left - 1 || i === right + 1) {
        pages.push('...');
      }
    }
    return [...new Set(pages)];
  };

  const renderPageNumbers = () => generatePages(currentPage, totalPages);

  const toggleExpand = (id) => {
    setExpandedId(prev => prev === id ? null : id);
  };

  const toggleManager = (name) => {
    setFilterManagers(prev =>
      prev.includes(name) ? prev.filter(s => s !== name) : [...prev, name]
    );
  };

  const resetFilters = () => {
    setFilterManagers([]);
    setFilterStatus('');
    setFilterSiteWorkshop('');
    setFilterMinHours('');
    setFilterMinDays('');
  };

  return (
    <div className="vue-pointage-container">
      <div className="card">
        <div className="section-title">
          <h2>Vue Globale du Pointage</h2>
          <button
            onClick={() => fetchAllPointage()}
            className="btn"
            style={{ background: '#f1f5f9', color: '#475569' }}
            disabled={pointageLoading}
          >
            {pointageLoading ? '⏳ Chargement...' : '🔄 Actualiser'}
          </button>
        </div>

        <div className="pointage-filters">
          <div className="filter-group" ref={managerDropdownRef}>
            <label className="filter-label">Gestionnaire (CH.A / ING)</label>
            <div className="multiselect-wrapper">
              <button
                type="button"
                className="multiselect-trigger"
                onClick={() => setManagerDropdownOpen(o => !o)}
                disabled={allManagers.length === 0}
              >
                {filterManagers.length === 0
                  ? 'Tous les gestionnaires'
                  : filterManagers.length === 1
                    ? filterManagers[0]
                    : `${filterManagers.length} sélectionnés`}
                <span className="multiselect-caret">{managerDropdownOpen ? '▲' : '▼'}</span>
              </button>
              {managerDropdownOpen && (
                <div className="multiselect-dropdown">
                  {allManagers.map(sup => (
                    <label key={sup} className="multiselect-option">
                      <input
                        type="checkbox"
                        checked={filterManagers.includes(sup)}
                        onChange={() => toggleManager(sup)}
                      />
                      {sup}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>


          <div className="filter-group">
            <label className="filter-label">Statut</label>
            <select
              className="filter-input"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              {allStatuses.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Chantier/Atelier</label>
            <input
              type="text"
              className="filter-input"
              placeholder="Rechercher..."
              value={filterSiteWorkshop}
              onChange={e => setFilterSiteWorkshop(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Min. Hrs Trav.</label>
            <input
              type="number"
              className="filter-input"
              placeholder="Ex: 8"
              value={filterMinHours}
              onChange={e => setFilterMinHours(e.target.value)}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Min. Jrs Trav.</label>
            <input
              type="number"
              className="filter-input"
              placeholder="Ex: 5"
              value={filterMinDays}
              onChange={e => setFilterMinDays(e.target.value)}
            />
          </div>

          <div className="filter-group filter-reset-group">
            <button type="button" className="btn filter-reset-btn" onClick={resetFilters}>
              Réinitialiser
            </button>
          </div>
        </div>

        <div className="filter-summary">
          <span>
            {filteredPointage.length} enregistrement{filteredPointage.length !== 1 ? 's' : ''}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {(filterManagers.length > 0 || filterStatus || filterSiteWorkshop || filterMinHours || filterMinDays) && (
              <span className="filter-active-badge">Filtres actifs</span>
            )}
            <label className="filter-label" style={{ margin: 0 }}>Lignes :</label>
            <select
              className="filter-input"
              style={{ width: 'auto', padding: '0.2rem 0.4rem' }}
              value={pageSize}
              onChange={e => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
            >
              {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>

        {pointageLoading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            ⏳ Chargement des données de pointage...
          </div>
        ) : (
          <div className="grouped-pointage-list">
            {paginatedGroups.length === 0 ? (
              <div className="empty-state">
                {allPointage.length === 0
                  ? 'Aucune donnée de pointage disponible.'
                  : 'Aucun enregistrement ne correspond aux filtres sélectionnés.'}
              </div>
            ) : (
              paginatedGroups.map(group => (
                <div
                  key={group.id}
                  className={`group-container ${expandedId === group.id ? 'expanded' : ''}`}
                >
                  <div
                    className="group-summary-row"
                    onClick={() => toggleExpand(group.id)}
                  >
                    <div className="group-info">
                      <div className="project-badge-wrapper">
                        <FaProjectDiagram className="badge-icon" />
                        <div className="project-badge-group">
                          <div className="project-ids">
                            <span className="project-badge">#{group.affaireNumero}</span>
                            {group.chrono && <span className="chrono-badge-mini">{group.chrono}</span>}
                          </div>
                          {group.denomination && <div className="project-denomination-mini">{group.denomination}</div>}
                        </div>
                      </div>
                      <div className="manager-info">
                        <div className="manager-avatar">
                          <FaUserTie />
                        </div>
                        <div className="manager-details">
                          <span className="label">Gestionnaire</span>
                          <span className="name">{group.managerName}</span>
                        </div>
                      </div>
                    </div>

                    <div className="group-metrics-row">
                      <div className="metric-pill" title="Heures planifiées">
                        <div className="metric-icon-box planned">
                          <FaCalendarAlt />
                        </div>
                        <div className="metric-content">
                          <span className="metric-label">Planifié</span>
                          <span className="metric-value">{formatHours(group.plannedHours)}</span>
                        </div>
                      </div>
                      
                      <div className="metric-pill" title="Heures consommées">
                        <div className="metric-icon-box consumed">
                          <FaClock />
                        </div>
                        <div className="metric-content">
                          <span className="metric-label">Consommé</span>
                          <span className="metric-value">{formatHours(group.consumedHours)}</span>
                        </div>
                      </div>

                      <div className="metric-pill" title="Heures restantes">
                        <div className="metric-icon-box remaining">
                          <FaHourglassHalf />
                        </div>
                        <div className="metric-content">
                          <span className="metric-label">Restant</span>
                          <span className="metric-value">{formatHours(group.remainingHours)}</span>
                        </div>
                      </div>
                      
                      <div className="metric-pill" title="Taux de présence">
                        <div className={`metric-icon-box presence ${group.presenceRate > 80 ? 'good' : group.presenceRate > 50 ? 'avg' : 'low'}`}>
                          <FaUsers />
                        </div>
                        <div className="metric-content">
                          <span className="metric-label">Présence</span>
                          <span className={`metric-value ${group.presenceRate > 80 ? 'good' : group.presenceRate > 50 ? 'avg' : 'low'}`}>
                            {group.presenceRate}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="group-actions">
                      {group.timeExceedsProgress && (
                        <div className="alert-mini" title="Retard détecté">
                          <FaExclamationTriangle />
                          <span>Retard</span>
                        </div>
                      )}
                      <button
                        className="btn-progress-toggle"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowProgressGroup(group);
                        }}
                      >
                        <FaCheckCircle className="btn-icon-inside" />
                        Avancement
                      </button>
                    </div>

                    <div className="expand-icon-wrapper">
                      <div className="expand-icon">
                        {expandedId === group.id ? '−' : '+'}
                      </div>
                    </div>
                  </div>

                  {expandedId === group.id && (
                    <div className="group-details-section animate-slide-down">
                      <div className="details-kpi-grid">
                        <div className="kpi-card">
                          <span className="kpi-label">Effectif</span>
                          <span className="kpi-value">{group.employees.length}</span>
                        </div>
                        <div className="kpi-card">
                          <span className="kpi-label">Hrs Dimanche</span>
                          <span className="kpi-value">{formatHours(group.totalSundayHours)}</span>
                        </div>
                        <div className="kpi-card">
                          <span className="kpi-label">Présents</span>
                          <span className="kpi-value">{group.presentCount}</span>
                        </div>
                        <div className="kpi-card">
                          <span className="kpi-label">Moyenne / Emp</span>
                          <span className="kpi-value">{formatHours(group.totalHours / group.employees.length)}</span>
                        </div>
                      </div>

                      <div className="table-responsive detail-table-wrapper">
                        <table className="gestionnaires-table pointage-table detail-table" style={{ minWidth: '1800px' }}>
                          <thead>
                            <tr>
                              <th style={{ width: '160px' }}>Nom complet</th>
                              <th style={{ width: '100px' }}>Matricule</th>
                              <th style={{ width: '120px' }}>Client</th>
                              <th style={{ width: '100px' }}>Site</th>
                              <th style={{ width: '110px' }}>Chantier</th>
                              <th style={{ width: '120px' }}>Statut</th>
                              <th style={{ width: '85px' }}>Planifié</th>
                              <th style={{ width: '80px' }}>Hrs</th>
                              <th style={{ width: '75px' }}>Jrs</th>
                              <th style={{ width: '75px' }}>Abs.</th>
                              <th style={{ width: '75px' }}>Dim.</th>
                              <th style={{ width: '75px' }}>Fériés</th>
                              <th style={{ width: '75px' }}>Fériés Trav.</th>
                              <th style={{ width: '75px' }}>Congés</th>
                              <th style={{ width: '90px' }}>Dpl. Maroc</th>
                              <th style={{ width: '90px' }}>Dpl. Expat</th>
                              <th style={{ width: '75px' }}>Paniers</th>
                              <th style={{ width: '75px' }}>Détente</th>
                              <th style={{ width: '75px' }}>Récup.</th>
                              <th style={{ width: '75px' }}>Maladie</th>

                            </tr>
                          </thead>
                          <tbody>
                            {group.employees.slice((detailPage - 1) * detailPageSize, detailPage * detailPageSize).map(row => (
                              <tr key={row.id}>
                                <td style={{ fontWeight: 600 }}>{row.name}</td>
                                <td><code className="matricule-code">{row.matricule}</code></td>
                                <td>{row.client || '-'}</td>
                                <td>{row.site}</td>
                                <td>{row.chantierAtelier || '-'}</td>
                                <td>
                                  <span className={`badge ${row.status === 'Présent' ? 'badge-success' :
                                    row.status === 'Absent' ? 'badge-danger' :
                                      row.status === 'Sortie' ? 'badge-warning' :
                                        'badge-info'
                                    }`}>
                                    {row.status}
                                  </span>
                                </td>
                                <td>
                                  <span className="planned-hours-badge" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}>
                                    {row.plannedHours ? `${row.plannedHours}h` : '—'}
                                  </span>
                                </td>
                                <td style={{ fontWeight: 600, color: '#4f46e5' }}>{formatHours(row.totHrsTravaillees)}</td>
                                <td style={{ fontWeight: 600, color: '#10b981' }}>{formatDays(row.nbrJrsTravaillees)}</td>
                                <td>{formatDays(row.nbrJrsAbsence)}</td>
                                <td style={{ color: '#4f46e5' }}>{formatHours(row.totHrsDimanche)}</td>
                                <td>{formatDays(row.nbrJrsFeries)}</td>
                                <td>{formatDays(row.nbrJrsFeriesTravailes)}</td>
                                <td>{formatDays(row.nbrJrsConges)}</td>
                                <td>{formatDays(row.nbrJrsDeplacementsMaroc)}</td>
                                <td>{formatDays(row.nbrJrsDeplacementsExpatrie)}</td>
                                <td>{formatDays(row.nbrJrsPaniers)}</td>
                                <td>{formatDays(row.nbrJrsDetente)}</td>
                                <td>{formatDays(row.nbrJrsRecuperation)}</td>
                                <td>{formatDays(row.nbrJrsMaladie)}</td>

                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {group.employees.length > detailPageSize && (
                        <div className="pagination detail-pagination">
                          <div className="pagination-info">
                            Affichage de <strong>{((detailPage - 1) * detailPageSize) + 1}</strong> à <strong>{Math.min(detailPage * detailPageSize, group.employees.length)}</strong> sur <strong>{group.employees.length}</strong> employés
                          </div>
                          <div className="pagination-pills">
                            <button
                              onClick={() => setDetailPage(1)}
                              disabled={detailPage === 1}
                              className="pagination-pill btn-icon"
                              title="Première page"
                            >
                              <FaAngleDoubleLeft />
                            </button>
                            <button
                              onClick={() => setDetailPage(p => Math.max(1, p - 1))}
                              disabled={detailPage === 1}
                              className="pagination-pill"
                            >
                              Préc
                            </button>
                            <div className="pagination-numbers">
                              {generatePages(detailPage, Math.ceil(group.employees.length / detailPageSize)).map((n, i) => (
                                n === '...' ? (
                                  <span key={`ell-${i}`} className="pagination-ellipsis">…</span>
                                ) : (
                                  <button
                                    key={n}
                                    onClick={() => setDetailPage(n)}
                                    className={`pagination-number ${detailPage === n ? 'active' : ''}`}
                                  >
                                    {n}
                                  </button>
                                )
                              ))}
                            </div>
                            <button
                              onClick={() => setDetailPage(p => Math.min(Math.ceil(group.employees.length / detailPageSize), p + 1))}
                              disabled={detailPage === Math.ceil(group.employees.length / detailPageSize)}
                              className="pagination-pill"
                            >
                              Suiv
                            </button>
                            <button
                              onClick={() => setDetailPage(Math.ceil(group.employees.length / detailPageSize))}
                              disabled={detailPage === Math.ceil(group.employees.length / detailPageSize)}
                              className="pagination-pill btn-icon"
                              title="Dernière page"
                            >
                              <FaAngleDoubleRight />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {groupedPointage.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">
                  Affichage de <strong>{indexOfFirstItem + 1}</strong> à <strong>{Math.min(indexOfLastItem, groupedPointage.length)}</strong> sur <strong>{groupedPointage.length}</strong> groupes
                </div>

                <div className="pagination-pills">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="pagination-pill"
                  >
                    Préc
                  </button>

                  <div className="pagination-numbers">
                    {renderPageNumbers().map((number, i) => (
                      number === '...' ? (
                        <span key={`main-ell-${i}`} className="pagination-ellipsis">…</span>
                      ) : (
                        <button
                          key={number}
                          onClick={() => setCurrentPage(number)}
                          className={`pagination-number ${currentPage === number ? 'active' : ''}`}
                        >
                          {number}
                        </button>
                      )
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="pagination-pill"
                  >
                    Suiv
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showProgressGroup && (
        <div className="modal-overlay" onClick={() => setShowProgressGroup(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Détails d'Avancement - #{showProgressGroup.affaireNumero}</h3>
              <button className="close-btn" onClick={() => setShowProgressGroup(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="progress-item-detailed">
                <div className="progress-info-row">
                  <span className="progress-title">Avancement global</span>
                  {showProgressGroup.timeExceedsProgress && <span className="alert-badge">! Retard</span>}
                  <span className="progress-percent-val">{Number(showProgressGroup.progressPercent).toFixed(0)}%</span>
                </div>
                <div className="progress-track-premium">
                  <div
                    className="progress-fill-premium avancement"
                    style={{
                      width: `${Math.min(Number(showProgressGroup.progressPercent), 100)}%`,
                      background: showProgressGroup.timeExceedsProgress
                        ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                        : 'linear-gradient(90deg, #22c55e, #4ade80)'
                    }}
                  />
                </div>
              </div>

              <div className="progress-item-detailed">
                <div className="progress-info-row">
                  <span className="progress-title">Temps Consommé</span>
                  <span className={`progress-percent-val ${showProgressGroup.timeExceedsProgress ? 'behind' : 'on-track'}`}>
                    {Number(showProgressGroup.timePercent).toFixed(0)}%
                  </span>
                </div>
                <div className="progress-track-premium">
                  <div
                    className="progress-fill-premium consomme"
                    style={{
                      width: `${Math.min(Number(showProgressGroup.timePercent), 100)}%`,
                      background: showProgressGroup.timeExceedsProgress
                        ? 'linear-gradient(90deg, #ef4444, #f87171)'
                        : 'linear-gradient(90deg, #0ea5e9, #38bdf8)'
                    }}
                  />
                </div>
              </div>

              <div className="modal-footer-stats">
                <div className="mini-stat">
                  <span className="mini-label">Planifié</span>
                  <span className="mini-value">{formatHours(showProgressGroup.plannedHours)}</span>
                </div>
                <div className="mini-stat">
                  <span className="mini-label">Consommé</span>
                  <span className="mini-value">{formatHours(showProgressGroup.consumedHours)}</span>
                </div>
                <div className="mini-stat">
                  <span className="mini-label">Restant</span>
                  <span className="mini-value">{formatHours(showProgressGroup.remainingHours)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VueGlobalePage;
