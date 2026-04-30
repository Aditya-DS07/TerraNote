/* ============================================================
   TerraNote — Sidebar Component (Sidebar.jsx)
   Collapsible navigation with search, nav links & recents
   ============================================================ */

import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import './Sidebar.css';

/* ── Time-ago helper ─────────────────────────────────────────── */
function timeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/* ── Navigation items config ─────────────────────────────────── */
const NAV_ITEMS = [
  { to: '/dashboard', icon: '/Extras/Dashboard.svg', label: 'Dashboard' },
  { to: '/notes',     icon: '/Extras/Notes.svg',     label: 'Notes'     },
  { to: '/graph',     icon: '/Extras/graph.svg',     label: 'Root Graph'},
];

export default function Sidebar() {
  const sidebarExpanded = useStore((s) => s.sidebarExpanded);
  const toggleSidebar   = useStore((s) => s.toggleSidebar);
  const getRecentNotes  = useStore((s) => s.getRecentNotes);
  const searchNotes     = useStore((s) => s.searchNotes);
  const navigate        = useNavigate();

  const [recentsOpen, setRecentsOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  const recentNotes = getRecentNotes();

  /* ── Search handler ──────────────────────────────────────── */
  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.trim().length > 0) {
      const results = searchNotes(query);
      setSearchResults(results.slice(0, 5));
      setShowResults(true);
    } else {
      setSearchResults([]);
      setShowResults(false);
    }
  };

  const handleSearchSelect = (noteId) => {
    setSearchQuery('');
    setShowResults(false);
    navigate(`/editor/${noteId}`);
  };

  return (
    <aside
      className={`sidebar ${sidebarExpanded ? '' : 'collapsed'}`}
      id="sidebar-nav"
    >
      {/* ── Header: Logo + Hamburger ──────────────────────── */}
      <div className="sidebar__header">
        <div className="sidebar__brand">
          <img
            src="/Extras/Logo.svg"
            alt="TerraNote"
            className="sidebar__logo"
          />
          <span className="sidebar__title">TerraNote</span>
        </div>
        <button
          className="sidebar__toggle"
          onClick={toggleSidebar}
          aria-label={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          id="sidebar-toggle-btn"
        >
          <img
            src="/Extras/menu.svg"
            alt=""
            className="sidebar__toggle-icon"
          />
        </button>
      </div>

      {/* ── Search ────────────────────────────────────────── */}
      <div className="sidebar__search">
        <div className="sidebar__search-wrapper">
          <img
            src="/Extras/search.svg"
            alt=""
            className="sidebar__search-icon"
            onClick={() => {
              if (!sidebarExpanded) {
                useStore.getState().setSidebarExpanded(true);
              }
            }}
          />
          <input
            type="text"
            className="sidebar__search-input"
            placeholder="Search seeds…"
            value={searchQuery}
            onChange={handleSearch}
            onFocus={() => searchQuery.trim() && setShowResults(true)}
            onBlur={() => setTimeout(() => setShowResults(false), 200)}
            aria-label="Search notes"
            id="sidebar-search-input"
          />
        </div>

        {/* Search results dropdown */}
        {showResults && searchResults.length > 0 && sidebarExpanded && (
          <div className="sidebar__section-body open" style={{ marginTop: '4px' }}>
            {searchResults.map((note) => (
              <button
                key={note.id}
                className="sidebar__recent-item"
                onClick={() => handleSearchSelect(note.id)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '6px 16px 6px 16px',
                }}
              >
                <span className="sidebar__recent-dot" />
                <span className="sidebar__recent-title">{note.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Navigation Links ──────────────────────────────── */}
      <nav className="sidebar__nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `sidebar__nav-link ${isActive ? 'active' : ''}`
            }
            id={`nav-${item.label.toLowerCase().replace(/\s/g, '-')}`}
          >
            <img
              src={item.icon}
              alt=""
              className="sidebar__nav-icon"
            />
            <span className="sidebar__nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* ── Recents Accordion ─────────────────────────────── */}
      <div className="sidebar__section">
        <button
          className="sidebar__section-header"
          onClick={() => setRecentsOpen((prev) => !prev)}
          aria-expanded={recentsOpen}
          id="recents-toggle-btn"
        >
          <div className="sidebar__section-title-row">
            <img
              src="/Extras/recent.svg"
              alt=""
              className="sidebar__section-icon"
            />
            <span className="sidebar__section-title">Recents</span>
          </div>
          <img
            src="/Extras/chevron.svg"
            alt=""
            className={`sidebar__section-chevron ${recentsOpen ? 'open' : ''}`}
          />
        </button>

        <div
          className={`sidebar__section-body ${recentsOpen ? 'open' : ''}`}
          role="region"
          aria-label="Recent notes"
        >
          {recentNotes.length === 0 ? (
            <div
              className="sidebar__recent-item"
              style={{ color: 'var(--color-text-muted)', cursor: 'default' }}
            >
              No recent seeds yet
            </div>
          ) : (
            recentNotes.map((note) => (
              <NavLink
                key={note.id}
                to={`/editor/${note.id}`}
                className="sidebar__recent-item"
                title={`${note.title} — ${timeAgo(note.lastWatered)}`}
              >
                <span className="sidebar__recent-dot" />
                <span className="sidebar__recent-title">{note.title}</span>
              </NavLink>
            ))
          )}
        </div>
      </div>

      {/* ── Footer ────────────────────────────────────────── */}
      <div className="sidebar__footer">
        <span className="sidebar__version">v1.0 — Seed Phase</span>
      </div>
    </aside>
  );
}
