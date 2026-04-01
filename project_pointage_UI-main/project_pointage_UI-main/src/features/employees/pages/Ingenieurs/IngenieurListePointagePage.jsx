import React, { useEffect, useMemo, useState } from 'react';
import { FaClipboardList, FaFilter, FaPlusCircle } from 'react-icons/fa';
import './Ingenieur.css';
import './IngenieurNavigationPages.css';

const normalizeText = (value) => String(value ?? '').trim().toLowerCase();

const buildEmployeeName = (employee) => (
  employee?.name
  || (employee?.nom && employee?.prenom ? `${employee.nom} ${employee.prenom}` : employee?.nom)
  || 'Inconnu'
);

const isTrackedEmployee = (employee) => normalizeText(employee?.role).includes('employ') || !employee?.role;

const IngenieurListePointagePage = ({ user, onCreatePointage }) => {
  const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';
  const API_INGENIEUR = `${API_BASE}/ingenieur`;

  const [pointages, setPointages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Liste pointage | Pointage SI';

    const loadPointages = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_INGENIEUR}/employees`);
        if (!response.ok) {
          throw new Error('Impossible de charger la liste des pointages.');
        }

        const data = await response.json();
        const visiblePointages = data
          .map(({ password, ...employee }) => ({
            ...employee,
            name: buildEmployeeName(employee),
            status: employee?.status || 'En attente',
            affaireNumero: employee?.affaireNumero || employee?.codeAffaire || '-',
            client: employee?.client || '-',
            site: employee?.site || '-',
            pointageEntree: employee?.pointageEntree || '-',
            pointageSortie: employee?.pointageSortie || '-',
            totHrsTravaillees: Number(employee?.totHrsTravaillees) || 0,
            nbrJrsTravaillees: Number(employee?.nbrJrsTravaillees) || 0,
            nbrJrsAbsence: Number(employee?.nbrJrsAbsence) || 0,
            totHrsDimanche: Number(employee?.totHrsDimanche) || 0,
            nbrJrsConges: Number(employee?.nbrJrsConges) || 0,
            nbrJrsFeries: Number(employee?.nbrJrsFeries) || 0,
            chantierAtelier: employee?.chantierAtelier || '-',
          }))
          .filter(isTrackedEmployee)
          .sort((a, b) => {
            const affaireSort = String(a.affaireNumero).localeCompare(String(b.affaireNumero), undefined, { numeric: true, sensitivity: 'base' });
            return affaireSort !== 0 ? affaireSort : a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
          });

        setPointages(visiblePointages);
      } catch (loadError) {
        console.error(loadError);
        setError(loadError.message || 'Erreur lors du chargement des pointages.');
      } finally {
        setLoading(false);
      }
    };

    loadPointages();
  }, [API_INGENIEUR]);

  const filteredPointages = useMemo(() => {
    const query = normalizeText(search);

    return pointages.filter((row) => {
      const matchesSearch = !query || [row.name, row.affaireNumero, row.client, row.site]
        .some((value) => normalizeText(value).includes(query));

      const matchesStatus = statusFilter === 'all' || normalizeText(row.status) === normalizeText(statusFilter);

      return matchesSearch && matchesStatus;
    });
  }, [pointages, search, statusFilter]);

  const summary = useMemo(() => ({
    total: pointages.length,
    present: pointages.filter((row) => normalizeText(row.status) === 'présent').length,
    attente: pointages.filter((row) => normalizeText(row.status) === 'en attente').length,
  }), [pointages]);

  return (
    <div className="ingenieur-simple-page">
      <div className="view-header">
        <div className="header-info">
          <h1><FaClipboardList /> Liste des pointages</h1>
          <p className="subtitle">Retrouvez tous les pointages de toutes les affaires.</p>
        </div>
        <button type="button" className="ingenieur-primary-btn" onClick={onCreatePointage}>
          <FaPlusCircle /> Nouveau pointage
        </button>
      </div>

      <div className="ingenieur-stats-grid">
        <div className="ingenieur-summary-card">
          <span className="summary-label">Lignes suivies</span>
          <strong>{summary.total}</strong>
        </div>
        <div className="ingenieur-summary-card">
          <span className="summary-label">Présents</span>
          <strong>{summary.present}</strong>
        </div>
        <div className="ingenieur-summary-card">
          <span className="summary-label">En attente</span>
          <strong>{summary.attente}</strong>
        </div>
      </div>

      <div className="ingenieur-toolbar-card filters">
        <input
          type="text"
          className="ingenieur-search-input"
          placeholder="Rechercher un employé, une affaire, un client..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <label className="ingenieur-filter-label">
          <FaFilter />
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">Tous les statuts</option>
            <option value="Présent">Présent</option>
            <option value="En attente">En attente</option>
            <option value="Absent">Absent</option>
          </select>
        </label>
      </div>

      {loading ? (
        <div className="ingenieur-empty-state">Chargement des pointages...</div>
      ) : error ? (
        <div className="ingenieur-empty-state error">{error}</div>
      ) : filteredPointages.length === 0 ? (
        <div className="ingenieur-empty-state">Aucun pointage trouvé pour les filtres sélectionnés.</div>
      ) : (
        <div className="ingenieur-data-table-wrapper">
          <table className="ingenieur-data-table">
            <thead>
              <tr>
                <th>Employé</th>
                <th>Affaire</th>
                <th>Client</th>
                <th>Site</th>
                <th>Entrée</th>
                <th>Sortie</th>
                <th>Heures</th>
                <th>Jrs trav.</th>
                <th>Absence</th>
                <th>Dimanche</th>
                <th>Congés</th>
                <th>Fériés</th>
                <th>Chantier / Atelier</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {filteredPointages.map((row) => {
                const statusClass = normalizeText(row.status)
                  .replace(/\s+/g, '-')
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '');

                return (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td>{row.affaireNumero}</td>
                    <td>{row.client}</td>
                    <td>{row.site}</td>
                    <td>{row.pointageEntree}</td>
                    <td>{row.pointageSortie}</td>
                    <td>{row.totHrsTravaillees.toFixed(1)} h</td>
                    <td>{row.nbrJrsTravaillees}</td>
                    <td>{row.nbrJrsAbsence}</td>
                    <td>{row.totHrsDimanche.toFixed(1)} h</td>
                    <td>{row.nbrJrsConges}</td>
                    <td>{row.nbrJrsFeries}</td>
                    <td>{row.chantierAtelier}</td>
                    <td>
                      <span className={`ingenieur-status-badge ${statusClass}`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default IngenieurListePointagePage;
