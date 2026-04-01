import React, { useState, useEffect, useContext, useMemo } from 'react';
import { NotificationContext } from '../../../notifications/NotificationContext';
import { FaPaperPlane, FaSync, FaUserTie, FaRegCommentDots } from 'react-icons/fa';

const RemarquesPage = ({ user }) => {
  const { addNotification } = useContext(NotificationContext);
  const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';
  const API_EMPLOYEE = `${API_BASE}/charge-daffaire`;
  const API_ADMIN = `${API_BASE}/admin`;

  const [reports, setReports] = useState([]);
  const [ingenieurs, setIngenieurs] = useState([]);
  const [selectedIngenieurId, setSelectedIngenieurId] = useState('');
  const [remarkText, setRemarkText] = useState('');
  const [isSendingRemark, setIsSendingRemark] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const url = user?.id
        ? `${API_EMPLOYEE}/employees?chargeDAffaireId=${user.id}`
        : `${API_EMPLOYEE}/employees`;
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setReports(data);
      }
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchIngenieurs = async () => {
    try {
      const response = await fetch(`${API_ADMIN}/gestionnaires`);
      if (response.ok) {
        const data = await response.json();
        setIngenieurs(data.filter(g => String(g.role || '').toLowerCase().includes('ingenieur') || String(g.role || '').toLowerCase().includes('ingénieur')));
      }
    } catch (error) {
      console.error("Error fetching ingenieurs:", error);
    }
  };

  useEffect(() => {
    fetchReports();
    fetchIngenieurs();
  }, [user?.id]);

  const ingenieurOptions = useMemo(() => {
    const uniqueIngenieurIds = [...new Set(
      reports
        .map(emp => emp.ingenieurId)
        .filter(id => id != null && String(id).trim() !== '')
        .map(id => String(id))
    )];

    const idsToUse = uniqueIngenieurIds.length > 0
      ? uniqueIngenieurIds
      : ingenieurs.map(ingenieur => String(ingenieur.id));

    return idsToUse.map((id) => {
      const ingenieur = ingenieurs.find(manager => String(manager.id) === String(id));
      return {
        id,
        name: ingenieur?.name || `Ingénieur #${id}`
      };
    });
  }, [reports, ingenieurs]);

  useEffect(() => {
    if (!ingenieurOptions?.length) return;
    const stillValid = ingenieurOptions.some(option => option?.id === String(selectedIngenieurId));
    if (!stillValid && ingenieurOptions[0]?.id) {
      setSelectedIngenieurId(ingenieurOptions[0].id);
    }
  }, [ingenieurOptions, selectedIngenieurId]);

  const handleSendRemark = () => {
    const trimmedRemark = remarkText.trim();
    if (!selectedIngenieurId) {
      alert("Aucun ingénieur disponible pour recevoir la remarque.");
      return;
    }
    if (!trimmedRemark) {
      alert("Saisissez une remarque avant l'envoi.");
      return;
    }

    setIsSendingRemark(true);
    try {
      addNotification(
        `Remarque du chargé d'affaire ${user?.name || 'Chargé d\'affaire'} : ${trimmedRemark}`,
        'info',
        null,
        'ingenieur',
        selectedIngenieurId,
        {
          senderId: user?.id,
          senderRole: user?.role,
          type: 'remark'
        }
      );
      setRemarkText('');
      alert("Remarque envoyée avec succès !");
    } catch (error) {
      console.error("Error sending remark:", error);
      alert("Erreur lors de l'envoi de la remarque.");
    } finally {
      setIsSendingRemark(false);
    }
  };

  return (
    <div className="remarques-page-container" style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <div className="view-header" style={{ marginBottom: '2rem' }}>
        <div className="header-info">
          <h1><FaRegCommentDots /> Remarques aux Ingénieurs</h1>
          <p className="subtitle">Envoyez des instructions ou des corrections aux ingénieurs en charge du pointage.</p>
        </div>
      </div>

      <div className="card" style={{ padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
        <div className="remark-form-grid" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="remark-field" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="remark-ingenieur" style={{ fontWeight: 600, color: '#374151' }}>Ingénieur Destinataire</label>
            <select
              id="remark-ingenieur"
              value={selectedIngenieurId}
              onChange={(e) => setSelectedIngenieurId(e.target.value)}
              disabled={ingenieurOptions.length === 0 || isSendingRemark}
              style={{
                padding: '0.75rem',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                backgroundColor: '#fff',
                fontSize: '1rem'
              }}
            >
              {ingenieurOptions.length === 0 ? (
                <option value="">Aucun ingénieur trouvé</option>
              ) : (
                ingenieurOptions.map((ingenieur) => (
                  <option key={ingenieur.id} value={ingenieur.id}>
                    {ingenieur.name}
                  </option>
                ))
              )}
            </select>
          </div>
          
          <div className="remark-field" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label htmlFor="remark-message" style={{ fontWeight: 600, color: '#374151' }}>Votre message</label>
            <textarea
              id="remark-message"
              value={remarkText}
              onChange={(e) => setRemarkText(e.target.value)}
              placeholder="Expliquez le problème ou l'aide attendue..."
              rows={6}
              maxLength={500}
              disabled={ingenieurOptions.length === 0 || isSendingRemark}
              style={{
                padding: '1rem',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                backgroundColor: '#fff',
                fontSize: '1rem',
                resize: 'vertical'
              }}
            />
            <div style={{ textAlign: 'right', fontSize: '0.875rem', color: '#6b7280' }}>
              {remarkText.trim().length}/500 caractères
            </div>
          </div>

          <div className="remark-card-footer" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button
              type="button"
              className="refresh-btn remark-send-btn"
              onClick={handleSendRemark}
              disabled={ingenieurOptions.length === 0 || isSendingRemark || !remarkText.trim()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                backgroundColor: '#4f46e5',
                color: 'white',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: 600,
                transition: 'background-color 0.2s',
                opacity: (ingenieurOptions.length === 0 || isSendingRemark || !remarkText.trim()) ? 0.5 : 1
              }}
            >
              <FaPaperPlane />
              <span>{isSendingRemark ? 'Envoi...' : 'Envoyer la remarque'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="info-box" style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#eff6ff', borderRadius: '8px', borderLeft: '4px solid #3b82f6' }}>
        <p style={{ margin: 0, fontSize: '0.875rem', color: '#1e40af' }}>
          <strong>Note :</strong> La notification sera envoyée instantanément à l'ingénieur sélectionné. Il verra votre message dans son centre de notifications.
        </p>
      </div>
    </div>
  );
};

export default RemarquesPage;
