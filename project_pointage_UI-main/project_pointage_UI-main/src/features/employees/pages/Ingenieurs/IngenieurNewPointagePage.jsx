import React, { useEffect, useMemo, useState } from 'react';
import {
  FaArrowLeft,
  FaBriefcase,
  FaCheckCircle,
  FaClipboardList,
  FaClock,
  FaUserCheck,
  FaUsers
} from 'react-icons/fa';
import './Ingenieur.css';
import './IngenieurNavigationPages.css';

const normalizeText = (value) => String(value ?? '').trim().toLowerCase();
const buildEmployeeName = (employee) => (
  employee?.name
  || (employee?.nom && employee?.prenom ? `${employee.nom} ${employee.prenom}` : employee?.nom)
  || 'Inconnu'
);

const getAffaireCode = (record) => String(record?.affaireNumero || record?.codeAffaire || 'Sans affaire').trim();
const getAffaireSelectionValue = (record) => String(record?.projectId || getAffaireCode(record)).trim();
const matchesAffaireSelection = (record, affaireId) => {
  const selected = String(affaireId ?? '').trim();
  if (!selected) return true;

  return getAffaireSelectionValue(record) === selected
    || getAffaireCode(record) === selected;
};

const IngenieurNewPointagePage = ({ user, setCurrentPage, selectedAffaireId = '' }) => {
  const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';
  const API_INGENIEUR = `${API_BASE}/ingenieur`;

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedAffaire, setExpandedAffaire] = useState(null);
  const [selectedAffaire, setSelectedAffaire] = useState('');
  const [pointageDescription, setPointageDescription] = useState('Affaire Tasks & Milestones');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [formPointageEntree, setFormPointageEntree] = useState('');
  const [formPointageSortie, setFormPointageSortie] = useState('');
  const [formHours, setFormHours] = useState('0');
  const [formChantierAtelier, setFormChantierAtelier] = useState('');
  const [formAbsent, setFormAbsent] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setSelectedAffaire(String(selectedAffaireId || ''));
    setPointageDescription('Affaire Tasks & Milestones');
  }, [selectedAffaireId]);

  useEffect(() => {
    document.title = 'Nouveau pointage | Pointage SI';

    const loadEmployees = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(user?.id ? `${API_INGENIEUR}/employees?ingenieurId=${user.id}` : `${API_INGENIEUR}/employees`);
        if (!response.ok) {
          throw new Error('Impossible de charger les lignes de pointage.');
        }

        const data = await response.json();
        const visibleEmployees = data
          .map(({ password, ...employee }) => ({
            ...employee,
            name: buildEmployeeName(employee),
            affaireNumero: getAffaireCode(employee),
            client: employee?.client || '-',
            site: employee?.site || '-',
            pointageEntree: employee?.pointageEntree && employee.pointageEntree !== '-' ? employee.pointageEntree : '',
            pointageSortie: employee?.pointageSortie && employee.pointageSortie !== '-' ? employee.pointageSortie : '',
            chantierAtelier: employee?.chantierAtelier || '',
            status: employee?.status || 'En attente',
            totHrsTravaillees: Number(employee?.totHrsTravaillees) || 0,
            nbrJrsTravaillees: Number(employee?.nbrJrsTravaillees) || 0,
            nbrJrsAbsence: Number(employee?.nbrJrsAbsence) || 0,
          }))
          .filter((employee) => normalizeText(employee?.role).includes('employ') || !employee?.role);

        setEmployees(visibleEmployees);
      } catch (loadError) {
        console.error(loadError);
        setError(loadError.message || 'Erreur lors du chargement du pointage.');
      } finally {
        setLoading(false);
      }
    };

    loadEmployees();
  }, [API_INGENIEUR, user?.id]);

  const groupedAffaires = useMemo(() => {
    const groups = new Map();

    employees.forEach((employee) => {
      const code = getAffaireCode(employee);
      const selectionValue = getAffaireSelectionValue(employee);
      const key = `${selectionValue || 'aff'}:${code}`;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          code,
          selectionValue,
          employees: [],
          client: employee?.client || '-',
          site: employee?.site || '-',
        });
      }
      groups.get(key).employees.push(employee);
    });

    return Array.from(groups.values()).map((group) => ({
      ...group,
      presentCount: group.employees.filter((employee) => normalizeText(employee.status) === 'présent').length,
      totalHours: group.employees.reduce((sum, employee) => sum + (Number(employee.totHrsTravaillees) || 0), 0),
    }));
  }, [employees]);

  const filteredAffaires = useMemo(() => (
    groupedAffaires.filter((group) => matchesAffaireSelection({ projectId: group.selectionValue, affaireNumero: group.code }, selectedAffaire))
  ), [groupedAffaires, selectedAffaire]);

  const formEmployees = useMemo(() => (
    employees
      .filter((employee) => matchesAffaireSelection(employee, selectedAffaire))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  ), [employees, selectedAffaire]);

  useEffect(() => {
    if (filteredAffaires.length === 0) {
      setExpandedAffaire(null);
      return;
    }

    setExpandedAffaire((current) => (
      current && filteredAffaires.some((affaire) => affaire.key === current)
        ? current
        : filteredAffaires[0].key
    ));
  }, [filteredAffaires]);

  useEffect(() => {
    if (!selectedEmployeeId) return;

    const employeeStillVisible = formEmployees.some((employee) => String(employee.id) === String(selectedEmployeeId));
    if (!employeeStillVisible) {
      setSelectedEmployeeId('');
    }
  }, [formEmployees, selectedEmployeeId]);

  const persistEmployeeUpdate = async (employeeId, patch) => {
    const currentEmployee = employees.find((employee) => employee.id === employeeId);
    if (!currentEmployee) return;

    const nextEmployee = { ...currentEmployee, ...patch };
    setEmployees((prev) => prev.map((employee) => (employee.id === employeeId ? nextEmployee : employee)));

    try {
      await fetch(`${API_INGENIEUR}/employees/${employeeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...nextEmployee,
          pointageEntree: nextEmployee.pointageEntree || '-',
          pointageSortie: nextEmployee.pointageSortie || '-',
          chantierAtelier: nextEmployee.chantierAtelier || '-',
        }),
      });
    } catch (saveError) {
      console.error('Erreur mise à jour pointage:', saveError);
      setEmployees((prev) => prev.map((employee) => (employee.id === employeeId ? currentEmployee : employee)));
    }
  };

  const handleHoursChange = (employee, rawValue) => {
    const hours = Number(rawValue) || 0;
    persistEmployeeUpdate(employee.id, {
      totHrsTravaillees: hours,
      status: hours > 0 ? 'Présent' : 'En attente',
      nbrJrsTravaillees: hours > 0
        ? Math.max(1, Number(employee.nbrJrsTravaillees) || 0)
        : Number(employee.nbrJrsTravaillees) || 0,
    });
  };

  const toggleAbsent = (employee) => {
    const markAbsent = normalizeText(employee.status) !== 'absent';
    persistEmployeeUpdate(employee.id, {
      status: markAbsent ? 'Absent' : 'En attente',
      totHrsTravaillees: markAbsent ? 0 : employee.totHrsTravaillees,
      pointageEntree: markAbsent ? '' : employee.pointageEntree,
      pointageSortie: markAbsent ? '' : employee.pointageSortie,
      nbrJrsAbsence: markAbsent
        ? (Number(employee.nbrJrsAbsence) || 0) + 1
        : Math.max(0, (Number(employee.nbrJrsAbsence) || 0) - 1),
    });
  };

  const handleCreatePointage = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!selectedEmployeeId) {
      setFormError('Veuillez sélectionner un employé pour enregistrer le pointage.');
      return;
    }

    const employee = employees.find((item) => String(item.id) === String(selectedEmployeeId));
    if (!employee) {
      setFormError('Employé introuvable.');
      return;
    }

    const hours = Number(formHours) || 0;
    const markAbsent = formAbsent;
    const status = markAbsent ? 'Absent' : hours > 0 ? 'Présent' : 'En attente';

    await persistEmployeeUpdate(employee.id, {
      pointageEntree: markAbsent ? '' : formPointageEntree,
      pointageSortie: markAbsent ? '' : formPointageSortie,
      totHrsTravaillees: markAbsent ? 0 : hours,
      chantierAtelier: formChantierAtelier,
      status,
      nbrJrsTravaillees: !markAbsent && hours > 0
        ? Math.max(1, Number(employee.nbrJrsTravaillees) || 0)
        : Number(employee.nbrJrsTravaillees) || 0,
      nbrJrsAbsence: markAbsent
        ? (Number(employee.nbrJrsAbsence) || 0) + 1
        : Number(employee.nbrJrsAbsence) || 0,
    });

    setFormPointageEntree('');
    setFormPointageSortie('');
    setFormHours('0');
    setFormChantierAtelier('');
    setFormAbsent(false);
    setPointageDescription('Affaire Tasks & Milestones');
  };

  const summary = useMemo(() => ({
    employees: employees.length,
    affaires: filteredAffaires.length,
    present: employees.filter((employee) => normalizeText(employee.status) === 'présent').length,
    hours: employees.reduce((sum, employee) => sum + (Number(employee.totHrsTravaillees) || 0), 0),
  }), [employees, filteredAffaires]);

  return (
    <div className="ingenieur-simple-page">
      <div className="view-header">
        <div className="header-info">
          <h1><FaClipboardList /> Nouveau pointage</h1>
          <p className="subtitle">Saisissez le pointage des employés par affaire.</p>
        </div>
        <div className="ingenieur-action-buttons">
          <button type="button" className="ingenieur-secondary-btn" onClick={() => setCurrentPage('dashboard')}>
            <FaArrowLeft /> Statistiques
          </button>
          <button type="button" className="ingenieur-primary-btn" onClick={() => setCurrentPage('liste-pointage')}>
            <FaClipboardList /> Liste pointage
          </button>
        </div>
      </div>

      {selectedAffaire && (
        <div className="ingenieur-note-box">
          Affaire sélectionnée : <strong>#{selectedAffaire}</strong>
        </div>
      )}

      <form className="ingenieur-premium-form" onSubmit={handleCreatePointage}>
        <div className="premium-form-section">
          <div className="premium-form-section-header">
            <h4><FaBriefcase /> 1. Sélection</h4>
            <p>Choisissez l'affaire et l'employé à pointer.</p>
          </div>
          <div className="premium-form-grid">
            <label className="premium-input-group">
              <span className="premium-label-text">Affaire</span>
              <div className="premium-input-wrapper">
                <FaBriefcase className="premium-icon" />
                <select value={selectedAffaire} onChange={(event) => setSelectedAffaire(event.target.value)} className="premium-select">
                  <option value="">Toutes les affaires</option>
                  {groupedAffaires.map((affaire) => (
                    <option key={affaire.key} value={affaire.selectionValue}>
                      {affaire.code} - {affaire.client}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            {/* 
            <label className="premium-input-group">
              <span className="premium-label-text">Employé</span>
              <div className="premium-input-wrapper">
                <FaUsers className="premium-icon" />
                <select value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)} className="premium-select">
                  <option value="">Choisir un employé</option>
                  {formEmployees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
              </div>
            </label> */}
          </div>
        </div>

        <div className="premium-form-section">
          <div className="premium-form-section-header">
            <h4><FaClock /> 2. Détails du Pointage</h4>
            <p>Saisissez les heures ou marquez l'employé comme absent.</p>
          </div>

          <div className="premium-form-grid">
            <label className="premium-input-group">
              <span className="premium-label-text">Heure d'entrée</span>
              <div className="premium-input-wrapper">
                <FaClock className="premium-icon" />
                <input type="time" value={formPointageEntree} onChange={(event) => setFormPointageEntree(event.target.value)} className="premium-input" disabled={formAbsent} />
              </div>
            </label>

            <label className="premium-input-group">
              <span className="premium-label-text">Heure de sortie</span>
              <div className="premium-input-wrapper">
                <FaClock className="premium-icon" />
                <input type="time" value={formPointageSortie} onChange={(event) => setFormPointageSortie(event.target.value)} className="premium-input" disabled={formAbsent} />
              </div>
            </label>

            <label className="premium-input-group">
              <span className="premium-label-text">Heures travaillées</span>
              <div className="premium-input-wrapper">
                <FaClock className="premium-icon" />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={formHours}
                  onChange={(event) => setFormHours(event.target.value)}
                  placeholder="Ex: 8"
                  className="premium-input"
                  disabled={formAbsent}
                />
              </div>
            </label>

            <label className="premium-input-group">
              <span className="premium-label-text">Chantier / Atelier</span>
              <div className="premium-input-wrapper">
                <FaCheckCircle className="premium-icon" />
                <input
                  type="text"
                  value={formChantierAtelier}
                  onChange={(event) => setFormChantierAtelier(event.target.value)}
                  placeholder="Lieu de travail"
                  className="premium-input"
                  disabled={formAbsent}
                />
              </div>
            </label>
          </div>

          <div className="premium-textarea-group">
            <span className="premium-label-text">Description du pointage</span>
            <textarea
              value={pointageDescription}
              onChange={(event) => setPointageDescription(event.target.value)}
              rows={2}
              className="premium-textarea"
            />
          </div>

          <label className="premium-checkbox-group">
            <input
              type="checkbox"
              checked={formAbsent}
              onChange={(event) => setFormAbsent(event.target.checked)}
              className="premium-checkbox"
            />
            <span className="premium-checkbox-text">
              <FaUserCheck /> Marquer l'employé comme <strong>Absent</strong>
            </span>
          </label>
        </div>

        {formError && <div className="premium-error-banner">{formError}</div>}

        <div className="premium-form-actions">
          <button type="submit" className="ingenieur-primary-btn premium-submit-btn">
            <FaCheckCircle /> Enregistrer le pointage
          </button>
        </div>
      </form>

      <div className="ingenieur-stats-grid">
        <div className="ingenieur-summary-card">
          <span className="summary-label">Affaires affichées</span>
          <strong>{summary.affaires}</strong>
        </div>
        <div className="ingenieur-summary-card">
          <span className="summary-label">Employés suivis</span>
          <strong>{summary.employees}</strong>
        </div>
        <div className="ingenieur-summary-card">
          <span className="summary-label">Présents</span>
          <strong>{summary.present}</strong>
        </div>
        <div className="ingenieur-summary-card">
          <span className="summary-label">Heures pointées</span>
          <strong>{summary.hours.toFixed(1)} h</strong>
        </div>
      </div>

      {loading ? (
        <div className="ingenieur-empty-state">Chargement des pointages...</div>
      ) : error ? (
        <div className="ingenieur-empty-state error">{error}</div>
      ) : filteredAffaires.length === 0 ? (
        <div className="ingenieur-empty-state">Aucune affaire disponible pour ce pointage.</div>
      ) : (
        <div className="ingenieur-dashboard-panels single-column">
          {filteredAffaires.map((affaire) => {
            const isOpen = expandedAffaire === affaire.key;
            return (
              <section key={affaire.key} className="ingenieur-panel-card">
                <button
                  type="button"
                  className="ingenieur-affaire-toggle"
                  onClick={() => setExpandedAffaire(isOpen ? null : affaire.key)}
                >
                  <div>
                    <h3><FaBriefcase /> {affaire.code}</h3>
                    <div className="ingenieur-affaire-meta">
                      <span>{affaire.client}</span>
                      <span>{affaire.site}</span>
                      <span>{affaire.employees.length} employé(s)</span>
                    </div>
                  </div>
                  <span className="hours-pill"><FaClock /> {affaire.totalHours.toFixed(1)} h</span>
                </button>

                {isOpen && (
                  <div className="ingenieur-data-table-wrapper" style={{ marginTop: '1rem' }}>
                    <table className="ingenieur-data-table">
                      <thead>
                        <tr>
                          <th>Employé</th>
                          <th>Entrée</th>
                          <th>Sortie</th>
                          <th>Heures</th>
                          <th>Chantier / Atelier</th>
                          <th>Absent</th>
                          <th>Statut</th>
                        </tr>
                      </thead>
                      <tbody>
                        {affaire.employees.map((employee) => {
                          const statusClass = normalizeText(employee.status)
                            .replace(/\s+/g, '-')
                            .normalize('NFD')
                            .replace(/[\u0300-\u036f]/g, '');

                          return (
                            <tr key={employee.id}>
                              <td>{employee.name}</td>
                              <td>
                                <input
                                  type="time"
                                  value={employee.pointageEntree}
                                  onChange={(event) => persistEmployeeUpdate(employee.id, { pointageEntree: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  type="time"
                                  value={employee.pointageSortie}
                                  onChange={(event) => persistEmployeeUpdate(employee.id, { pointageSortie: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.5"
                                  value={employee.totHrsTravaillees}
                                  onChange={(event) => handleHoursChange(employee, event.target.value)}
                                />
                              </td>
                              <td>
                                <input
                                  type="text"
                                  value={employee.chantierAtelier}
                                  placeholder="Chantier / Atelier"
                                  onChange={(event) => persistEmployeeUpdate(employee.id, { chantierAtelier: event.target.value })}
                                />
                              </td>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={normalizeText(employee.status) === 'absent'}
                                  onChange={() => toggleAbsent(employee)}
                                />
                              </td>
                              <td>
                                <span className={`ingenieur-status-badge ${statusClass}`}>
                                  {employee.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default IngenieurNewPointagePage;
