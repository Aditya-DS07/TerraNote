/* ============================================================
   TerraNote — Layout Wrapper (Layout.jsx)
   Global shell: Sidebar (left) + Outlet (right)
   ============================================================ */

import { Outlet } from 'react-router-dom';
import useStore from '../store/useStore';
import Sidebar from './Sidebar';
import './Layout.css';

export default function Layout() {
  const sidebarExpanded = useStore((s) => s.sidebarExpanded);

  return (
    <div className="app-layout" id="app-layout">
      <Sidebar />
      <main
        className={`main-content ${sidebarExpanded ? '' : 'collapsed'}`}
        id="main-content"
      >
        <Outlet />
      </main>
    </div>
  );
}
