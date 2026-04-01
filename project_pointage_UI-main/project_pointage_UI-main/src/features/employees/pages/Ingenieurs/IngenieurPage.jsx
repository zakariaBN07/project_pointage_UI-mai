import React, { useEffect, useMemo, useState } from 'react';
import {
  FaArrowRight,
  FaBriefcase,
  FaChartPie,
  FaChartLine,
  FaCheckCircle,
  FaClipboardList,
  FaClock,
  FaExclamationTriangle,
} from 'react-icons/fa';
import './Ingenieur.css';
import './IngenieurNavigationPages.css';

const normalizeText = (value) => String(value ?? '')
  .trim()
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '');

const buildEmployeeName = (employee) => (
  employee?.name
  || (employee?.nom && employee?.prenom ? `${employee.nom} ${employee.prenom}` : employee?.nom)
  || 'Inconnu'
);

const getAffaireCode = (record) => String(record?.affaireNumero || record?.codeAffaire || 'Sans affaire').trim();
const toPercent = (value, total) => (total > 0 ? Math.round((value / total) * 100) : 0);

const IngenieurPage = ({ user, setCurrentPage }) => {
  const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';
  const API_INGENIEUR = `${API_BASE}/ingenieur`;
  const API_AFFAIRES = import.meta.env.VITE_APP_API_AFFAIRES_URL || `${API_BASE}/affaires`;

  const [employees, setEmployees] = useState([]);
  const [affaires, setAffaires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Statistiques ingenieur | Pointage SI';

    const loadDashboard = async () => {
      setLoading(true);
      setError('');

      try {
        const [employeesResponse, affairesResponse] = await Promise.all([
          fetch(user?.id ? `${API_INGENIEUR}/employees?ingenieurId=${user.id}` : `${API_INGENIEUR}/employees`),
          fetch(API_AFFAIRES),
        ]);

        if (!employeesResponse.ok) {
          throw new Error('Impossible de charger les statistiques ingenieur.');
        }

        const employeesData = await employeesResponse.json();
        const filteredEmployees = employeesData
          .map(({ password, ...employee }) => ({
            ...employee,
            name: buildEmployeeName(employee),
            affaireNumero: getAffaireCode(employee),
            client: employee?.client || '-',
            site: employee?.site || '-',
            status: employee?.status || 'En attente',
            totHrsTravaillees: Number(employee?.totHrsTravaillees) || 0,
            nbrJrsAbsence: Number(employee?.nbrJrsAbsence) || 0,
            nbrJrsTravaillees: Number(employee?.nbrJrsTravaillees) || 0,
          }))
          .filter((employee) => normalizeText(employee?.role).includes('employ') || !employee?.role);

        setEmployees(filteredEmployees);
        setAffaires(affairesResponse.ok ? await affairesResponse.json() : []);
      } catch (loadError) {
        console.error(loadError);
        setError(loadError.message || 'Erreur lors du chargement des statistiques.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [API_AFFAIRES, API_INGENIEUR, user?.id]);

  const stats = useMemo(() => {
    const present = employees.filter((employee) => normalizeText(employee.status) === 'present').length;
    const absent = employees.filter((employee) => normalizeText(employee.status) === 'absent').length;
    const pending = employees.filter((employee) => normalizeText(employee.status) === 'en attente').length;
    const createdPointages = employees.filter((employee) => {
      const hasTimes = Boolean(employee.pointageEntree) || Boolean(employee.pointageSortie);
      const hasHours = Number(employee.totHrsTravaillees) > 0;
      const isAbsent = normalizeText(employee.status) === 'absent';
      return hasTimes || hasHours || isAbsent;
    }).length;
    const totalHours = employees.reduce((sum, employee) => sum + employee.totHrsTravaillees, 0);
    const totalAbsenceDays = employees.reduce((sum, employee) => sum + (Number(employee.nbrJrsAbsence) || 0), 0);
    const attendanceRate = employees.length ? Math.round((present / employees.length) * 100) : 0;

    return {
      present,
      absent,
      pending,
      totalHours,
      totalAbsenceDays,
      attendanceRate,
      createdPointages,
      totalEmployees: employees.length,
      affairesCount: new Set(employees.map((employee) => employee.affaireNumero)).size,
      avgHoursPerEmployee: employees.length ? totalHours / employees.length : 0,
    };
  }, [employees]);

  const affaireStats = useMemo(() => {
    const grouped = new Map();

    employees.forEach((employee) => {
      const code = getAffaireCode(employee);
      if (!grouped.has(code)) {
        const affaireMeta = affaires.find((affaire) => getAffaireCode(affaire) === code);
        grouped.set(code, {
          code,
          title: affaireMeta?.nomAffaire || affaireMeta?.name || `Affaire ${code}`,
          client: employee.client || affaireMeta?.tiersX3 || affaireMeta?.client || '-',
          site: employee.site || affaireMeta?.site || '-',
          employees: [],
        });
      }

      grouped.get(code).employees.push(employee);
    });

    return Array.from(grouped.values())
      .map((group) => ({
        ...group,
        totalHours: group.employees.reduce((sum, employee) => sum + employee.totHrsTravaillees, 0),
        presentCount: group.employees.filter((employee) => normalizeText(employee.status) === 'present').length,
      }))
      .sort((left, right) => right.totalHours - left.totalHours)
      .slice(0, 6);
  }, [affaires, employees]);

  const recentRows = useMemo(() => (
    [...employees]
      .sort((left, right) => right.totHrsTravaillees - left.totHrsTravaillees)
      .slice(0, 8)
  ), [employees]);

  const totalAffaireHours = useMemo(
    () => affaireStats.reduce((sum, affaire) => sum + affaire.totalHours, 0),
    [affaireStats]
  );

  const statusDistribution = useMemo(() => ([
    {
      key: 'present',
      label: 'Presents',
      value: stats.present,
      percent: toPercent(stats.present, stats.totalEmployees),
      icon: FaCheckCircle,
    },
    {
      key: 'absent',
      label: 'Absents',
      value: stats.absent,
      percent: toPercent(stats.absent, stats.totalEmployees),
      icon: FaExclamationTriangle,
    },
    {
      key: 'en-attente',
      label: 'En attente',
      value: stats.pending,
      percent: toPercent(stats.pending, stats.totalEmployees),
      icon: FaClipboardList,
    },
  ]), [stats.absent, stats.pending, stats.present, stats.totalEmployees]);

  return (
    <div className="ingenieur-simple-page ingenieur-stat-dashboard">
      <div className="view-header">
        <div className="header-info">
          <h1><FaChartLine /> Tableau de bord ingenieur</h1>
          <p className="subtitle">Vue statistique de vos affaires, equipes et pointages.</p>
        </div>
        <div className="ingenieur-dashboard-tag">Vue analytics</div>
        <div className="ingenieur-action-buttons">
          <button type="button" className="ingenieur-secondary-btn" onClick={() => setCurrentPage('affaires')}>
            <FaBriefcase /> Affaires
          </button>
          <button type="button" className="ingenieur-secondary-btn" onClick={() => setCurrentPage('liste-pointage')}>
            <FaClipboardList /> Liste pointage
          </button>
          <button type="button" className="ingenieur-primary-btn" onClick={() => setCurrentPage('new-pointage')}>
            <FaArrowRight /> Nouveau pointage
          </button>
        </div>
      </div>

      <div className="ingenieur-stats-grid">
        <div className="ingenieur-summary-card kpi-primary">
          <span className="summary-label">Affaires suivies</span>
          <strong>{stats.affairesCount}</strong>
          <span className="summary-helper">
            {stats.affairesCount ? Math.round(stats.totalEmployees / stats.affairesCount) : 0} employe(s) / affaire
          </span>
        </div>
        <div className="ingenieur-summary-card kpi-neutral">
          <span className="summary-label">Pointages saisis</span>
          <strong>{stats.createdPointages}</strong>
          <span className="summary-helper">sur {stats.totalEmployees} lignes suivies</span>
        </div>
        <div className="ingenieur-summary-card kpi-success">
          <span className="summary-label">Taux de presence</span>
          <strong>{stats.attendanceRate}%</strong>
          <span className="summary-helper">{stats.absent} absent(s) a ce jour</span>
        </div>
        <div className="ingenieur-summary-card kpi-warning">
          <span className="summary-label">Heures pointees</span>
          <strong>{stats.totalHours.toFixed(1)} h</strong>
          <span className="summary-helper">Moyenne {stats.avgHoursPerEmployee.toFixed(1)} h / employe</span>
        </div>
      </div>

      {loading ? (
        <div className="ingenieur-empty-state">Chargement des statistiques...</div>
      ) : error ? (
        <div className="ingenieur-empty-state error">{error}</div>
      ) : (
        <>
          <div className="ingenieur-dashboard-panels">
            <section className="ingenieur-panel-card">
              <div className="ingenieur-panel-header">
                <h3><FaBriefcase /> Repartition par affaire</h3>
                <span className="ingenieur-mini-badge">Top {affaireStats.length}</span>
              </div>

              {affaireStats.length === 0 ? (
                <div className="ingenieur-empty-state">Aucune affaire disponible.</div>
              ) : (
                affaireStats.map((affaire) => {
                  const presenceRate = affaire.employees.length
                    ? Math.round((affaire.presentCount / affaire.employees.length) * 100)
                    : 0;
                  const hourShare = toPercent(affaire.totalHours, totalAffaireHours);

                  return (
                    <div key={affaire.code} className="ingenieur-affaire-stat-row">
                      <div className="ingenieur-affaire-top">
                        <div>
                          <strong>{affaire.code}</strong>
                          <div className="ingenieur-affaire-meta">
                            <span>{affaire.client}</span>
                            <span>{affaire.site}</span>
                            <span>{affaire.employees.length} employe(s)</span>
                          </div>
                        </div>
                        <span className="hours-pill"><FaClock /> {affaire.totalHours.toFixed(1)} h</span>
                      </div>
                      <div className="ingenieur-affaire-metrics">
                        <span>{presenceRate}% presence</span>
                        <span>{hourShare}% des heures du perimetre</span>
                      </div>
                      <div className="ingenieur-progress-track">
                        <div className="ingenieur-progress-fill" style={{ width: `${Math.min(hourShare, 100)}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </section>

            <section className="ingenieur-panel-card ingenieur-status-panel">
              <div className="ingenieur-panel-header">
                <h3><FaChartPie /> Distribution des statuts</h3>
              </div>
              <ul className="ingenieur-status-distribution">
                {statusDistribution.map((statusItem) => {
                  const Icon = statusItem.icon;

                  return (
                    <li key={statusItem.key} className={`ingenieur-status-item ${statusItem.key}`}>
                      <div className="ingenieur-status-item-head">
                        <span><Icon /> {statusItem.label}</span>
                        <strong>{statusItem.value}</strong>
                      </div>
                      <div className="ingenieur-status-track">
                        <div className={`ingenieur-status-fill ${statusItem.key}`} style={{ width: `${statusItem.percent}%` }} />
                      </div>
                      <span className="ingenieur-status-percent">{statusItem.percent}%</span>
                    </li>
                  );
                })}
              </ul>
              <div className="ingenieur-note-box">Jours d'absence cumules : {stats.totalAbsenceDays}</div>
            </section>
          </div>

          <div className="ingenieur-panel-card">
            <div className="ingenieur-panel-header">
              <h3><FaClipboardList /> Derniers pointages</h3>
              <span className="ingenieur-mini-badge">Top 8 heures</span>
            </div>
            <div className="ingenieur-data-table-wrapper">
              <table className="ingenieur-data-table">
                <thead>
                  <tr>
                    <th>Employe</th>
                    <th>Affaire</th>
                    <th>Client</th>
                    <th>Site</th>
                    <th>Heures</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRows.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center' }}>Aucune donnee disponible.</td>
                    </tr>
                  ) : (
                    recentRows.map((employee) => {
                      const statusClass = normalizeText(employee.status).replace(/\s+/g, '-');

                      return (
                        <tr key={employee.id}>
                          <td>{employee.name}</td>
                          <td>{employee.affaireNumero}</td>
                          <td>{employee.client}</td>
                          <td>{employee.site}</td>
                          <td>{employee.totHrsTravaillees.toFixed(1)} h</td>
                          <td>
                            <span className={`ingenieur-status-badge ${statusClass}`}>{employee.status}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default IngenieurPage;
