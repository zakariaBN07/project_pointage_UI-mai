import React, { useState, useEffect } from 'react';
import { AffairesApi } from '../../../services/affaires';
import { tasksApi } from '../../../services/tasks';
import '../styles/CreateAffaire.css';

/**
 * Form page for Ingénieurs to create or edit Affaires (affaires) with tasks.
 * Validates that task weights sum to exactly 100%.
 */
const CreateAffairePage = ({ setCurrentPage, AffaireId, mode = 'create' }) => {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(mode === 'edit');
  const [error, setError] = useState(null);

  // Auto-generate a chrono prefix (backend will persist this)
  const generateChrono = () => `AFF${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 1000)}`;

  const [Affaire, setAffaire] = useState({
    // ── existing fields ─────────────────────────────────────────────
    affaireNumero: '',
    name: '',
    plannedHours: '',
    deadline: '',

    // ── identification ───────────────────────────────────────────────
    chrono: generateChrono(),
    siteDvente: '',
    denomination: '',
    client: '',
    designationClient: '',
    referenceClient: '',
    interlocuteur: '',
    nExonerationTVA: '',

    // ── autres ───────────────────────────────────────────────────────
    version: 0,
    avenant: 0,
    devise: 'EUR',

    // ── ingénieur & dates ──────────────────────────────────────────
    chargeAffaires: '',
    dateOuverture: '',
    dateConclusion: '',
    derniereEtapeRevolue: '',
    depuisLe: '',
    reconducteAffaire: false,
    nombreDevis: 0,

    // ── éléments financiers ──────────────────────────────────────────
    montantEstime: '',
    coutFournitures: '',
    margePrevisionelle: 0,
    probabiliteLancementProjet: 0,
  });

  const [tasks, setTasks] = useState([
    { name: '', weightPercent: '' },
  ]);

  useEffect(() => {
    // Safety check: Don't attempt to load if AffaireId is not a valid numeric ID (or is the string "null")
    const isValidId = AffaireId && !isNaN(Number(AffaireId)) && String(AffaireId) !== 'null';

    if (mode === 'edit' && isValidId) {
      const loadAffaireData = async () => {
        setFetching(true);
        try {
          const [AffaireData, tasksData] = await Promise.all([
            AffairesApi.getAffaire(AffaireId),
            tasksApi.getTasksForAffaire(AffaireId)
          ]);

          setAffaire({
            ...AffaireData,
            // ── Identification mapping ───────────────────────────────────
            chrono: AffaireData.affairesCodeAffaireUnique || '',
            affaireNumero: AffaireData.codeAffaire || '',
            name: AffaireData.nomAffaire || '',

            // ── Affaire Details mapping ──────────────────────────────────
            plannedHours: AffaireData.heuresEstimees ? String(AffaireData.heuresEstimees) : '',
            
            // Dates handling (backend returns LocalDate as "YYYY-MM-DD")
            deadline: AffaireData.dateAffaire || '',
            dateOuverture: AffaireData.dateAffaire || '',
            dateConclusion: AffaireData.dateConclusion ? AffaireData.dateConclusion.split('T')[0] : '',
            depuisLe: AffaireData.depuisLe ? AffaireData.depuisLe.split('T')[0] : '',
            
            // Other fields
            client: AffaireData.tiersX3 || '',
            denomination: AffaireData.categorie || '',
            designationClient: AffaireData.description || '',
            devise: AffaireData.devise || 'EUR',
            chargeAffaires: AffaireData.chargeAffaire || '',
            
            // Boolean mapping
            reconducteAffaire: AffaireData.statut === 'reconduite',
          });

          if (tasksData && tasksData.length > 0) {
            setTasks(tasksData.map(t => ({
              id: t.id,
              name: t.name,
              weightPercent: t.weightPercent
            })));
          }
        } catch (err) {
          setError(`Failed to load Affaire: ${err.message}`);
        } finally {
          setFetching(false);
        }
      };

      loadAffaireData();
    }
  }, [mode, AffaireId]);

  const handleAffaireChange = (e) => {
    const { name, value, type, checked } = e.target;
    setAffaire(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setError(null);
  };

  const handleTaskChange = (index, field, value) => {
    const newTasks = [...tasks];
    newTasks[index][field] = value;
    setTasks(newTasks);
    setError(null);
  };

  const addTask = () => {
    setTasks([...tasks, { name: '', weightPercent: '' }]);
  };

  const removeTask = (index) => {
    setTasks(tasks.filter((_, i) => i !== index));
  };

  const calculateWeightSum = () => {
    return tasks.reduce((sum, task) => {
      const weight = parseFloat(task.weightPercent) || 0;
      return sum + weight;
    }, 0);
  };

  const weightSum = calculateWeightSum();
  const isWeightValid = Math.abs(weightSum - 100) < 0.01;
  const canSubmit = isWeightValid && Affaire.name && Affaire.affaireNumero;

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Safety check for edit mode
    if (mode === 'edit' && (isNaN(Number(AffaireId)) || String(AffaireId) === 'null')) {
      setError("Erreur : ID de projet invalide. Impossible de modifier ce projet.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const AffaireData = {
        codeAffaire: Affaire.affaireNumero,
        nomAffaire: Affaire.name,
        affairesCodeAffaireUnique: Affaire.chrono,
        tiersX3: Affaire.client || null,
        devise: Affaire.devise || 'EUR',
        chargeAffaire: Affaire.chargeAffaires || null,
        categorie: Affaire.denomination || null, // using denomination as categorie
        dateAffaire: Affaire.dateOuverture || Affaire.deadline || null,
        statut: Affaire.reconducteAffaire ? 'reconduite' : 'en_cours',
        description: Affaire.designationClient || null,
        heuresEstimees: (Affaire.plannedHours && !isNaN(parseFloat(Affaire.plannedHours))) ? parseFloat(Affaire.plannedHours) : 0,
      };

      let savedAffaire;
      if (mode === 'edit') {
        savedAffaire = await AffairesApi.updateAffaire(AffaireId, AffaireData);
      } else {
        savedAffaire = await AffairesApi.createAffaire(AffaireData);
      }

      const tasksData = tasks.map(t => ({
        id: t.id, // Keep ID if editing
        name: t.name,
        weightPercent: parseFloat(t.weightPercent),
      }));

      // For tasks, we use the same createTasks which replaces/updates depending on backend implementation
      // usually a batch update is preferred if available
      await tasksApi.createTasks(savedAffaire.id || AffaireId, tasksData);
      setCurrentPage('affaires');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <div className="loading-state">Chargement des données du projet...</div>;
  }

  return (
    <div className="create-Affaire-page">
      <div className="form-header">
        <h1>{mode === 'edit' ? 'Modifier l\'Affaire' : 'Nouvelle Affaire'}</h1>
        <p>{mode === 'edit' ? 'Mettez à jour les informations de l\'affaire' : 'Renseignez les informations de l\'affaire et ses tâches'}</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit} className="Affaire-form">

        {/* ── Section 1 : Identification ─────────────────────────── */}
        <div className="form-section">
          <h2>Identification</h2>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="siteDvente">Site de vente</label>
              <input
                id="siteDvente"
                type="text"
                name="siteDvente"
                value={Affaire.siteDvente}
                onChange={handleAffaireChange}
                placeholder="ex. CACM1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="chrono">Chrono</label>
              <input
                id="chrono"
                type="text"
                name="chrono"
                value={Affaire.chrono}
                readOnly
                className="readonly-field"
                title="Identifiant unique généré automatiquement"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="denomination">Dénomination</label>
            <input
              id="denomination"
              type="text"
              name="denomination"
              value={Affaire.denomination}
              onChange={handleAffaireChange}
              placeholder="Slogan / intitulé de l'affaire"
              className="wide-input"
            />
          </div>

          <div className="form-row-3">
            <div className="form-group">
              <label htmlFor="client">Client</label>
              <input
                id="client"
                type="text"
                name="client"
                value={Affaire.client}
                onChange={handleAffaireChange}
                placeholder="ex. CL00352"
              />
            </div>

            <div className="form-group">
              <label htmlFor="designationClient">Désignation Client</label>
              <input
                id="designationClient"
                type="text"
                name="designationClient"
                value={Affaire.designationClient}
                onChange={handleAffaireChange}
                placeholder="Nom complet du client"
              />
            </div>

            <div className="form-group">
              <label htmlFor="referenceClient">Référence client</label>
              <input
                id="referenceClient"
                type="text"
                name="referenceClient"
                value={Affaire.referenceClient}
                onChange={handleAffaireChange}
                placeholder=""
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="interlocuteur">Interlocuteur</label>
              <input
                id="interlocuteur"
                type="text"
                name="interlocuteur"
                value={Affaire.interlocuteur}
                onChange={handleAffaireChange}
                placeholder="ex. LOGISTICS"
              />
            </div>

            <div className="form-group">
              <label htmlFor="nExonerationTVA">N° Exonération TVA</label>
              <input
                id="nExonerationTVA"
                type="text"
                name="nExonerationTVA"
                value={Affaire.nExonerationTVA}
                onChange={handleAffaireChange}
                placeholder=""
              />
            </div>
          </div>
        </div>

        {/* ── Section 2 : Autres ─────────────────────────────────── */}
        <div className="form-section">
          <h2>Autres</h2>

          <div className="form-row-3">
            <div className="form-group">
              <label htmlFor="version">Version</label>
              <input
                id="version"
                type="number"
                name="version"
                value={Affaire.version}
                onChange={handleAffaireChange}
                min="0"
                step="1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="avenant">Avenant</label>
              <input
                id="avenant"
                type="number"
                name="avenant"
                value={Affaire.avenant}
                onChange={handleAffaireChange}
                min="0"
                step="1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="devise">Devise <span className="required">*</span></label>
              <select
                id="devise"
                name="devise"
                value={Affaire.devise}
                onChange={handleAffaireChange}
                className="select-field"
              >
                <option value="EUR">EUR — Euro</option>
                <option value="USD">USD — Dollar US</option>
                <option value="GBP">GBP — Livre sterling</option>
                <option value="DZD">DZD — Dinar algérien</option>
                <option value="MAD">MAD — Dirham marocain</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── Section 3 : Affaire info existante ─────────────────── */}
        <div className="form-section">
          <h2>Informations Projet</h2>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="affaireNumero">N° Affaire <span className="required">*</span></label>
              <input
                id="affaireNumero"
                type="text"
                name="affaireNumero"
                value={Affaire.affaireNumero}
                onChange={handleAffaireChange}
                required
                placeholder="ex. AFF-2024-001"
              />
            </div>

            <div className="form-group">
              <label htmlFor="name">Nom du projet <span className="required">*</span></label>
              <input
                id="name"
                type="text"
                name="name"
                value={Affaire.name}
                onChange={handleAffaireChange}
                required
                placeholder="ex. Refonte site web"
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="plannedHours">Heures planifiées</label>
              <input
                id="plannedHours"
                type="number"
                name="plannedHours"
                value={Affaire.plannedHours}
                onChange={handleAffaireChange}
                min="0"
                step="0.5"
                placeholder="ex. 2000"
              />
            </div>

            <div className="form-group">
              <label htmlFor="deadline">Deadline</label>
              <input
                id="deadline"
                type="date"
                name="deadline"
                value={Affaire.deadline}
                onChange={handleAffaireChange}
              />
            </div>
          </div>
        </div>

        {/* ── Section 4 : Ingénieur & Dates ────────────────────── */}
        <div className="form-section">
          <h2>Ingénieur &amp; Dates</h2>

          <div className="form-row-3">
            <div className="form-group">
              <label htmlFor="chargeAffaires">Chargé d'affaires</label>
              <input
                id="chargeAffaires"
                type="text"
                name="chargeAffaires"
                value={Affaire.chargeAffaires}
                onChange={handleAffaireChange}
                placeholder="ex. MDZ"
              />
            </div>

            <div className="form-group">
              <label htmlFor="dateOuverture">Date d'ouverture</label>
              <input
                id="dateOuverture"
                type="date"
                name="dateOuverture"
                value={Affaire.dateOuverture}
                onChange={handleAffaireChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="dateConclusion">Date de conclusion</label>
              <input
                id="dateConclusion"
                type="date"
                name="dateConclusion"
                value={Affaire.dateConclusion}
                onChange={handleAffaireChange}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="derniereEtapeRevolue">Dernière étape révolue</label>
              <input
                id="derniereEtapeRevolue"
                type="text"
                name="derniereEtapeRevolue"
                value={Affaire.derniereEtapeRevolue}
                onChange={handleAffaireChange}
                placeholder=""
              />
            </div>

            <div className="form-group">
              <label htmlFor="depuisLe">Depuis le</label>
              <input
                id="depuisLe"
                type="date"
                name="depuisLe"
                value={Affaire.depuisLe}
                onChange={handleAffaireChange}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input
                  id="reconducteAffaire"
                  type="checkbox"
                  name="reconducteAffaire"
                  checked={Affaire.reconducteAffaire}
                  onChange={handleAffaireChange}
                />
                <span>Reconduire affaire</span>
              </label>
            </div>

            <div className="form-group">
              <label htmlFor="nombreDevis">Nombre de devis</label>
              <input
                id="nombreDevis"
                type="number"
                name="nombreDevis"
                value={Affaire.nombreDevis}
                onChange={handleAffaireChange}
                min="0"
                step="1"
              />
            </div>
          </div>
        </div>

        {/* ── Section 5 : Éléments financiers ────────────────────── */}
        <div className="form-section">
          <h2>Éléments financiers</h2>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="montantEstime">Montant estimé</label>
              <input
                id="montantEstime"
                type="number"
                name="montantEstime"
                value={Affaire.montantEstime}
                onChange={handleAffaireChange}
                min="0"
                step="0.01"
                placeholder="0.00"
              />
            </div>

            <div className="form-group">
              <label htmlFor="coutFournitures">Coût fournitures</label>
              <div className="currency-group">
                <input
                  id="coutFournitures"
                  type="number"
                  name="coutFournitures"
                  value={Affaire.coutFournitures}
                  onChange={handleAffaireChange}
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                />
                <span className="currency-badge">{Affaire.devise}</span>
              </div>
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="margePrevisionelle">Marge prévisionnelle</label>
              <input
                id="margePrevisionelle"
                type="number"
                name="margePrevisionelle"
                value={Affaire.margePrevisionelle}
                onChange={handleAffaireChange}
                step="0.01"
                placeholder="0"
              />
            </div>

            <div className="form-group">
              <label htmlFor="probabiliteLancementProjet">Probabilité lancement du projet client (%)</label>
              <input
                id="probabiliteLancementProjet"
                type="number"
                name="probabiliteLancementProjet"
                value={Affaire.probabiliteLancementProjet}
                onChange={handleAffaireChange}
                min="0"
                max="100"
                step="1"
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* ── Section 6 : Tâches ─────────────────────────────────── */}
        <div className="form-section">
          <div className="tasks-header">
            <h2>Tâches du projet</h2>
            <p className="weight-sum">
              Total poids : <span className={isWeightValid ? 'valid' : 'invalid'}>
                {weightSum.toFixed(1)}%
              </span>
              {isWeightValid ? ' ✓' : ' (doit être 100%)'}
            </p>
          </div>

          <div className="tasks-list">
            {tasks.map((task, index) => (
              <div key={index} className="task-input-row">
                <input
                  type="text"
                  placeholder="Nom de la tâche"
                  value={task.name}
                  onChange={(e) => handleTaskChange(index, 'name', e.target.value)}
                  className="task-name-input"
                />
                <input
                  type="number"
                  placeholder="Poids %"
                  value={task.weightPercent}
                  onChange={(e) => handleTaskChange(index, 'weightPercent', e.target.value)}
                  min="0"
                  max="100"
                  step="0.1"
                  className="task-weight-input"
                />
                {tasks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTask(index)}
                    className="btn-remove"
                    aria-label="Supprimer la tâche"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addTask}
            className="btn btn-secondary add-task-btn"
          >
            + Ajouter une tâche
          </button>
        </div>

        <div className="form-actions">
          <button
            type="button"
            onClick={() => setCurrentPage('affaires')}
            className="btn btn-secondary"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!canSubmit || loading}
          >
            {loading ? (mode === 'edit' ? 'Modification...' : 'Création...') : (mode === 'edit' ? 'Enregistrer les modifications' : 'Créer l\'affaire')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateAffairePage;
