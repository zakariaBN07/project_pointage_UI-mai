import { FaProjectDiagram, FaUserTie, FaClock, FaChartLine, FaHourglassHalf, FaExclamationTriangle, FaEdit } from 'react-icons/fa';
import '../styles/AffaireCard.css';

const AffaireCard = ({ Affaire, onSelect, onEdit }) => {
  if (!Affaire) return null;

  const {
    id,
    AffaireId,
    affaireNumero,
    name,
    username,
    plannedHours,
    consumedHours,
    remainingHours,
    progressPercent,
    timePercent,
    timeExceedsProgress,
    chrono,
    denomination,
  } = Affaire;

  const handleClick = (e) => {
    e.preventDefault();
    if (onSelect) {
      onSelect(id || AffaireId);
    }
  };

  return (
    <div 
      className={`Affaire-card-premium ${timeExceedsProgress ? 'alert' : ''}`}
      onClick={handleClick}
    >
      <div className="card-header-premium">
        <div className="Affaire-identity">
          <div className="Affaire-icon-box">
            <FaProjectDiagram />
          </div>
          <div className="Affaire-titles">
            <h3 className="Affaire-name-premium">{name}</h3>
            {denomination && <p className="Affaire-slogan">{denomination}</p>}
            <div className="id-badges">
              <span className="Affaire-id-badge">#{affaireNumero}</span>
              {chrono && <span className="Affaire-chrono-badge">{chrono}</span>}
            </div>
          </div>
        </div>
        {timeExceedsProgress && (
          <div className="status-badge-premium alert">
            <FaExclamationTriangle />
            <span>Behind</span>
          </div>
        )}
        <button 
          className="card-edit-btn" 
          onClick={(e) => {
            e.stopPropagation();
            if (onEdit) onEdit(id || AffaireId);
          }}
          title="Modifier le projet"
        >
          <FaEdit />
        </button>
      </div>

      <div className="client-info-premium">
        <FaUserTie className="client-icon" />
        <span className="client-name">{username || 'N/A'}</span>
      </div>

      <div className="metrics-grid-premium">
        <div className="metric-box-premium">
          <div className="metric-header">
            <FaClock className="metric-icon hours" />
            <span className="metric-label">Hours</span>
          </div>
          <div className="metric-data">
            <span className="current">{Number(consumedHours).toFixed(1)}</span>
            <span className="separator">/</span>
            <span className="total">{Number(plannedHours).toFixed(1)}h</span>
          </div>
        </div>

        <div className="metric-box-premium">
          <div className="metric-header">
            <FaChartLine className="metric-icon progress" />
            <span className="metric-label">Progress</span>
          </div>
          <div className="metric-data">
            <span className="percentage">{Number(progressPercent).toFixed(0)}%</span>
          </div>
        </div>

        <div className="metric-box-premium">
          <div className="metric-header">
            <FaHourglassHalf className={`metric-icon time ${timePercent > progressPercent ? 'warning' : ''}`} />
            <span className="metric-label">Time %</span>
          </div>
          <div className="metric-data">
            <span className={`percentage ${timePercent > progressPercent ? 'warning' : ''}`}>
              {Number(timePercent).toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      <div className="card-footer-premium">
        <div className="progress-container-premium">
          <div className="progress-bar-premium">
            <div 
              className="progress-fill-premium" 
              style={{ width: `${Math.min(Number(progressPercent), 100)}%` }}
            />
          </div>
          <div className="footer-details">
             <span className="remaining-text">
               <strong>{Number(remainingHours).toFixed(1)}h</strong> remaining
             </span>
             <button className="view-link-premium">View Details →</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AffaireCard;
