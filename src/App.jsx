/* ============================================================
   TerraNote — App Root (App.jsx)
   Router configuration with Layout wrapper
   ============================================================ */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Notes from './pages/Notes';
import Editor from './pages/Editor';
import Graph from './pages/Graph';


/* ── App Root ────────────────────────────────────────────────── */
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Layout wraps all pages: Sidebar + Outlet */}
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/notes"     element={<Notes />} />
          <Route path="/editor/:id" element={<Editor />} />
          <Route path="/graph"     element={<Graph />} />
        </Route>

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
