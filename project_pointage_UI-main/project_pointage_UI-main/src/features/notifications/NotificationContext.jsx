import React, { createContext, useState, useCallback, useEffect } from 'react';

export const NotificationContext = createContext();

const STORAGE_KEY = 'notifications';
const HISTORY_KEY = 'notifications_history';

export const normalizeNotificationRole = (roleValue) => {
  const role = String(roleValue ?? '').trim().toLowerCase();
  if (!role) return '';
  if (role.includes('admin')) return 'admin';
  if (role.includes('charge')) return 'chargeDAffaire';
  // Handle both "ingenieur" and "ingénieur"
  if (role.includes('ingenieur') || role.includes('ingénieur')) return 'ingenieur';
  if (role.includes('employ')) return 'employe';
  return role;
};

export const normalizeNotificationId = (idValue) => (
  idValue == null || idValue === '' ? null : String(idValue)
);



// Save notifications to history with deduplication
const saveToHistorique = (notifications) => {
  try {
    const storedHistory = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    const newHistory = [
      ...notifications.map(n => ({
        ...n,
        timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
      })),
      ...storedHistory,
    ].filter((v, i, a) => a.findIndex(n => n.id === v.id) === i); // Remove duplicates by id

    localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
    return newHistory;
  } catch (err) {
    console.error('Error saving to notification history:', err);
    return [];
  }
};

export const NotificationProvider = ({ children }) => {
  
  const [notifications, setNotifications] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Sanitize existing notifications to ensure message is a string
        return parsed.map(n => ({
          ...n,
          message: (typeof n.message === 'object' && n.message !== null)
            ? (n.message.message || 'Notification')
            : (n.message || 'Notification'),
          timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
        }));
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
    }
    return [];
  });
  const [history, setHistory] = useState([]);

  // Load history from localStorage on mount
  useEffect(() => {
    const storedHistory = localStorage.getItem(HISTORY_KEY);
    if (storedHistory) {
      try {
        const parsed = JSON.parse(storedHistory);
        const historyWithDates = parsed.map(n => ({
          ...n,
          message: (typeof n.message === 'object' && n.message !== null)
            ? (n.message.message || 'Notification')
            : (n.message || 'Notification'),
          timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
        }));
        setHistory(historyWithDates);
      } catch (err) {
        console.error('Error loading history from localStorage:', err);
      }
    }

    // Move active notifications to history before page unload/refresh
    const handleBeforeUnload = () => {
      const currentNotifications = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (currentNotifications.length > 0) {
        const updatedHistory = saveToHistorique(currentNotifications);
        localStorage.removeItem(STORAGE_KEY);
        setHistory(updatedHistory);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    // Listen to localStorage changes for cross-tab synchronization
    const handleStorageChange = (e) => {
      if (e.key === STORAGE_KEY) {
        try {
          const stored = e.newValue;
          if (stored) {
            const parsed = JSON.parse(stored);
            setNotifications(parsed.map(n => ({
              ...n,
              message: (typeof n.message === 'object' && n.message !== null)
                ? (n.message.message || 'Notification')
                : (n.message || 'Notification'),
              timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
            })));
          } else {
            setNotifications([]);
          }
        } catch (err) {
          console.error('Error in storage event for notifications:', err);
        }
      } else if (e.key === HISTORY_KEY) {
        try {
          const stored = e.newValue;
          if (stored) {
            const parsed = JSON.parse(stored);
            setHistory(parsed.map(n => ({
              ...n,
              message: (typeof n.message === 'object' && n.message !== null)
                ? (n.message.message || 'Notification')
                : (n.message || 'Notification'),
              timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
            })));
          } else {
            setHistory([]);
          }
        } catch (err) {
          console.error('Error in storage event for history:', err);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Keep active notifications in localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
  }, [notifications]);

  // Add a new notification
  const addNotification = useCallback((
    message,
    type = 'info',
    data = null,
    recipientRole = 'admin',
    recipientId = null,
    metadata = {}
  ) => {
    let finalMessage = message;
    let finalType = type;

    // Defensive check if an object was passed as the first parameter
    if (typeof message === 'object' && message !== null) {
      finalMessage = message.message || 'Notification';
      finalType = message.type || type;
    }

    const id = Date.now();
    const notification = {
      id,
      message: finalMessage,
      type: finalType,
      timestamp: new Date(),
      data,
      recipientRole: normalizeNotificationRole(recipientRole),
      recipientId: normalizeNotificationId(recipientId),
      senderRole: normalizeNotificationRole(metadata.senderRole),
      senderId: normalizeNotificationId(metadata.senderId),
      senderName: metadata.senderName || null,
      category: metadata.category || null,
    };
    setNotifications(prev => [notification, ...prev]);
    return id;
  }, []);

  // Dismiss a single notification
  const dismissNotification = useCallback((id) => {
    setNotifications(prev => {
      const dismissed = prev.find(n => n.id === id);
      if (dismissed) {
        const updatedHistory = saveToHistorique([dismissed]);
        setHistory(updatedHistory);
      }
      return prev.filter(n => n.id !== id);
    });
  }, []);

  // Clear all active notifications
  const clearAll = useCallback(() => {
    setNotifications(prev => {
      if (prev.length > 0) {
        const updatedHistory = saveToHistorique(prev);
        setHistory(updatedHistory);
      }
      return [];
    });
  }, []);

  const clearNotificationsByIds = useCallback((ids) => {
    setNotifications(prev => {
      const toDismiss = prev.filter(notification => ids.includes(notification.id));
      if (toDismiss.length > 0) {
        const updatedHistory = saveToHistorique(toDismiss);
        setHistory(updatedHistory);
      }
      return prev.filter(notification => !ids.includes(notification.id));
    });
  }, []);

  // Clear history completely
  const clearHistory = useCallback(() => {
    localStorage.removeItem(HISTORY_KEY);
    setHistory([]);
  }, []);

  // Delete a single notification from history
  const deleteFromHistory = useCallback((id) => {
    setHistory(prev => {
      const updatedHistory = prev.filter(n => n.id !== id);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
      return updatedHistory;
    });
  }, []);

  // Delete multiple notifications from history
  const deleteMultipleFromHistory = useCallback((ids) => {
    setHistory(prev => {
      const updatedHistory = prev.filter(n => !ids.includes(n.id));
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
      return updatedHistory;
    });
  }, []);

  return (
    <NotificationContext.Provider value={{
      notifications,
      history,
      addNotification,
      dismissNotification,
      clearAll,
      clearNotificationsByIds,
      clearHistory,
      deleteFromHistory,
      deleteMultipleFromHistory,
    }}>
      {children}
    </NotificationContext.Provider>
  );
}; 
