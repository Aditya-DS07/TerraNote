/* ============================================================
   TerraNote — Notes Archive Page (Notes.jsx)
   Responsive grid of seed cards + fixed pillar with + button
   ============================================================ */

import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import './Notes.css';

/* ── Time-ago helper ─────────────────────────────────────────── */
function timeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60)    return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60)    return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)      return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1)      return 'Yesterday';
  if (days < 7)        return `${days} days ago`;
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/* ── Notes Archive Component ─────────────────────────────────── */
export default function Notes() {
  const notes       = useStore((s) => s.notes);
  const searchNotes = useStore((s) => s.searchNotes);
  const navigate    = useNavigate();

  const [filterQuery, setFilterQuery] = useState('');

  /* Filtered notes based on search input */
  const displayedNotes = useMemo(() => {
    if (!filterQuery.trim()) return notes;
    return searchNotes(filterQuery);
  }, [filterQuery, notes, searchNotes]);

  return (
    <div className="notes-page" id="notes-page">

      {/* ── Main Content ──────────────────────────────────── */}
      <div className="notes__main">

        {/* Header */}
        <div className="notes__header">
          <h1 className="notes__title">Seed Archive</h1>
          <p className="notes__subtitle">
            All your planted ideas, sorted by when they were last watered.
          </p>
        </div>

        {/* Toolbar: Search + Count */}
        <div className="notes__toolbar">
          <div className="notes__search-wrapper">
            <img
              src="/Extras/search.svg"
              alt=""
              className="notes__search-icon"
            />
            <input
              type="text"
              className="notes__search-input"
              placeholder="Filter seeds by title, content, or tag…"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              id="notes-filter-input"
            />
          </div>
          <span className="notes__count">
            {displayedNotes.length} seed{displayedNotes.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Card Grid */}
        <div className="notes__grid" id="notes-grid">
          {displayedNotes.length > 0 ? (
            displayedNotes.map((note) => (
              <Link
                key={note.id}
                to={`/editor/${note.id}`}
                className="card notes__card animate-fade-in"
                id={`note-card-${note.id}`}
              >
                <h3 className="notes__card-title">{note.title}</h3>

                <div className="notes__card-meta">
                  <span className="notes__card-watered">
                    <span className="notes__card-dot" />
                    {timeAgo(note.lastWatered)}
                  </span>
                </div>

                <p className="notes__card-preview">
                  {note.content || 'This seed has no content yet…'}
                </p>

                {note.tags.length > 0 && (
                  <div className="notes__card-tags">
                    {note.tags.slice(0, 4).map((tag) => (
                      <span key={tag} className="notes__card-tag">{tag}</span>
                    ))}
                    {note.tags.length > 4 && (
                      <span className="notes__card-tag">+{note.tags.length - 4}</span>
                    )}
                  </div>
                )}
              </Link>
            ))
          ) : (
            <div className="notes__empty">
              <img
                src="/Extras/Notes.svg"
                alt=""
                className="notes__empty-icon"
              />
              <p className="notes__empty-text">
                {filterQuery.trim()
                  ? 'No seeds match your search'
                  : 'Your garden is empty'}
              </p>
              <p className="notes__empty-sub">
                {filterQuery.trim()
                  ? 'Try a different keyword or clear your filter'
                  : 'Plant your first seed using the + button'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Right Pillar ──────────────────────────────────── */}
      <div className="notes__pillar" id="notes-pillar">
        <button
          className="notes__new-btn"
          onClick={() => navigate('/editor/new')}
          aria-label="Create new note"
          id="new-note-btn"
        >
          <img
            src="/Extras/plus.svg"
            alt="New"
            className="notes__new-icon"
          />
        </button>
        <span className="notes__pillar-label">New Seed</span>
        <div className="notes__pillar-divider" />
      </div>

    </div>
  );
}
