# Affaire Monitoring Frontend Integration Guide

## Overview
This guide explains how to integrate the Affaire Monitoring components into your existing React app.

## Files Created

### API Services
- `src/services/Affaires.js` — API calls for Affaire CRUD and metrics
- `src/services/tasks.js` — API calls for task creation and completion

### Components
- `src/features/Affaires/components/MetricsDisplay.jsx` — Shows Affaire metrics (hours, progress%, time%)
- `src/features/Affaires/components/TaskList.jsx` — Displays tasks with completion buttons
- `src/features/Affaires/components/AffaireCard.jsx` — Card summary for Affaire list

### Pages
- `src/features/Affaires/pages/AffairesListPage.jsx` — Dashboard showing all Affaires
- `src/features/Affaires/pages/AffaireDetailPage.jsx` — Detailed view of one Affaire
- `src/features/Affaires/pages/CreateAffairePage.jsx` — Form to create Affaires with tasks

### Styles
- `src/features/Affaires/styles/` — CSS files for each component/page

## Integration Steps

### 1. Update App.jsx

Add imports:
```jsx
import AffairesListPage from '../features/Affaires/pages/AffairesListPage'
import AffaireDetailPage from '../features/Affaires/pages/AffaireDetailPage'
import CreateAffairePage from '../features/Affaires/pages/CreateAffairePage'
import { MdAssignment } from "react-icons/md";
```

Add navigation item to sidebar (uncomment/update):
```jsx
<div
  className={`nav-item ${currentPage === 'Affaires' ? 'active' : ''}`}
  onClick={() => setCurrentPage('Affaires')}
  style={{ cursor: 'pointer' }}
>
  <MdAssignment size={20} />
  <span>Projets</span>
</div>
```

Add page rendering in the main content area (around line 140+):
```jsx
{currentPage === 'Affaires' && <AffairesListPage />}
{currentPage === 'AffaireDetail' && <AffaireDetailPage />}
{currentPage === 'createAffaire' && <CreateAffairePage />}
```

### 2. Update Navigation

Replace the simp state-based routing with React Router (recommended):

```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// Wrap your pages in Routes
<Routes>
  <Route path="/Affaires" element={<AffairesListPage />} />
  <Route path="/Affaires/create" element={<CreateAffairePage />} />
  <Route path="/Affaires/:AffaireId" element={<AffaireDetailPage />} />
  {/* ... other routes ... */}
</Routes>
```

Or update the current page state system to handle `/Affaires/:id` paths.

### 3. Environment Variables

Ensure your backend API base is configured:
```env
REACT_APP_API_BASE=http://localhost:8081/api
```

Or update `src/services/Affaires.js` and `src/services/tasks.js` with your backend URL.

### 4. Authentication

The components assume `localStorage.getItem('userId')` for chargé d'affaire ID. Update as needed:

In `AffaireDetailPage.jsx`:
```jsx
const [superviseurId] = useState(localStorage.getItem('userId'));
```

Replace with your actual auth context/state.

### 5. Admin Dashboard Integration

Add to existing admin dashboard (`AdminPage` or similar):
```jsx
import AffairesListPage from '../Affaires/pages/AffairesListPage';

// In your admin page:
<section className="admin-section">
  <h2>Affaire Monitoring</h2>
  <AffairesListPage />
</section>
```

## API Endpoints Expected

The frontend expects these backend endpoints:

### Affaires
- `GET /api/Affaires` — List all Affaires with metrics
- `GET /api/Affaires/{id}/metrics` — Get Affaire metrics
- `POST /api/Affaires` — Create Affaire
- `PUT /api/Affaires/{id}` — Update Affaire
- `DELETE /api/Affaires/{id}` — Delete Affaire

### Tasks
- `POST /api/Affaires/{AffaireId}/tasks` — Create tasks (validates sum = 100%)
- `POST /api/Affaires/tasks/{taskId}/complete` — Mark task complete

## Features

✅ **Affaire List** — View all Affaires with metrics and alerts
✅ **Affaire Detail** — Detailed view with tasks and metrics
✅ **Create Affaire** — Form with live task weight validation (must sum to 100%)
✅ **Task Completion** — Chargés d'affaires mark tasks complete
✅ **Metrics Display** — Hours, progress%, time%, alert if behind
✅ **Responsive Design** — Works on mobile and desktop

## Testing

1. Start your backend (port 8080)
2. Start your React app
3. Login as admin or ingénieur
4. Navigate to Affaires
5. Create a Affaire with tasks
6. View Affaire detail
7. Mark tasks complete as chargé d'affaire

## Future Enhancements

- [ ] Implement React Router for better navigation
- [ ] Add Affaire filtering/search
- [ ] Export Affaire report to PDF
- [ ] Timeline/Gantt view for task scheduling
- [ ] Real-time updates with WebSockets
- [ ] Attendance association UI (optional backfill)
