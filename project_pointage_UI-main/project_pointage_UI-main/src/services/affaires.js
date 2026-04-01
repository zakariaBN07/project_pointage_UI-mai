const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';
const API_EMPLOYEE = import.meta.env.VITE_APP_API_EMPLOYEE_URL || `${API_BASE}/charge-daffaire`;
const API_AFFAIRES = import.meta.env.VITE_APP_API_AFFAIRES_URL || `${API_BASE}/affaires`;

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const extractCurrentPlanned = (affaire) => (
  toNumber(affaire?.currentPlanned ?? affaire?.plannedHours ?? 0)
);

const findAffaireRecordByIdentifier = (affaires, identifier) => {
  const normalizedIdentifier = String(identifier ?? '').trim();
  if (!normalizedIdentifier) return null;

  return affaires.find((affaire) => {
    const affaireDbId = String(affaire?.id ?? '').trim();
    const affaireCode = String(affaire?.codeAffaire ?? affaire?.affaireNumero ?? '').trim();
    return affaireDbId === normalizedIdentifier || affaireCode === normalizedIdentifier;
  }) || null;
};

export const AffairesApi = {
  // GET affaires derived from employees table grouped by affaireNumero
  listAffaires: async () => {
    // 1. Fetch data from both sources
    const [empRes, projRes] = await Promise.all([
      fetch(`${API_EMPLOYEE}/employees`),
      fetch(API_AFFAIRES)
    ]);

    const employees = empRes.ok ? await empRes.json() : [];
    const backendAffaires = projRes.ok ? await projRes.json() : [];

    const affairesMap = {};

    // 2. Start with all backend affaires (monitored)
    backendAffaires.forEach(bp => {
      const key = bp.codeAffaire || String(bp.id);
      affairesMap[key] = {
        affaireId: bp.id,
        id: bp.id,
        isMonitored: true,
        affaireNumero: bp.codeAffaire,
        codeAffaire: bp.codeAffaire,
        name: bp.nomAffaire || `Affaire ${bp.codeAffaire || bp.id}`,
        nomAffaire: bp.nomAffaire,
        username: bp.tiersX3 || bp.client || 'Client Inconnu',
        plannedHours: bp.plannedHours || 0,
        consumedHours: bp.consumedHours || 0,
        remainingHours: bp.remainingHours || 0,
        progressPercent: bp.progressPercent || 0,
        timePercent: bp.timePercent || 0,
        timeExceedsProgress: bp.timeExceedsProgress || false,
        statut: bp.statut,
        categorie: bp.categorie,
        chargeAffaire: bp.chargeAffaire,
      };
    });

    // 3. Add affaires found ONLY in employees (unmonitored ghosts)
    employees.forEach(emp => {
      const code = emp.affaireNumero;
      if (!code) return; // Skip records with no affaire reference (orphans)

      const key = code;
      if (!affairesMap[key]) {
        affairesMap[key] = {
          affaireId: key,
          id: null,
          isMonitored: false,
          affaireNumero: code,
          codeAffaire: code,
          name: `Affaire ${code}`,
          nomAffaire: `Affaire ${code}`,
          username: emp.client || 'Client Inconnu',
          plannedHours: toNumber(emp.plannedHours),
          consumedHours: 0,
          progressPercent: emp.affaireProgress || 0,
        };
      }

      // Aggregate consumed hours if unmonitored
      if (!affairesMap[key].isMonitored) {
        affairesMap[key].consumedHours += (Number(emp.totHrsTravaillees) || 0);
        if (emp.affaireProgress > affairesMap[key].progressPercent) {
          affairesMap[key].progressPercent = emp.affaireProgress;
        }
      }
    });

    // 4. Final mapping and fallback calculations
    return Object.values(affairesMap).map(p => {
      if (p.isMonitored) return p;

      const ph = p.plannedHours || 0;
      const ch = p.consumedHours || 0;
      const tp = ph > 0 ? (ch / ph) * 100 : 0;
      
      return {
        ...p,
        remainingHours: Math.max(0, ph - ch),
        timePercent: tp,
        timeExceedsProgress: tp > (p.progressPercent || 0)
      };
    });
  },

  // GET affaire metrics by ID (using affaireNumero or real ID)
  getMetrics: async (affaireId) => {
    try {
      // Try to get enriched metrics from the backend directly first
      const response = await fetch(`${API_AFFAIRES}/${affaireId}/metrics`);
      if (response.ok) {
        const metrics = await response.json();
        let resolvedAffaireId = metrics.affaireId || metrics.id || null;

        if (!resolvedAffaireId) {
          try {
            const affairesResponse = await fetch(API_AFFAIRES);
            if (affairesResponse.ok) {
              const affaires = await affairesResponse.json();
              const matchedAffaire = findAffaireRecordByIdentifier(
                affaires,
                metrics.codeAffaire || metrics.affaireNumero || affaireId
              );
              resolvedAffaireId = matchedAffaire?.id || null;
            }
          } catch (lookupError) {
            console.warn('Unable to resolve affaire ID from list endpoint:', lookupError);
          }
        }

        // The backend returns progressPercent, we map it to progressPercent
        return {
          ...metrics,
          id: resolvedAffaireId,
          // Ensure field names match what the UI expects
          isMonitored: true,
          affaireNumero: metrics.codeAffaire || metrics.affaireNumero || affaireId,
          codeAffaire: metrics.codeAffaire || metrics.affaireNumero || affaireId,
          progressPercent: metrics.progressPercent || 0,
          timePercent: metrics.timePercent || 0,
        };
      }
    } catch (err) {
      console.warn('Backend metrics endpoint failed, falling back to manual aggregation:', err);
    }

    // Fallback: Manual aggregation (original logic)
    const [employeesResponse, affairesResponse] = await Promise.all([
      fetch(`${API_EMPLOYEE}/employees`),
      fetch(API_AFFAIRES),
    ]);
    if (!employeesResponse.ok) throw new Error('Failed to fetch affaire metrics (from employees)');
    const employees = await employeesResponse.json();
    const affaires = affairesResponse.ok ? await affairesResponse.json() : [];

    const normalizedAffaireId = String(affaireId);
    const affaireRecord = findAffaireRecordByIdentifier(affaires, normalizedAffaireId);

    const affaireEmployees = employees.filter(emp => (emp.affaireNumero || 'Sans Affaire') === normalizedAffaireId);
    
    if (affaireEmployees.length === 0 && !affaireRecord) {
      throw new Error('Affaire not found');
    }

    const firstEmp = affaireEmployees[0];

    const metrics = {
      affaireId: affaireId, // Affaire string or ID
      id: affaireRecord?.id || null, // Real database ID
      isMonitored: !!affaireRecord,
      affaireNumero: affaireRecord?.codeAffaire || affaireId,
      codeAffaire: affaireRecord?.codeAffaire || affaireId,
      name: affaireRecord?.nomAffaire || `Affaire ${affaireId}`,
      nomAffaire: affaireRecord?.nomAffaire || `Affaire ${affaireId}`,
      username: firstEmp?.client || affaireRecord?.username || 'Client Inconnu',
      plannedHours: extractCurrentPlanned(affaireRecord),
      consumedHours: 0,
      progressPercent: 0,
      supervisorName: [...new Set(affaireEmployees.map(emp => emp.chargeDAffaireId || emp.ingenieurId).filter(Boolean))],
    };

    affaireEmployees.forEach(emp => {
      const employeePlanned = toNumber(emp.plannedHours);
      if ((metrics.plannedHours || 0) <= 0 && employeePlanned > 0) {
        metrics.plannedHours = employeePlanned;
      }
      metrics.consumedHours += (Number(emp.totHrsTravaillees) || 0);
      if (emp.affaireProgress > metrics.progressPercent) {
        metrics.progressPercent = emp.affaireProgress;
      }
    });

    const ph = metrics.plannedHours || 0;
    const ch = metrics.consumedHours || 0;
    const tp = ph > 0 ? (ch / ph) * 100 : 0;

    return {
      ...metrics,
      remainingHours: Math.max(0, ph - ch),
      timePercent: tp,
      timeExceedsProgress: tp > (metrics.progressPercent || 0)
    };
  },

  // GET affaire details by ID
  getAffaire: async (affaireId) => {
    const response = await fetch(`${API_AFFAIRES}/${affaireId}`);
    if (!response.ok) throw new Error('Failed to fetch affaire details');
    return response.json();
  },

  // POST create new affaire
  createAffaire: async (affaire) => {
    const response = await fetch(`${API_BASE}/affaires`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(affaire),
    });
    
    if (!response.ok) {
      let errorMsg = 'Failed to create affaire';
      try {
        const errData = await response.json();
        errorMsg = errData.error || errData.message || errorMsg;
      } catch (e) {
        // Fallback if not JSON
      }
      throw new Error(errorMsg);
    }
    return response.json();
  },

  // PUT update affaire
  updateAffaire: async (affaireId, affaire) => {
    const response = await fetch(`${API_BASE}/affaires/${affaireId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(affaire),
    });

    if (!response.ok) {
      let errorMsg = 'Failed to update affaire';
      try {
        const errData = await response.json();
        errorMsg = errData.error || errData.message || errorMsg;
      } catch (e) {
        // Fallback if not JSON
      }
      throw new Error(errorMsg);
    }
    return response.json();
  },

  // DELETE affaire
  deleteAffaire: async (affaireId) => {
    const response = await fetch(`${API_BASE}/affaires/${affaireId}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete affaire');
  },
};

