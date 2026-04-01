import React, { useEffect, useState } from 'react';
import { FaArrowLeft, FaPlus, FaUserTie, FaProjectDiagram, FaCalendarAlt, FaClock, FaChartLine, FaClipboardList } from 'react-icons/fa';
import MetricsDisplay from '../components/MetricsDisplay';
import TaskList from '../components/TaskList';
import { AffairesApi } from '../../../services/affaires';
import { tasksApi } from '../../../services/tasks';
import Swal from 'sweetalert2';
import '../styles/AffaireDetail.css';

/**
 * Detailed Affaire view showing full metrics, tasks, and completion options
 */
const AffaireDetailPage = ({ AffaireId, onBack, user, onCreatePointage }) => {
  const [metrics, setMetrics] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      setLoading(true);
      setError(null);
      try {
        const metricsData = await AffairesApi.getMetrics(AffaireId);
        setMetrics(metricsData);

        const AffaireIdForTasks = metricsData.id || metricsData.affaireNumero;
        const tasksData = await tasksApi.getTasksForAffaire(AffaireIdForTasks);
        setTasks(Array.isArray(tasksData) ? tasksData : []);

      } catch (err) {
        console.error(err);
        setError(err.message || 'Failed to load Affaire');
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };

    if (AffaireId) fetchMetrics();
  }, [AffaireId]);

  const handleTaskComplete = async () => {
    try {
      const AffaireIdForTasks = metrics.id || metrics.affaireNumero;
      const [tasksData, metricsData] = await Promise.all([
        tasksApi.getTasksForAffaire(AffaireIdForTasks),
        AffairesApi.getMetrics(metrics.affaireNumero)
      ]);
      setTasks(Array.isArray(tasksData) ? tasksData : []);
      setMetrics(metricsData);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to refresh tasks');
    }
  };

  const handleNouveauPointage = async () => {
    const { value: formValues } = await Swal.fire({
      title: 'Nouveau pointage',
      html:
        '<div class="swal-form" style="text-align: left;">' +
        '<div class="form-group"><label style="display:block; margin-bottom:5px;">Nom affaire</label><input id="swal-nom" class="swal2-input" value="' + (metrics.name || '') + '" disabled style="background-color: #f3f4f6; cursor: not-allowed; width: 100%; box-sizing: border-box; margin: 0;"></div>' +
        '<div class="form-group" style="margin-top:15px;"><label style="display:block; margin-bottom:5px;">Heures pointées</label><input id="swal-hp" type="number" class="swal2-input" placeholder="Ex: 2.5" style="width: 100%; box-sizing: border-box; margin: 0;"></div>' +
        '<div class="form-group" style="margin-top:15px;"><label style="display:block; margin-bottom:5px;">Heures plannifier</label><input id="swal-hplan" type="number" class="swal2-input" placeholder="Ex: 5" style="width: 100%; box-sizing: border-box; margin: 0;"></div>' +
        '<div class="form-group" style="margin-top:15px;"><label style="display:block; margin-bottom:5px;">Description</label><textarea id="swal-desc" class="swal2-textarea" placeholder="Entrez la description ici..." style="width: 100%; box-sizing: border-box; margin: 0; min-height: 80px;"></textarea></div>' +
        '</div>',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Ajouter',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#3b82f6',
      preConfirm: () => {
        const hp = document.getElementById('swal-hp').value;
        const hplan = document.getElementById('swal-hplan').value;
        const desc = document.getElementById('swal-desc').value;
        if (!hp || !hplan || !desc) {
          Swal.showValidationMessage('Veuillez remplir les heures et la description');
          return false;
        }
        return { 
          hp: parseFloat(hp), 
          hplan: parseFloat(hplan), 
          desc 
        };
      }
    });

    if (!formValues) return;

    setLoading(true);
    try {
      // Ensure Affaire exists (create if necessary)
      let targetAffaireId = metrics.id;
      if (!metrics.isMonitored || !metrics.id) {
        const AffaireData = {
          codeAffaire: metrics.codeAffaire || metrics.affaireNumero,
          nomAffaire: metrics.name,
          heuresEstimees: metrics.heuresEstimees || metrics.plannedHours || 0,
        };
        const created = await AffairesApi.createAffaire(AffaireData);
        targetAffaireId = created.id;
        setMetrics(prev => ({ ...prev, id: targetAffaireId, isMonitored: true }));
      }

      // Send only the new task to backend, using name for description and including hours
      const newTaskPayload = {
        name: `[HP: ${formValues.hp}h / HPlan: ${formValues.hplan}h] ${formValues.desc}`,
        weightPercent: formValues.hplan,
        status: 'PENDING',
        completed: false
      };
      await tasksApi.createTask(targetAffaireId, newTaskPayload);

      // Refresh both tasks and metrics to update the UI
      const [updatedTasks, updatedMetrics] = await Promise.all([
        tasksApi.getTasksForAffaire(targetAffaireId),
        AffairesApi.getMetrics(targetAffaireId)
      ]);
      setTasks(Array.isArray(updatedTasks) ? updatedTasks : []);
      setMetrics(updatedMetrics);

      Swal.fire({
        icon: 'success',
        title: 'Pointage Ajouté',
        text: `Le pointage a été enregistré.`,
        timer: 2000,
        showConfirmButton: false
      });
    } catch (err) {
      Swal.fire('Erreur', err.message || "Échec de l'ajout", 'error');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !metrics) return <div className="loading">Loading Affaire details...</div>;
  if (error && !metrics) return <div className="error-message">{error}</div>;
  if (!metrics) return <div>Affaire not found</div>;

  return (
    <div className="Affaire-detail-premium">
      <div className="detail-header-premium">
        <button className="btn-back-link" onClick={onBack}>
          <FaArrowLeft />
          <span>Back to Affaires</span>
        </button>
        
        <div className="header-main-content">
          <div className="header-info-group">
            <div className="header-icon-box">
              <FaProjectDiagram />
            </div>
            <div className="title-section">
              <span className="breadcrumb-mini">Affaire / Details</span>
              <h1 className="Affaire-title-large">{metrics.name}</h1>
              <div className="id-badge-premium">
                <span className="label">AFFAIRE</span>
                <span className="value">#{metrics.codeAffaire || metrics.affaireNumero}</span>
              </div>
            </div>
          </div>
          
          
        </div>
      </div>

      {error && <div className="detail-error-banner">{error}</div>}

      <div className="affaire-details-grid">
        {/* Card 1: Identification */}
        <div className="info-card-premium">
          <h3><FaProjectDiagram /> Identification</h3>
          <div className="info-content-premium">
            <div className="info-row"><span className="label">code affaire:</span> <span className="value highlight">{metrics.codeAffaire || '—'}</span></div>
            <div className="info-row"><span className="label">Catégorie:</span> <span className="value">{metrics.categorie || '—'}</span></div>
            <div className="info-row"><span className="label">Client (Tiers X3):</span> <span className="value">{metrics.tiersX3 || '—'}</span></div>
            <div className="info-row"><span className="label">Description:</span> <span className="value">{metrics.description || '—'}</span></div>
          </div>
        </div>

        {/* Card 2: Dates & État */}
        <div className="info-card-premium">
          <h3><FaCalendarAlt /> Dates & État</h3>
          <div className="info-content-premium">
            <div className="info-row"><span className="label">Date d'affaire:</span> <span className="value">{metrics.dateAffaire || '—'}</span></div>
            <div className="info-row"><span className="label">Créé le:</span> <span className="value">{metrics.createdAt ? new Date(metrics.createdAt).toLocaleDateString() : '—'}</span></div>
            <div className="info-row"><span className="label">Mis à jour le:</span> <span className="value">{metrics.updatedAt ? new Date(metrics.updatedAt).toLocaleDateString() : '—'}</span></div>
            <div className="info-row"><span className="label">Statut:</span> <span className="value">{metrics.statut || '—'}</span></div>
          </div>
        </div>

        {/* Card 3: Divers & Staff */}
        <div className="info-card-premium">
          <h3><FaUserTie /> Divers & Staff</h3>
          <div className="info-content-premium">
            <div className="info-row"><span className="label">Chargé d'affaires:</span> <span className="value">{metrics.chargeAffaire || '—'}</span></div>
            <div className="info-row"><span className="label">Devise:</span> <span className="value">{metrics.devise || 'EUR'}</span></div>
            <div className="info-row"><span className="label">Monitoring:</span> <span className="value">{metrics.isMonitored ? 'Actif ✓' : 'Inactif'}</span></div>
          </div>
        </div>

        {/* Card 4: Heures */}
        <div className="info-card-premium">
          <h3><FaClock /> Suivi des Heures</h3>
          <div className="info-content-premium">
            <div className="info-row"><span className="label">Heures estimées:</span> <span className="value">{metrics.heuresEstimees ? `${Number(metrics.heuresEstimees)}h` : '0h'}</span></div>
            <div className="info-row"><span className="label">Heures consommées:</span> <span className="value">{metrics.consumedHours ? `${Number(metrics.consumedHours).toFixed(1)}h` : '0h'}</span></div>
          </div>
        </div>
      </div>

      <div className="detail-metrics-section">
        <MetricsDisplay metrics={metrics} />
      </div>

      <div className="tasks-container-premium">
        <div className="tasks-header-bar">
        
          <div className="section-title-group">
            <FaChartLine className="section-icon" />
            <h2>Affaire Tasks & Milestones</h2>
          </div>

          <div className="task-count-badge">
            {tasks.length} {tasks.length === 1 ? 'Task' : 'Tasks'}
          </div>
          <div className="header-meta-actions">
             <button 
               className="btn-add-task-premium" 
               onClick={handleNouveauPointage}
               disabled={loading}
             >
               <FaPlus />
               <span>{loading ? 'Traitement...' : 'Nouveau pointage'}</span>
             </button>
          </div>
        </div>

        {tasks.length > 0 ? (
          <div className="task-list-wrapper-premium">
            <TaskList
              tasks={tasks}
              onTaskComplete={handleTaskComplete}
              chargeDAffaireId={user?.id || localStorage.getItem('userId')}
            />
          </div>
        ) : (
          <div className="empty-tasks-state">
            <div className="empty-icon-box">
              <FaPlus />
            </div>
            <h3>Aucun pointage trouvé</h3>
            <p>Prêt à commencer ? Ajoutez le premier pointage pour assurer le suivi.</p>
            <button className="btn-create-first" onClick={handleNouveauPointage}>
              Nouveau pointage
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AffaireDetailPage;
