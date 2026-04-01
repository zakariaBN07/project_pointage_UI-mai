import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import './Gestionnaires.css';
import { 
  FaPlusCircle, 
  FaUserTie, 
  FaProjectDiagram, 
  FaKey, 
  FaSync, 
  FaInfoCircle, 
  FaCheck, 
  FaEdit, 
  FaTimes, 
  FaShieldAlt, 
  FaSave 
} from 'react-icons/fa';

const GestionnairesPage = () => {
  const API_ADMIN = import.meta.env.VITE_APP_API_ADMIN_URL;
  const API_SYNC = (import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api') + '/sync';
  
  const [gestionnaires, setGestionnaires] = useState([]);
  const [newGestionnaire, setNewGestionnaire] = useState({ 
    name: '', 
    email: '', 
    role: 'chargeDAffaire', 
    password: '', 
    siege: '' 
  });
  const [editingId, setEditingId] = useState(null);
  const [editGestionnaire, setEditGestionnaire] = useState({ 
    name: '', 
    role: 'chargeDAffaire', 
    password: '', 
    siege: '', 
    email: '' 
  });
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [syncLoading, setSyncLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState('Tous');

  const fetchGestionnaires = async () => {
    try {
      const response = await fetch(`${API_ADMIN}/gestionnaires`);
      if (response.ok) {
        const data = await response.json();
        const sanitizedData = data.map(({ password, ...rest }) => rest);
        setGestionnaires(sanitizedData);
        return sanitizedData;
      }
    } catch (error) {
      console.error("Error fetching gestionnaires:", error);
    }
    return [];
  };

  useEffect(() => {
    fetchGestionnaires();
  }, []);

  const handleSyncFromSQL = async () => {
    setSyncLoading(true);
    try {
      const res = await fetch(`${API_SYNC}/gestionnaires`, { method: 'POST' });
      const data = await res.json();
      if (data.success !== false) {
        fetchGestionnaires();
        setSuccessMessage(`Synchronisation réussie — ${data.created} ajouté(s), ${data.updated} mis à jour.`);
      }
    } catch (err) {
      console.error("Sync error:", err);
    } finally {
      setSyncLoading(false);
    }
  };

  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(''), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const filteredGestionnaires = gestionnaires.filter(g => {
    const roleLower = g.role.toLowerCase();
    const isBaseRole = roleLower.includes('charge') || roleLower.includes('ingenieur') || roleLower.includes('ingénieur');
    if (!isBaseRole) return false;
    if (roleFilter === 'Tous') return true;
    
    // Match "Chargé d'affaire" or "Ingénieur" 
    if (roleFilter === 'Ingénieur') {
      return roleLower.includes('ingenieur') || roleLower.includes('ingénieur');
    }
    return roleLower.includes(roleFilter.toLowerCase().split(' ')[0]);
  });

  const generatePassword = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    let password = "";
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewGestionnaire(prev => ({ ...prev, password }));
  };

  const handleAddGestionnaire = async (e) => {
    e.preventDefault();
    if (newGestionnaire.name.trim()) {
      const isDuplicate = gestionnaires.some(g =>
        g.email.toLowerCase().trim() === newGestionnaire.email.toLowerCase().trim() ||
        g.name.toLowerCase().trim() === newGestionnaire.name.toLowerCase().trim()
      );

      if (isDuplicate) {
        alert(`L'utilisateur "${newGestionnaire.name}" ou l'email "${newGestionnaire.email}" existe déjà.`);
        return;
      }

      try {
        const payload = {
          name: newGestionnaire.name.trim(),
          email: newGestionnaire.email.trim(),
          role: newGestionnaire.role,
          password: newGestionnaire.password,
          siege: newGestionnaire.role.includes('charge') ? newGestionnaire.siege : '',
        };
        const response = await fetch(`${API_ADMIN}/gestionnaires`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (response.ok) {
          let generatedPassword = null;
          try {
            const responseData = await response.json();
            generatedPassword = responseData?.generatedPassword || responseData?.password;
          } catch {
            generatedPassword = null;
          }
          const message = generatedPassword
            ? `Mot de passe généré : ${generatedPassword}`
            : 'Mot de passe généré et communiqué par e-mail.';
          setSuccessMessage(message);
          fetchGestionnaires();
          setNewGestionnaire({ name: '', email: '', role: 'chargeDAffaire', password: '', siege: '' });
          setIsAddModalOpen(false);
        }
      } catch (error) {
        console.error("Error adding gestionnaire:", error);
      }
    }
  };

  const handleDeleteGestionnaire = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cet utilisateur ?")) {
      try {
        const response = await fetch(`${API_ADMIN}/gestionnaires/${id}`, {
          method: 'DELETE',
        });
        if (response.ok) {
          fetchGestionnaires();
          setSuccessMessage("Utilisateur supprimé avec succès.");
        }
      } catch (error) {
        console.error("Error deleting gestionnaire:", error);
      }
    }
  };

  const handleResetPassword = async (id) => {
    if (window.confirm("Êtes-vous sûr de vouloir réinitialiser le mot de passe de cet utilisateur ? Un nouveau mot de passe lui sera envoyé par e-mail.")) {
      try {
        const response = await fetch(`${API_ADMIN}/gestionnaires/${id}/reset-password`, {
          method: 'POST',
        });
        if (response.ok) {
          setSuccessMessage('Un nouveau mot de passe a été généré et envoyé par e-mail.');
        }
      } catch (error) {
        console.error("Error resetting password:", error);
      }
    }
  };

  const startEditing = (g) => {
    setEditingId(g.id);
    setEditGestionnaire({ 
      name: g.name, 
      email: g.email, 
      role: g.role, 
      password: '', 
      siege: g.siege || '' 
    });
    setIsEditModalOpen(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditGestionnaire({ ...editGestionnaire, [name]: value });
  };

  const saveEdit = async (id) => {
    const g = gestionnaires.find(e => e.id === id);
    try {
      const payload = { ...g, ...editGestionnaire };
      if (!editGestionnaire.password) {
        delete payload.password;
      }
      const response = await fetch(`${API_ADMIN}/gestionnaires/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        fetchGestionnaires();
        setEditingId(null);
        setIsEditModalOpen(false);
        setSuccessMessage("Modifications enregistrées avec succès.");
      }
    } catch (error) {
      console.error("Error updating gestionnaire:", error);
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setIsEditModalOpen(false);
  };

  const handleExportToExcel = () => {
    const dataToExport = filteredGestionnaires.map(({ name, role }) => ({ 
      'Nom': name, 
      'Rôle': role 
    }));
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Chargés d'affaires et Ingénieurs");
    XLSX.writeFile(workbook, "List_Gestionnaires.xlsx");
  };

  const handleImportGestionnaires = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const bstr = event.target.result;
      const workbook = XLSX.read(bstr, { type: 'binary' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      for (const row of data) {
        const normalizedName = String(row['Nom'] || '').trim();
        const normalizedEmail = String(row['Email'] || '').trim();

        if (!normalizedName) continue;

        const alreadyExists = gestionnaires.some(g =>
          g.name.toLowerCase().trim() === normalizedName.toLowerCase() ||
          (normalizedEmail && g.email.toLowerCase().trim() === normalizedEmail.toLowerCase())
        );

        if (alreadyExists) {
          console.warn(`Skipping duplicate gestionnaire: ${normalizedName}`);
          continue;
        }

        try {
          await fetch(`${API_ADMIN}/gestionnaires`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: normalizedName,
              role: row['Rôle'] || 'chargeDAffaire',
              email: normalizedEmail,
              password: row['Mot de passe'] || Math.random().toString(36).slice(-8),
            }),
          });
        } catch (error) {
          console.error("Error importing gestionnaire:", error);
        }
      }
      fetchGestionnaires();
      setSuccessMessage("Import Excel terminé avec succès.");
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="liste-gestionnaires-container">
      <div className="admin-header">
        <h1>👥 Gestion des Utilisateurs</h1>
        <div className="header-actions">
          <button
            onClick={handleSyncFromSQL}
            className="btn btn-sync"
            disabled={syncLoading}
          >
            {syncLoading ? '⏳ Synchronisation...' : '🔄 Synchroniser SQL'}
          </button>
          <button onClick={() => setIsAddModalOpen(true)} className="btn btn-primary">
            <FaPlusCircle /> Ajouter
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="success-toast">
          <FaCheck /> {successMessage}
        </div>
      )}

      <div className="role-filter-tabs">
        {['Tous', 'Chargé d\'affaire', 'Ingénieur'].map((role) => (
          <button
            key={role}
            className={`filter-tab ${roleFilter === role ? 'active' : ''}`}
            onClick={() => setRoleFilter(role)}
          >
            {role === 'Tous' ? 'Tous' : role}
            <span className="count-badge">
              {role === 'Tous'
                ? gestionnaires.filter(g => {
                    const r = g.role.toLowerCase();
                    return r.includes('charge') || r.includes('ingenieur') || r.includes('ingénieur');
                  }).length
                : gestionnaires.filter(g => {
                    const r = g.role.toLowerCase();
                    if (role === 'Ingénieur') return r.includes('ingenieur') || r.includes('ingénieur');
                    return r.includes(role.toLowerCase().split(' ')[0]);
                  }).length}
            </span>
          </button>
        ))}
      </div>

      <div className="card">
        <div className="section-title">
          <h2>📋 Liste des gestionnaires</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <label htmlFor="import-gestionnaires" className="btn btn-outline" style={{ cursor: 'pointer' }}>
              📂 Importer Excel
            </label>
            <input
              type="file"
              accept=".xlsx, .xls"
              onChange={handleImportGestionnaires}
              id="import-gestionnaires"
              style={{ display: 'none' }}
            />
            {gestionnaires.length > 0 && (
              <button onClick={handleExportToExcel} className="btn btn-outline">
                📥 Exporter
              </button>
            )}
          </div>
        </div>

        {filteredGestionnaires.length === 0 ? (
          <div className="empty-state">
            <div>📭 Aucun utilisateur trouvé.</div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="gestionnaires-table">
              <thead>
                <tr>
                  <th>Nom complet</th>
                  <th>Rôle</th>
                  <th>Siège</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredGestionnaires.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <strong>{g.name}</strong>
                      <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>{g.email}</div>
                    </td>
                    <td>
                      <span className={`role-badge role-${g.role.toLowerCase()}`}>
                        {g.role}
                      </span>
                    </td>
                    <td>
                      {g.role.toLowerCase().includes('charge') && g.siege ? g.siege : '—'}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          onClick={() => handleResetPassword(g.id)} 
                          className="btn-icon reset" 
                          title="Réinitialiser le mot de passe"
                        >
                          🔄
                        </button>
                        <button 
                          onClick={() => startEditing(g)} 
                          className="btn-icon edit" 
                          title="Modifier"
                        >
                          ✏️
                        </button>
                        <button 
                          onClick={() => handleDeleteGestionnaire(g.id)} 
                          className="btn-icon delete" 
                          title="Supprimer"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {isAddModalOpen && (
        <div className="activity-modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="activity-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2><FaPlusCircle /> Nouvel utilisateur</h2>
                <p>Créer un chargé d'affaire ou ingénieur</p>
              </div>
              <button className="close-btn" onClick={() => setIsAddModalOpen(false)}>
                <FaTimes />
              </button>
            </div>

            <form onSubmit={handleAddGestionnaire}>
              <div className="modal-content-grid">
                <div className="activity-section">
                  <h4><FaUserTie /> Identité</h4>
                  <div className="activity-fields">
                    <div className="text-field">
                      <label>Nom complet</label>
                      <input
                        type="text"
                        value={newGestionnaire.name}
                        onChange={(e) => setNewGestionnaire({ ...newGestionnaire, name: e.target.value })}
                        placeholder="Ex: Ahmed Benjelloun"
                        required
                      />
                    </div>
                    <div className="text-field">
                      <label>Adresse e-mail</label>
                      <input
                        type="email"
                        value={newGestionnaire.email}
                        onChange={(e) => setNewGestionnaire({ ...newGestionnaire, email: e.target.value })}
                        placeholder="Ex: a.benjelloun@company.com"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="activity-section">
                  <h4><FaProjectDiagram /> Rôle & localisation</h4>
                  <div className="activity-fields">
                    <div className="text-field">
                      <label>Rôle</label>
                      <select
                        value={newGestionnaire.role}
                        onChange={(e) => setNewGestionnaire({ 
                          ...newGestionnaire, 
                          role: e.target.value, 
                          siege: e.target.value.includes('charge') ? newGestionnaire.siege : '' 
                        })}
                      >
                        <option value="chargeDAffaire">Chargé d'affaire</option>
                        <option value="ingenieur">Ingénieur</option>
                      </select>
                    </div>
                    {newGestionnaire.role === 'chargeDAffaire' && (
                      <div className="text-field">
                        <label>Siège / Ville</label>
                        <input
                          type="text"
                          value={newGestionnaire.siege}
                          onChange={(e) => setNewGestionnaire({ ...newGestionnaire, siege: e.target.value })}
                          placeholder="Ex: Casablanca, Rabat..."
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="activity-section">
                  <h4><FaKey /> Sécurité</h4>
                  <div className="activity-fields">
                    <div className="text-field">
                      <label>Mot de passe</label>
                      <div style={{ display: 'flex', gap: '0.75rem' }}>
                        <input
                          type="password"
                          style={{ flex: 1 }}
                          value={newGestionnaire.password}
                          onChange={(e) => setNewGestionnaire({ ...newGestionnaire, password: e.target.value })}
                          placeholder="Définissez un mot de passe ou générez-en un"
                          required
                        />
                        <button
                          type="button"
                          className="cancel-btn-alt"
                          onClick={generatePassword}
                        >
                          <FaSync /> Générer
                        </button>
                      </div>
                    </div>
                    <p className="form-note">
                      <FaInfoCircle /> Le mot de passe sera envoyé automatiquement par e-mail après la création du compte.
                    </p>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="cancel-btn-alt">
                  Annuler
                </button>
                <button type="submit" className="save-btn-alt">
                  <FaCheck /> Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="activity-modal-overlay" onClick={cancelEdit}>
          <div className="activity-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2><FaEdit /> Modifier l'utilisateur</h2>
                <p>Mise à jour des informations pour {editGestionnaire.name}</p>
              </div>
              <button className="close-btn" onClick={cancelEdit}>
                <FaTimes />
              </button>
            </div>

            <div className="modal-content-grid">
              <div className="activity-section">
                <h4><FaUserTie /> Informations générales</h4>
                <div className="activity-fields">
                  <div className="text-field">
                    <label>Nom complet</label>
                    <input
                      type="text"
                      name="name"
                      value={editGestionnaire.name}
                      onChange={handleEditChange}
                      required
                    />
                  </div>
                  <div className="text-field">
                    <label>Rôle</label>
                    <select
                      name="role"
                      value={editGestionnaire.role}
                      onChange={handleEditChange}
                    >
                      <option value="chargeDAffaire">Chargé d'affaire</option>
                      <option value="ingenieur">Ingénieur</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="activity-section">
                <h4><FaShieldAlt /> Sécurité & siège</h4>
                <div className="activity-fields">
                  {editGestionnaire.role.toLowerCase().includes('charge') && (
                    <div className="text-field">
                      <label>Siège</label>
                      <input
                        type="text"
                        name="siege"
                        value={editGestionnaire.siege}
                        onChange={handleEditChange}
                        placeholder="Ex: Casablanca, Rabat..."
                      />
                    </div>
                  )}
                  <div className="text-field">
                    <label>Nouveau mot de passe (optionnel)</label>
                    <input
                      type="password"
                      name="password"
                      value={editGestionnaire.password}
                      onChange={handleEditChange}
                      placeholder="Laisser vide pour ne pas changer"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" onClick={cancelEdit} className="cancel-btn-alt">
                Annuler
              </button>
              <button type="button" onClick={() => saveEdit(editingId)} className="save-btn-alt">
                <FaSave /> Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionnairesPage;