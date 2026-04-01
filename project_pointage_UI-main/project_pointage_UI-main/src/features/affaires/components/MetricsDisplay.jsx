import { FaCalendarAlt, FaClock, FaHourglassHalf, FaChartLine, FaExclamationTriangle } from 'react-icons/fa';
import '../styles/MetricsDisplay.css';

const MetricsDisplay = ({ metrics }) => {
  if (!metrics) return (
    <div className="metrics-loading-premium">
      <div className="loader-spinner"></div>
      <span>Calculating Metrics...</span>
    </div>
  );

  const {
    plannedHours,
    consumedHours,
    remainingHours,
    progressPercent,
    timePercent,
    timeExceedsProgress,
  } = metrics;

  return (
    <div className="metrics-grid-premium">
      <div className="metrics-main-cards">
        <div className="metric-card-premium planned">
          <div className="card-icon-box">
            <FaCalendarAlt />
          </div>
          <div className="card-info">
            <span className="label">Planned</span>
            <h3 className="value">{plannedHours ? Number(plannedHours).toFixed(1) : '0.0'}<span>h</span></h3>
          </div>
        </div>

        <div className="metric-card-premium consumed">
          <div className="card-icon-box">
            <FaClock />
          </div>
          <div className="card-info">
            <span className="label">Consumed</span>
            <h3 className="value">{consumedHours ? Number(consumedHours).toFixed(1) : '0.0'}<span>h</span></h3>
          </div>
        </div>

        <div className="metric-card-premium remaining">
          <div className="card-icon-box">
            <FaHourglassHalf />
          </div>
          <div className="card-info">
            <span className="label">Remaining</span>
            <h3 className="value">{remainingHours ? Number(remainingHours).toFixed(1) : '0.0'}<span>h</span></h3>
          </div>
        </div>
      </div>

      <div className="metrics-progress-section">
        <div className="progress-card-premium">
          <div className="progress-header">
            <div className="progress-title">
              <FaChartLine />
              <span>Affaire Advancement</span>
            </div>
            <span className="progress-value-text">{Number(progressPercent).toFixed(1)}%</span>
          </div>
          <div className="progress-track-premium">
            <div 
              className="progress-fill-premium actual"
              style={{ width: `${Math.min(Number(progressPercent), 100)}%` }}
            />
          </div>
          <div className="progress-footer">
            <span>Overall completion based on tasks weight</span>
          </div>
        </div>

        <div className={`progress-card-premium ${timeExceedsProgress ? 'alert' : ''}`}>
          <div className="progress-header">
            <div className="progress-title">
              <FaClock />
              <span>Time Consumption</span>
            </div>
            <span className={`progress-value-text ${timeExceedsProgress ? 'warning' : ''}`}>
              {Number(timePercent).toFixed(1)}%
            </span>
          </div>
          <div className="progress-track-premium">
            <div 
              className={`progress-fill-premium time ${timeExceedsProgress ? 'alert' : ''}`}
              style={{ width: `${Math.min(Number(timePercent), 100)}%` }}
            />
          </div>
          <div className="progress-footer">
             {timeExceedsProgress ? (
               <div className="alert-text-mini">
                 <FaExclamationTriangle />
                 <span>Time spent exceeds progress!</span>
               </div>
             ) : (
               <span>Resources usage vs plan</span>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MetricsDisplay;
