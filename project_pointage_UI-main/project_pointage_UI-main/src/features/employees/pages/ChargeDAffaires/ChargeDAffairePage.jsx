import React, { useState, useEffect, useContext } from 'react';
import * as XLSX from 'xlsx';
import { NotificationContext } from '../../../notifications/NotificationContext';
import {
  FaSync,
  FaFileExport,
  FaClipboardList,
  FaUsers,
  FaUserCheck,
  FaUserTimes,
  FaArrowRight,
  FaChevronLeft,
  FaChevronRight,
  FaAngleDoubleLeft,
  FaAngleDoubleRight,
  FaTrash,
  FaEdit,
  FaSave,
  FaTimes,
  FaCalendarAlt,
  FaHardHat,
  FaPaperPlane,
  FaPlus,
  FaFileImport,
  FaSearch
} from 'react-icons/fa';
import './ChargeDAffaire.css';

const formatHours = (h) => (h == null || parseFloat(h) === 0) ? '0h' : `${Math.round(h)}h`;
const formatDays = (d) => (d == null || parseFloat(d) === 0) ? 0 : Math.max(1, Math.round(d));

const ChargeDAffairePage = ({ user }) => {
  const { addNotification } = useContext(NotificationContext);
  const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';
  const API_EMPLOYEE = `${API_BASE}/charge-daffaire`;
  const API_ADMIN = import.meta.env.VITE_APP_API_ADMIN_URL || `${API_BASE}/admin`;
  const [reports, setReports] = useState([]);
  const [chargeDAffaires, setChargeDAffaires] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [selectedChargeDAffaireId, setSelectedChargeDAffaireId] = useState(user?.id || '');
  const [transmissionTarget, setTransmissionTarget] = useState('ingenieur');
  const [selectedEngineerId, setSelectedEngineerId] = useState('');
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const [activeActivityModal, setActiveActivityModal] = useState(null);
  const [editingProgress, setEditingProgress] = useState(null);
  const [editingHours, setEditingHours] = useState(null);
  const [isEditingActivity, setIsEditingActivity] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEmployee, setNewEmployee] = useState({
    email: '',
    matricule: '',
    role: 'employé',
    affaireNumero: '',
    client: '',
    site: '',
    plannedHours: 0,
    chargeDAffaireId: user?.id || '',
    nbrJrsAbsence: 0,
    totHrsDimanche: 0,
    nbrJrsFeries: 0,
    nbrJrsFeriesTravailes: 0,
    nbrJrsConges: 0,
    nbrJrsDeplacementsMaroc: 0,
    nbrJrsPaniers: 0,
    nbrJrsDetente: 0,
    nbrJrsDeplacementsExpatrie: 0,
    nbrJrsRecuperation: 0,
    nbrJrsMaladie: 0,
    chantierAtelier: '',
    totHrsTravaillees: 0,
    tauxHoraire: 0,
    deviseTaux: 'EUR'
  });
  const [syncEmpLoading, setSyncEmpLoading] = useState(false);
  const fileInputRef = React.useRef(null);
  const [affaires, setAffaires] = useState([]);
  const API_AFFAIRES = `${API_BASE}/affaires`;
  const API_SYNC = `${API_BASE}/sync`;
  const normalizeExcelKey = (key) => String(key || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const normalizeLookupValue = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const normalizeLookupKey = (value) => normalizeLookupValue(value).replace(/\s+/g, '');

  const formatImportedEmployee = (emp) => ({
    ...emp,
    codeAffaire: emp?.codeAffaire || emp?.affaireNumero || '',
    affaireNumero: emp?.codeAffaire || emp?.affaireNumero || '',
    name: emp?.name || (emp?.nom && emp?.prenom ? `${emp.nom} ${emp.prenom}` : emp?.nom || 'Inconnu')
  });

  const findMatchingEmployee = (candidate, employeeList) => {
    const targetEmail = normalizeLookupKey(candidate?.email);
    const targetMatricule = normalizeLookupKey(candidate?.matricule);
    const targetName = normalizeLookupValue(candidate?.name);

    return employeeList.find((employee) => {
      const employeeEmail = normalizeLookupKey(employee?.email);
      const employeeMatricule = normalizeLookupKey(employee?.matricule);
      const employeeName = normalizeLookupValue(
        employee?.name || (employee?.nom && employee?.prenom ? `${employee.nom} ${employee.prenom}` : employee?.nom || '')
      );

      if (targetEmail && employeeEmail && targetEmail === employeeEmail) {
        return true;
      }

      if (targetMatricule && employeeMatricule && targetMatricule === employeeMatricule) {
        return true;
      }

      return Boolean(targetMatricule && targetName && employeeMatricule === targetMatricule && employeeName === targetName);
    });
  };

  const fetchReports = async () => {
    try {
      setLoading(true);
      const targetId = selectedChargeDAffaireId || user?.id;
      const url = targetId
        ? `${API_EMPLOYEE}/employees?chargeDAffaireId=${targetId}`
        : `${API_EMPLOYEE}/employees`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        const formattedData = data.map(emp => ({
          ...emp,
          codeAffaire: emp.codeAffaire || emp.affaireNumero || '',
          affaireNumero: emp.codeAffaire || emp.affaireNumero || '',
          name: emp.name || (emp.nom && emp.prenom ? `${emp.nom} ${emp.prenom}` : emp.nom || 'Inconnu')
        }));
        setReports(formattedData);
      }
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [selectedChargeDAffaireId, user?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedEngineerId]);

  useEffect(() => {
    const fetchAffaires = async () => {
      try {
        const response = await fetch(API_AFFAIRES);
        if (response.ok) {
          const data = await response.json();
          setAffaires(data);
        }
      } catch (error) {
        console.error("Error fetching affaires:", error);
      }
    };
    fetchAffaires();
  }, [API_AFFAIRES]);

  const handleExcelUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setSyncEmpLoading(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);

        let successCount = 0;
        let knownReports = reports.map(formatImportedEmployee);
        const normalizeKey = (key) => String(key || '').toLowerCase().replace(/\s+/g, '').replace(/[éèê]/g, 'e');

        for (const rawRow of data) {
          const row = {};
          Object.keys(rawRow).forEach(k => { row[normalizeKey(k)] = rawRow[k]; });
          Object.keys(rawRow).forEach(k => { row[normalizeExcelKey(k)] = rawRow[k]; });
          row['affaire'] = row['affaire']
            || row['affairen']
            || row['affaireno']
            || row['affairenumero']
            || row['codeaffaire']
            || row['numeroaffaire']
            || row['naffaire']
            || row['numaffaire']
            || row['numerodaffaire']
            || null;

          const nom = row['nom'] || row['nomcomplet'] || row['name'] || row['fullname'] || row['employe'];
          const matricule = row['matricule'] || row['matriculeemploye'] || row['code'] || row['id'] || row['badge'] || '';
          const inferredAffaireCell = Object.entries(row).find(([key, value]) => {
            if (value == null || String(value).trim() === '') return false;
            return key.includes('affaire') || key.includes('projet');
          })?.[1];
          let rawAffaireNumero = row['affaire'] != null ? String(row['affaire']).trim() : null;
          if (!rawAffaireNumero && inferredAffaireCell != null) {
            rawAffaireNumero = String(inferredAffaireCell).trim();
          }
          if (!rawAffaireNumero) {
            const matchedAffaireByCell = Object.values(rawRow)
              .map((value) => (value == null ? null : String(value).trim()))
              .find((value) => value && affaires.some((affaire) => (
                String(affaire?.codeAffaire || '').trim() === value
                || String(affaire?.affaireNumero || '').trim() === value
                || String(affaire?.id || '').trim() === value
              )));
            rawAffaireNumero = matchedAffaireByCell || null;
          }
          const matchedAffaire = rawAffaireNumero
            ? affaires.find((affaire) => (
              String(affaire?.codeAffaire || '').trim() === rawAffaireNumero
              || String(affaire?.affaireNumero || '').trim() === rawAffaireNumero
              || String(affaire?.id || '').trim() === rawAffaireNumero
            ))
            : null;
          const resolvedAffaireNumero = matchedAffaire?.codeAffaire
            ? String(matchedAffaire.codeAffaire).trim()
            : rawAffaireNumero;
          if (!nom) continue;

          const newEmpData = {
            name: nom,
            email: row['email'] || row['mail'] || row['courriel'] || null,
            matricule: String(matricule).trim(),
            role: 'employé',
            affaireNumero: resolvedAffaireNumero,
            projectId: matchedAffaire?.id || null,
            client: row['client'] || row['tiers'] || null,
            site: row['site'] || row['lieu'] || row['chantier'] || null,
            plannedHours: parseFloat(row['heuresplanifiees'] || row['plannedhours'] || 0),
            chargeDAffaireId: user?.id,
            status: 'En attente',
            totHrsTravaillees: 0,
            nbrJrsTravaillees: 0,
            nbrJrsAbsence: 0,
            totHrsDimanche: 0,
            nbrJrsFeries: 0,
            nbrJrsFeriesTravailes: 0,
            nbrJrsConges: 0,
            nbrJrsDeplacementsMaroc: 0,
            nbrJrsPaniers: 0,
            nbrJrsDetente: 0,
            nbrJrsDeplacementsExpatrie: 0,
            nbrJrsRecuperation: 0,
            nbrJrsMaladie: 0,
            actif: true
          };

          const existingEmployee = findMatchingEmployee(newEmpData, knownReports);
          const payload = existingEmployee
            ? {
              ...existingEmployee,
              name: newEmpData.name,
              email: newEmpData.email || existingEmployee.email || null,
              matricule: newEmpData.matricule || existingEmployee.matricule || '',
              affaireNumero: newEmpData.affaireNumero || existingEmployee.codeAffaire || existingEmployee.affaireNumero || null,
              codeAffaire: newEmpData.affaireNumero || existingEmployee.codeAffaire || existingEmployee.affaireNumero || null,
              projectId: newEmpData.projectId ?? existingEmployee.projectId ?? existingEmployee.affaireId ?? null,
              client: newEmpData.client || existingEmployee.client || null,
              site: newEmpData.site || existingEmployee.site || null,
              plannedHours: newEmpData.plannedHours || existingEmployee.plannedHours || 0,
              chargeDAffaireId: newEmpData.chargeDAffaireId || existingEmployee.chargeDAffaireId || user?.id,
              actif: existingEmployee.actif ?? true
            }
            : newEmpData;

          const response = await fetch(existingEmployee ? `${API_EMPLOYEE}/employees/${existingEmployee.id}` : `${API_EMPLOYEE}/employees`, {
            method: existingEmployee ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (response.ok) {
            successCount++;
            const savedEmployee = await response.json().catch(() => null);
            if (savedEmployee) {
              const formattedEmployee = formatImportedEmployee(savedEmployee);
              knownReports = existingEmployee
                ? knownReports.map((employee) => employee.id === formattedEmployee.id ? formattedEmployee : employee)
                : [...knownReports, formattedEmployee];
            }
          } else {
            console.error('Erreur import employe', response.status, await response.text());
          }
        }
        alert(`${successCount} employés importés.`);
        fetchReports();
      } catch (err) {
        console.error(err);
        alert("Erreur import Excel");
      } finally {
        setSyncEmpLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleSyncSQL = async () => {
    setSyncEmpLoading(true);
    try {
      const res = await fetch(`${API_SYNC}/employees?chargeDAffaireId=${user.id}`, { method: 'POST' });
      if (res.ok) {
        alert("Synchronisation réussie");
        fetchReports();
      }
    } catch (error) {
      console.error("Erreur synchronisation", error);
      alert("Erreur synchronisation");
    } finally {
      setSyncEmpLoading(false);
    }
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`${API_EMPLOYEE}/employees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newEmployee, chargeDAffaireId: user.id }),
      });
      if (response.ok) {
        fetchReports();
        setShowAddForm(false);
        setNewEmployee({
          name: '', email: '', matricule: '', role: 'employé', affaireNumero: '', client: '', site: '',
          plannedHours: 0, chargeDAffaireId: user.id || '', nbrJrsAbsence: 0, totHrsDimanche: 0,
          nbrJrsFeries: 0, nbrJrsFeriesTravailes: 0, nbrJrsConges: 0, nbrJrsDeplacementsMaroc: 0,
          nbrJrsPaniers: 0, nbrJrsDetente: 0, nbrJrsDeplacementsExpatrie: 0, nbrJrsRecuperation: 0,
          nbrJrsMaladie: 0, chantierAtelier: '', totHrsTravaillees: 0, tauxHoraire: 0, deviseTaux: 'EUR'
        });
      }
    } catch (error) {
      console.error("Error adding employee:", error);
    }
  };

  const handleDeleteEmployee = async (id) => {
    if (!window.confirm("Supprimer cet employé ?")) return;
    try {
      const response = await fetch(`${API_EMPLOYEE}/employees/${id}`, { method: 'DELETE' });
      if (response.ok) fetchReports();
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    const fetchManagers = async () => {
      try {
        const response = await fetch(`${API_ADMIN}/gestionnaires`);
        if (!response.ok) return;
        const data = await response.json();
        const filtered = data.filter(manager => {
          const r = String(manager.role || '').toLowerCase();
          return r.includes('charge') || r.includes('daffaire');
        });
        const engineerList = data.filter((manager) => {
          const role = String(manager.role || '').toLowerCase();
          return role.includes('ingenieur') || role.includes('ingénieur');
        });
        setChargeDAffaires(filtered);
        setEngineers(engineerList);
      } catch (error) {
        console.error("Error fetching managers:", error);
      }
    };

    fetchManagers();
  }, [API_ADMIN]);

  useEffect(() => {
    const availableEngineerIds = engineers.map((engineer) => String(engineer.id));

    if (!selectedEngineerId) {
      return;
    }

    if (!availableEngineerIds.includes(String(selectedEngineerId))) {
      setSelectedEngineerId('');
    }
  }, [engineers, selectedEngineerId]);

  const openActivityModal = (report, editMode = false) => {
    setActiveActivityModal(report);
    setIsEditingActivity(editMode);
    setEditingHours(report?.totHrsTravaillees ?? 0);
    setEditingProgress(report?.projectProgress ?? 0);
  };

  const closeActivityModal = () => {
    setActiveActivityModal(null);
    setIsEditingActivity(false);
    setEditingHours(null);
    setEditingProgress(null);
  };

  const resolveAffaireForEmployee = (employee) => {
    const employeeProjectId = employee?.projectId != null ? String(employee.projectId) : '';
    const employeeAffaireCode = normalizeLookupKey(employee?.affaireNumero || employee?.codeAffaire || '');

    return affaires.find((affaire) => {
      const affaireId = affaire?.id != null ? String(affaire.id) : '';
      const affaireCode = normalizeLookupKey(affaire?.codeAffaire || affaire?.affaireNumero || '');

      return (employeeProjectId && affaireId === employeeProjectId)
        || (employeeAffaireCode && affaireCode === employeeAffaireCode);
    }) || null;
  };

  const getProjectPlannedHours = (employee) => {
    const employeePlannedHours = Number(employee?.plannedHours);
    if (Number.isFinite(employeePlannedHours) && employeePlannedHours > 0) {
      return employeePlannedHours;
    }

    const matchedAffaire = resolveAffaireForEmployee(employee);
    const affairePlannedHours = Number(
      matchedAffaire?.heuresEstimees
      ?? matchedAffaire?.plannedHours
      ?? matchedAffaire?.currentPlanned
      ?? 0
    );

    return Number.isFinite(affairePlannedHours) ? affairePlannedHours : 0;
  };

  const buildDailyReportExportRows = (employees) => employees.map((emp) => ({
    'Nom complet': emp.name,
    'Matricule': emp.matricule,
    'Affaire NÂ°': emp.affaireNumero || emp.codeAffaire || '-',
    'Client': emp.client || '-',
    'Site': emp.site || '-',
    'Heures PlanifiÃƒÂ©es': getProjectPlannedHours(emp),
    'Statut': emp.status || 'En attente',
    'Hrs travailÃ©es': formatHours(emp.totHrsTravaillees),
    'Jrs travaillÃ©s': formatDays(emp.nbrJrsTravaillees),
    'Jrs Absence': formatDays(emp.nbrJrsAbsence),
    'Hrs Dimanche': formatHours(emp.totHrsDimanche),
    'Jrs Fériés': formatDays(emp.nbrJrsFeries),
    'Jrs Fériés Trav.': formatDays(emp.nbrJrsFeriesTravailes),
    'Jrs Congés': formatDays(emp.nbrJrsConges),
    'Jrs Dépl. Maroc': formatDays(emp.nbrJrsDeplacementsMaroc),
    'Jrs Paniers': formatDays(emp.nbrJrsPaniers),
    'Jrs Détente': formatDays(emp.nbrJrsDetente),
    'Jrs Dépl. Expat': formatDays(emp.nbrJrsDeplacementsExpatrie),
    'Jrs Récup': formatDays(emp.nbrJrsRecuperation),
    'Jrs Maladie': formatDays(emp.nbrJrsMaladie),
    'Chantier/Atelier': emp.chantierAtelier || '-'
  }));

  const handleExportEmployees = () => {
    const dataToExport = buildDailyReportExportRows(filteredReports);

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Employés");
    XLSX.writeFile(workbook, "Rapport_Journalier.xlsx");
  };


  const handleExportReports = async () => {
    setIsExporting(true);
    try {
      const targetChargeDAffaireId = selectedChargeDAffaireId || user?.id;
      const url = targetChargeDAffaireId
        ? `${API_EMPLOYEE}/employees?chargeDAffaireId=${targetChargeDAffaireId}`
        : `${API_EMPLOYEE}/employees`;
      const response = await fetch(url);
      if (!response.ok) {
        console.error('Failed to fetch latest employee data');
        return;
      }

      const latestDataRaw = await response.json();

      const seen = new Set();
      const formattedData = latestDataRaw
        .filter(emp => {
          const safeName = String(emp.name || emp.nom || '').toLowerCase().trim();
          const safeMatricule = String(emp.matricule || '').toLowerCase().trim();
          const key = `${safeName}_${safeMatricule}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map(emp => {
          const matchedAffaire = resolveAffaireForEmployee(emp);
          const resolvedPlannedHours = getProjectPlannedHours(emp);

          return {
            ...emp,
            name: emp.name || (emp.nom && emp.prenom ? `${emp.nom} ${emp.prenom}` : emp.nom || 'Inconnu'),
            projectId: emp.projectId ?? matchedAffaire?.id ?? null,
            affaireNumero: emp.affaireNumero || emp.codeAffaire || matchedAffaire?.codeAffaire || '-',
            codeAffaire: emp.codeAffaire || emp.affaireNumero || matchedAffaire?.codeAffaire || '-',
            plannedHours: resolvedPlannedHours,
          };
        });

      const dataToExport = formattedData.map(emp => ({
        'Nom complet': emp.name,
        'Matricule': emp.matricule,
        'Affaire N°': emp.affaireNumero || emp.codeAffaire || '-',
        'Client': emp.client || '-',
        'Site': emp.site || '-',
        'Heures Planifiées': getProjectPlannedHours(emp),
        'Statut': emp.status,
        'Hrs travailées': formatHours(emp.totHrsTravaillees),
        'Jrs travaillés': formatDays(emp.nbrJrsTravaillees),
        'Jrs Absence': formatDays(emp.nbrJrsAbsence),
        'Hrs Dimanche': formatHours(emp.totHrsDimanche),
        'Jrs Fériés': formatDays(emp.nbrJrsFeries),
        'Jrs Fériés Trav.': formatDays(emp.nbrJrsFeriesTravailes),
        'Jrs Congés': formatDays(emp.nbrJrsConges),
        'Jrs Dépl. Maroc': formatDays(emp.nbrJrsDeplacementsMaroc),
        'Jrs Paniers': formatDays(emp.nbrJrsPaniers),
        'Jrs Détente': formatDays(emp.nbrJrsDetente),
        'Jrs Dépl. Expat': formatDays(emp.nbrJrsDeplacementsExpatrie),
        'Jrs Récup': formatDays(emp.nbrJrsRecuperation),
        'Jrs Maladie': formatDays(emp.nbrJrsMaladie),
        'Chantier/Atelier': emp.chantierAtelier || '-'
      }));

      const worksheet = XLSX.utils.json_to_sheet(dataToExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Rapport Journalier");
      XLSX.writeFile(workbook, "Rapport_Journalier.xlsx");

      if (transmissionTarget === 'admin') {
        addNotification(
          `Le Chargé d'Affaire ${user?.name || 'Utilisateur'} a transmis le rapport de pointage (${dataToExport.length} employés).`,
          'success',
          dataToExport,
          'admin',
          null,
          {
            senderRole: 'chargeDAffaire',
            senderId: user?.id,
            senderName: user?.name,
            category: 'rapport_transmission'
          }
        );

        alert("Rapport transmis à l'Admin avec succès.");
        return;
      }

      const recipientEngineerId = String(selectedEngineerId || '').trim();

      if (!recipientEngineerId) {
        alert("Sélectionnez un ingénieur pour transmettre le rapport.");
        return;
      }

      const normalizedEngineerId = Number(recipientEngineerId);
      const recipientEngineer = engineers.find((engineer) => String(engineer.id) === recipientEngineerId);
      const recipientLabel = recipientEngineer?.name || "l'ingénieur sélectionné";

      const assignmentResponses = await Promise.all(
        formattedData
          .filter((emp) => emp?.id != null)
          .map((emp) => fetch(`${API_EMPLOYEE}/employees/${emp.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...emp,
              chargeDAffaireId: emp.chargeDAffaireId || targetChargeDAffaireId || user?.id || null,
              ingenieurId: Number.isNaN(normalizedEngineerId) ? emp.ingenieurId : normalizedEngineerId,
            }),
          }))
      );

      if (assignmentResponses.some((result) => !result.ok)) {
        throw new Error("Erreur lors de l'affectation du rapport à l'ingénieur.");
      }

      setSelectedEngineerId(recipientEngineerId);
      setReports((prev) => prev.map((emp) => ({
        ...emp,
        ingenieurId: Number.isNaN(normalizedEngineerId) ? emp.ingenieurId : normalizedEngineerId,
      })));

      addNotification(
        `Le Chargé d'Affaire ${user?.name || 'Utilisateur'} a transmis le rapport de pointage (${dataToExport.length} employés).`,
        'success',
        dataToExport,
        'ingenieur',
        recipientEngineerId,
        {
          senderRole: 'chargeDAffaire',
          senderId: user?.id,
          senderName: user?.name,
          category: 'rapport_transmission'
        }
      );

      alert(`Rapport transmis à ${recipientLabel} avec succès.`);
    } catch (error) {
      console.error("Error exporting reports:", error);
      alert("Erreur lors de la transmission du rapport.");
    } finally {
      setIsExporting(false);
    }
  };


  const handleUpdateProgress = async (empId, progress) => {
    try {
      const emp = reports.find(e => e.id === empId);
      const response = await fetch(`${API_EMPLOYEE}/employees/${empId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...emp, projectProgress: parseInt(progress, 10) })
      });

      if (response.ok) {
        fetchReports();
        if (activeActivityModal && activeActivityModal.id === empId) {
          setActiveActivityModal(prev => ({ ...prev, projectProgress: parseInt(progress, 10) }));
        }
      } else {
        alert("Erreur lors de la mise à jour de la progression");
      }
    } catch (error) {
      console.error("Error updating progress:", error);
      alert("Erreur serveur");
    }
  };

  const handleHoursChange = async (id, value) => {
    const emp = reports.find(e => e.id === id);
    if (!emp) return;

    const hours = parseFloat(value) || 0;
    const updatedEmp = {
      ...emp,
      totHrsTravaillees: hours,
      status: hours > 0 ? 'Présent' : 'En attente',
      nbrJrsTravaillees: hours > 0 ? (emp.nbrJrsTravaillees || 0) + 1 : emp.nbrJrsTravaillees
    };

    setReports(prev => prev.map(e => e.id === id ? updatedEmp : e));
    if (activeActivityModal && activeActivityModal.id === id) {
      setActiveActivityModal(updatedEmp);
      setEditingHours(hours);
    }

    try {
      await fetch(`${API_EMPLOYEE}/employees/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedEmp),
      });
    } catch (error) {
      console.error("Error updating hours:", error);
      fetchReports();
    }
  };

  const handleDeleteAll = async () => {
    if (filteredReports.length === 0) return;

    if (window.confirm(`Êtes-vous sûr de vouloir supprimer les ${filteredReports.length} employés affichés ? Cette action est irréversible.`)) {
      try {
        setLoading(true);
        // Delete each visible employee one by one as the current API supports single deletes
        await Promise.all(filteredReports.map(emp =>
          fetch(`${API_EMPLOYEE}/employees/${emp.id}`, { method: 'DELETE' })
        ));

        // Refresh the list after all deletions are done
        fetchReports();
      } catch (error) {
        console.error("Error deleting all employees:", error);
        alert("Une erreur est survenue lors de la suppression.");
      } finally {
        setLoading(false);
      }
    }
  };

  const filteredReports = selectedEngineerId
    ? reports.filter((report) => String(report?.ingenieurId ?? '') === String(selectedEngineerId))
    : [];

  const hasSelectedRecipients = transmissionTarget === 'admin'
    || Boolean(selectedEngineerId);

  const canSendReport = Boolean(
    selectedChargeDAffaireId
    && reports.length > 0
    && !isExporting
    && hasSelectedRecipients
  );

  const stats = {
    total: filteredReports.length,
    present: filteredReports.filter(r => r.status === 'Présent' || r.status === 'Sortie').length,
    absent: filteredReports.filter(r => r.status === 'Absent').length
  };

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredReports.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredReports.length / itemsPerPage);

  const paginate = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const renderPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      let start = Math.max(1, currentPage - 2);
      let end = Math.min(totalPages, start + maxVisible - 1);

      if (end === totalPages) {
        start = Math.max(1, end - maxVisible + 1);
      }

      for (let i = start; i <= end; i++) pages.push(i);
    }
    return pages;
  };

  return (
    <div className="charge-daffaire-container">
      <div className="view-header">
        <div className="header-info">
          <h1>Espace Chargé d'affaire</h1>
          <p className="subtitle">Gestion des projets et pointage des équipes</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            className="refresh-btn"
            onClick={handleSyncSQL}
            disabled={syncEmpLoading}
            style={{ background: '#4f46e5', color: 'white' }}
          >
            <FaSync className={syncEmpLoading ? 'fa-spin' : ''} />
            {syncEmpLoading ? 'Synchronisation...' : 'Sync SQL'}
          </button>
          <button
            className="refresh-btn"
            onClick={() => fileInputRef.current?.click()}
            style={{ background: '#10b981', color: 'white' }}
          >
            <FaFileImport /> Import Excel
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleExcelUpload}
            style={{ display: 'none' }}
            accept=".xlsx,.xls"
          />
          <button
            className="refresh-btn"
            onClick={() => setShowAddForm(!showAddForm)}
            style={{ background: '#f59e0b', color: 'white' }}
          >
            <FaPlus /> {showAddForm ? 'Fermer' : 'Ajouter Employé'}
          </button>
        </div>
      </div>

      <div className="workflow-container">
        <div className={`workflow-step ${!selectedEngineerId ? 'active' : 'completed'}`}>
          <div className="step-number">1</div>
          <div className="step-content">
            <h3>Choisir l'ingénieur</h3>
            <select
              className="charge-daffaire-selector-main"
              value={selectedEngineerId}
              onChange={(e) => setSelectedEngineerId(e.target.value)}
            >
              <option value="">-- Sélectionnez un ingénieur --</option>
              {engineers.map(engineer => <option key={engineer.id} value={engineer.id}>{engineer.name}</option>)}
            </select>
          </div>
        </div>

        <div className={`workflow-step ${selectedEngineerId ? 'active' : 'disabled'}`}>
          <div className="step-number">2</div>
          <div className="step-content">
            <h3>Saisie du Pointage</h3>
            <p>Marquez la présence des employés dans la liste ci-dessous.</p>
          </div>
        </div>

        <div className={`workflow-step ${selectedEngineerId && reports.length > 0 ? 'active' : 'disabled'}`}>
          <div className="step-number">3</div>
          <div className="step-content">
            <h3>Transmettre</h3>
            <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.5rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>Destinataire</label>
                <select
                  className="charge-daffaire-selector-main"
                  value={transmissionTarget}
                  onChange={(e) => setTransmissionTarget(e.target.value)}
                  disabled={!selectedChargeDAffaireId || isExporting || reports.length === 0}
                >
                  <option value="ingenieur">Ingénieur</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {transmissionTarget === 'ingenieur' && (
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  <label style={{ fontWeight: 600 }}>Sélectionner l'ingénieur destinataire</label>
                  <select
                    className="charge-daffaire-selector-main"
                    value={selectedEngineerId}
                    onChange={(e) => setSelectedEngineerId(e.target.value)}
                    disabled={!selectedChargeDAffaireId || isExporting || reports.length === 0 || engineers.length === 0}
                  >
                    <option value="">
                      {engineers.length === 0 ? 'Aucun ingénieur trouvé' : '-- Sélectionnez un ingénieur --'}
                    </option>
                    {engineers.map((engineer) => (
                      <option key={engineer.id} value={engineer.id}>
                        {engineer.name}
                      </option>
                    ))}
                  </select>
                  <small style={{ color: '#6b7280' }}>
                    Le rapport sera affecté à cet ingénieur et visible dans son espace.
                  </small>
                </div>
              )}

              <button
                onClick={handleExportReports}
                className="transmit-btn-workflow"
                disabled={!canSendReport}
              >
                {isExporting ? <FaSync className="fa-spin" /> : <FaPaperPlane />}
                {isExporting ? ' Transmission...' : ' Envoyer Rapport'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {showAddForm && (
        <div className="card animate-slide-down" style={{ marginBottom: '2rem' }}>
          <div className="modal-header">
            <h3><FaPlus /> Nouvel Employé</h3>
          </div>
          <form onSubmit={handleAddEmployee} className="modern-form" style={{ padding: '1rem' }}>
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="input-group">
                <label>Nom Complet</label>
                <input
                  type="text"
                  value={newEmployee.name}
                  onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label>Email</label>
                <input
                  type="email"
                  value={newEmployee.email}
                  onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label>Affaire N°</label>
                <select
                  value={newEmployee.affaireNumero}
                  onChange={(e) => {
                    const val = e.target.value;
                    const affaire = affaires.find(a => String(a.codeAffaire || a.affaireNumero) === String(val));
                    setNewEmployee({
                      ...newEmployee,
                      affaireNumero: val,
                      client: affaire?.tiersX3 || affaire?.client || '',
                      site: affaire?.site || ''
                    });
                  }}
                >
                  <option value="">-- Sélectionner --</option>
                  {affaires.map(p => (
                    <option key={p.id} value={p.codeAffaire || p.affaireNumero}>
                      {p.codeAffaire || p.affaireNumero} - {p.nomAffaire || p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label>Matricule</label>
                <input
                  type="text"
                  value={newEmployee.matricule}
                  onChange={(e) => setNewEmployee({ ...newEmployee, matricule: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label>Site</label>
                <input
                  type="text"
                  value={newEmployee.site}
                  onChange={(e) => setNewEmployee({ ...newEmployee, site: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label>Client</label>
                <input
                  type="text"
                  value={newEmployee.client}
                  onChange={(e) => setNewEmployee({ ...newEmployee, client: e.target.value })}
                  required
                />
              </div>
              <div className="input-group">
                <label>Heures Planifiées</label>
                <input
                  type="number"
                  value={newEmployee.plannedHours}
                  onChange={(e) => setNewEmployee({ ...newEmployee, plannedHours: parseFloat(e.target.value) || 0 })}
                  required
                />
              </div>
            </div>
            <div style={{ marginTop: '1rem', textAlign: 'right' }}>
              <button type="submit" className="refresh-btn" style={{ background: '#4f46e5', color: 'white' }}>
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}


      <div className="charge-daffaire-stats-grid">
        <div className="stat-card">
          <div className="stat-icon blue"><FaUsers /></div>
          <div className="stat-content">
            <span className="stat-label">Total Employés</span>
            <span className="stat-value">{stats.total}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><FaUserCheck /></div>
          <div className="stat-content">
            <span className="stat-label">Présents</span>
            <span className="stat-value">{stats.present}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon red"><FaUserTimes /></div>
          <div className="stat-content">
            <span className="stat-label">Absents</span>
            <span className="stat-value">{stats.absent}</span>
          </div>
        </div>
      </div>

      {/* <div className="projects-summary-section">
        <div className="section-title">
          <h2><FaHardHat style={{ marginRight: '10px' }} /> Mes Projets & Avancement</h2>
        </div>
        <div className="projects-grid">
          {projectStats.length === 0 ? (
            <div className="empty-projects">Aucun projet actif.</div>
          ) : (
            projectStats.map(project => (
              <div key={project.name} className="project-summary-card">
                <div className="project-header">
                  <span className="project-name">Projet #{project.name}</span>
                  <span className="project-badge">{project.employeeCount} employés</span>
                </div>
                <div className="project-progress-area">
                  <div className="progress-info">
                    <span>Avancement</span>
                    <span className="progress-val">{project.progress}%</span>
                  </div>
                  <div className="progress-bar-bg">
                    <div
                      className="progress-bar-fill"
                      style={{
                        width: `${project.progress}%`,
                        background: project.progress > 70 ? '#10b981' : project.progress > 30 ? '#4f46e5' : '#f59e0b'
                      }}
                    ></div>
                  </div>
                </div>
                <div className="project-footer">
                  <span className="presence-info">
                    <strong>{project.presentCount}</strong> présents aujourd'hui
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div> */}

      <div className="card">
        <div className="section-title">
          <h2>Rapport Journalier de Pointage</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button onClick={fetchReports} className="refresh-btn">
              <FaSync /> Actualiser
            </button>
            <button
              onClick={handleDeleteAll}
              className="refresh-btn delete-all-btn"
              disabled={filteredReports.length === 0 || loading}
              style={{
                background: '#fee2e2',
                color: '#dc2626',
                borderColor: '#fca5a5',
                opacity: (filteredReports.length === 0 || loading) ? 0.5 : 1
              }}
            >
              <FaTrash /> Vider la liste
            </button>
            <button
              onClick={handleExportEmployees}
              className="refresh-btn"
              disabled={filteredReports.length === 0}
              style={{ background: '#f1f5f9', color: '#475569', opacity: filteredReports.length === 0 ? 0.5 : 1, cursor: filteredReports.length === 0 ? 'not-allowed' : 'pointer' }}
            >
              <FaFileExport /> Télécharger Excel
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>Chargement des rapports...</div>
        ) : (
          <>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Nom de l'Employé</th>
                    <th>email</th>
                    <th>Matricule</th>
                    <th>Affaire N°</th>
                    <th>Client</th>
                    <th>Site</th>
                    <th style={{ textAlign: 'center' }}>Heures Travaillées</th>
                    <th style={{ textAlign: 'center' }}>Statut</th>
                    <th style={{ textAlign: 'center' }}>Planifié</th>
                    <th style={{ textAlign: 'center' }}>Détails</th>
                    {/* <th style={{ textAlign: 'center' }}>Tot.Hrs trav.</th>
                    <th style={{ textAlign: 'center' }}>Jrs trav.</th> */}
                  </tr>
                </thead>
                <tbody>
                  {currentItems.length === 0 ? (
                    <tr>
                      <td colSpan="11" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        {selectedEngineerId ? "Aucune donnée disponible pour cet ingénieur." : "Sélectionnez un ingénieur pour afficher ses employés."}
                      </td>
                    </tr>
                  ) : (
                    currentItems.map((report) => (
                      <tr key={report.id}>
                        <td style={{ fontWeight: 600 }}>{report.name}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{report.email}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{report.matricule}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{report.codeAffaire || report.affaireNumero || '-'}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{report.client}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{report.site}</td>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="24"
                            className="manual-time-input"
                            style={{ width: '80px', margin: '0 auto', display: 'block' }}
                            value={report.totHrsTravaillees ?? 0}
                            readOnly
                            placeholder="0"
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`status-badge-mini ${report.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {report.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="planned-hours-badge">
                            {report.plannedHours ? `${report.plannedHours}h` : '—'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'flex', gap: '5px', justifyContent: 'center' }}>
                            <button onClick={() => setActiveActivityModal(report)} className="activity-btn-small" title="Voir l'activité">
                              <FaClipboardList />
                            </button>
                            <button onClick={() => openActivityModal(report, true)} className="activity-btn-small" title="Modifier">
                              <FaEdit />
                            </button>
                            <button onClick={() => handleDeleteEmployee(report.id)} className="activity-btn-small" title="Supprimer" style={{ color: '#dc2626' }}>
                              <FaTrash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {filteredReports.length > 0 && (
              <div className="pagination">
                <div className="pagination-info">
                  Affichage de <strong>{indexOfFirstItem + 1}</strong> à <strong>{Math.min(indexOfLastItem, filteredReports.length)}</strong> sur <strong>{filteredReports.length}</strong> employés
                </div>

                <div className="pagination-pills">
                  <button
                    onClick={() => paginate(1)}
                    disabled={currentPage === 1}
                    className="pagination-pill btn-icon"
                    title="Première page"
                  >
                    <FaAngleDoubleLeft />
                  </button>
                  <button
                    onClick={() => paginate(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="pagination-pill btn-icon"
                    title="Précédent"
                  >
                    <FaChevronLeft />
                  </button>

                  <div className="pagination-numbers">
                    {renderPageNumbers().map(number => (
                      <button
                        key={number}
                        onClick={() => paginate(number)}
                        className={`pagination-number ${currentPage === number ? 'active' : ''}`}
                      >
                        {number}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => paginate(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="pagination-pill btn-icon"
                    title="Suivant"
                  >
                    <FaChevronRight />
                  </button>
                  <button
                    onClick={() => paginate(totalPages)}
                    disabled={currentPage === totalPages}
                    className="pagination-pill btn-icon"
                    title="Dernière page"
                  >
                    <FaAngleDoubleRight />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {activeActivityModal && (
        <div className="activity-modal-overlay">
          <div className="activity-modal animate-slide-up">
            <div className="modal-header">
              <div>
                <h2><FaClipboardList /> Activité Détaillée</h2>
                <p>{activeActivityModal.name} - {activeActivityModal.matricule}</p>
              </div>
              <button className="close-btn" onClick={closeActivityModal}><FaTimes /></button>
            </div>

            <div className="modal-content-grid">
              <div className="activity-section">
                <h4><FaCalendarAlt /> Absences & Congés</h4>
                <div className="activity-fields">
                  <div className="num-field">
                    <label>Jrs Absence</label>
                    <input type="number" value={activeActivityModal.nbrJrsAbsence || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Congés</label>
                    <input type="number" value={activeActivityModal.nbrJrsConges || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Maladie</label>
                    <input type="number" value={activeActivityModal.nbrJrsMaladie || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Récup.</label>
                    <input type="number" value={activeActivityModal.nbrJrsRecuperation || 0} readOnly disabled />
                  </div>
                </div>
              </div>

              <div className="activity-section">
                <h4><FaSync /> Heures & Fériés</h4>
                <div className="activity-fields">
                  <div className="num-field" style={{ flex: '1 1 100%' }}>
                    <label>Heures TravaillÃ©es</label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        max="24"
                        step="0.5"
                        value={editingHours ?? activeActivityModal.totHrsTravaillees ?? 0}
                        onChange={(e) => setEditingHours(e.target.value)}
                        readOnly={!isEditingActivity}
                        disabled={!isEditingActivity}
                        style={isEditingActivity ? { borderColor: '#818cf8', fontWeight: 'bold' } : undefined}
                      />
                      {isEditingActivity && (
                        <button
                          className="save-btn-small"
                          onClick={() => handleHoursChange(activeActivityModal.id, editingHours ?? activeActivityModal.totHrsTravaillees ?? 0)}
                          style={{
                            padding: '0.6rem 1rem',
                            background: '#4f46e5',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            fontWeight: '600'
                          }}
                        >
                          <FaSave /> Enregistrer
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="num-field">
                    <label>Hrs Dimanche</label>
                    <input type="number" value={activeActivityModal.totHrsDimanche || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Fériés</label>
                    <input type="number" value={activeActivityModal.nbrJrsFeries || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Fériés Trav.</label>
                    <input type="number" value={activeActivityModal.nbrJrsFeriesTravailes || 0} readOnly disabled />
                  </div>
                </div>
              </div>

              <div className="activity-section">
                <h4><FaHardHat /> Logistique & Terrain</h4>
                <div className="activity-fields">
                  <div className="num-field">
                    <label>Jrs Dépl. Maroc</label>
                    <input type="number" value={activeActivityModal.nbrJrsDeplacementsMaroc || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Dépl. Expat</label>
                    <input type="number" value={activeActivityModal.nbrJrsDeplacementsExpatrie || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Paniers</label>
                    <input type="number" value={activeActivityModal.nbrJrsPaniers || 0} readOnly disabled />
                  </div>
                  <div className="num-field">
                    <label>Jrs Détente</label>
                    <input type="number" value={activeActivityModal.nbrJrsDetente || 0} readOnly disabled />
                  </div>
                </div>
              </div>

              <div className="activity-section">
                <h4 style={{ color: '#4f46e5' }}><FaSync /> Avancement Affaire (%)</h4>
                <div className="activity-fields">
                  <div className="num-field" style={{ flex: '1' }}>
                    <label>Progression Actuelle</label>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        defaultValue={activeActivityModal.projectProgress || 0}
                        onChange={(e) => setEditingProgress(e.target.value)}
                        style={{ borderColor: '#818cf8', fontWeight: 'bold' }}
                      />
                      <button
                        className="save-btn-small"
                        onClick={() => handleUpdateProgress(activeActivityModal.id, editingProgress || activeActivityModal.projectProgress || 0)}
                        style={{
                          padding: '0.6rem 1rem',
                          background: '#4f46e5',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontWeight: '600'
                        }}
                      >
                        <FaSave /> Enregistrer
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="activity-section-full">
                <div className="text-field">
                  <label>Chantier / Atelier</label>
                  <input type="text" value={activeActivityModal.chantierAtelier || '-'} readOnly disabled />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="save-btn-alt" onClick={closeActivityModal}>Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChargeDAffairePage;

