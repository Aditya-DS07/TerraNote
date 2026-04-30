/* ============================================================
   TerraNote — Dashboard Page (Dashboard.jsx)
   Bento grid: Living Note, Soil, Activity, Daily Sprout, Graph
   ============================================================ */

import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import './Dashboard.css';

/* ── Motivational Quotes Pool ────────────────────────────────── */
const QUOTES = [
  { text: 'The creation of a thousand forests is in one acorn.', author: 'Ralph Waldo Emerson' },
  { text: 'Study the science of art. Study the art of science. Learn how to see. Realize that everything connects to everything else.', author: 'Leonardo da Vinci' },
  { text: 'An investment in knowledge pays the best interest.', author: 'Benjamin Franklin' },
  { text: 'The roots of education are bitter, but the fruit is sweet.', author: 'Aristotle' },
  { text: 'What we plant in the soil of contemplation, we shall reap in the harvest of action.', author: 'Meister Eckhart' },
  { text: 'To plant a garden is to believe in tomorrow.', author: 'Audrey Hepburn' },
  { text: 'Knowledge, like air, is vital to life. And like air, no one should be denied it.', author: 'Alan Moore' },
  { text: 'The mind is not a vessel to be filled, but a fire to be kindled.', author: 'Plutarch' },
  { text: 'A garden requires patient labor and attention. Plants do not grow merely to satisfy ambitions.', author: 'Liberty Hyde Bailey' },
  { text: 'He who learns but does not think, is lost. He who thinks but does not learn is in great danger.', author: 'Confucius' },
  { text: 'In the middle of difficulty lies opportunity.', author: 'Albert Einstein' },
  { text: 'The only true wisdom is in knowing you know nothing.', author: 'Socrates' },
];


/* ── Helpers ─────────────────────────────────────────────────── */

/** Returns "Morning", "Afternoon", or "Evening" based on current hour */
function getTimeOfDay() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  return 'Evening';
}

/** Selects a quote index that cycles every 5 hours */
function getQuoteIndex() {
  const epoch = Date.now();
  const fiveHoursMs = 5 * 60 * 60 * 1000;
  return Math.floor(epoch / fiveHoursMs) % QUOTES.length;
}

/** Formats a timestamp to a readable "last watered" string */
function formatWatered(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60)   return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60)   return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)     return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1)     return 'Yesterday';
  if (days < 7)       return `${days} days ago`;
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

/** Generates deterministic positions for graph preview nodes */
function generateNodePositions(count) {
  const nodes = [];
  const seed = 42;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (seed * 0.1);
    const radius = 25 + ((i * 17 + seed) % 30);
    nodes.push({
      x: 50 + radius * Math.cos(angle + i * 0.3),
      y: 50 + radius * Math.sin(angle + i * 0.5),
      size: i === 0 ? 'large' : (i % 3 === 0 ? 'large' : 'small'),
    });
  }
  return nodes;
}


/* ── Dashboard Component ─────────────────────────────────────── */
export default function Dashboard() {
  const notes       = useStore((s) => s.notes);
  const connections  = useStore((s) => s.connections);
  const streak       = useStore((s) => s.streak);
  const getMostRecentNote = useStore((s) => s.getMostRecentNote);
  const searchNotes  = useStore((s) => s.searchNotes);
  const getHealth    = useStore((s) => s.getHealth);
  const navigate     = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');

  /* Derived data */
  const livingNote = getMostRecentNote();
  const health     = getHealth();
  const timeOfDay  = getTimeOfDay();
  const quote      = QUOTES[getQuoteIndex()];

  /* Search results (only compute when query is non-empty) */
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchNotes(searchQuery).slice(0, 6);
  }, [searchQuery, searchNotes]);

  /* Graph preview node positions */
  const graphNodes = useMemo(
    () => generateNodePositions(Math.min(notes.length, 12)),
    [notes.length]
  );

  return (
    <div className="dashboard" id="dashboard-page">

      {/* ── Greeting ──────────────────────────────────────── */}
      <div className="dashboard__greeting">
        <h1 className="dashboard__greeting-text">
          Good {timeOfDay}, User
        </h1>
        <p className="dashboard__greeting-sub">
          Your garden has {notes.length} seed{notes.length !== 1 ? 's' : ''} planted
          &nbsp;·&nbsp; {connections.length} root{connections.length !== 1 ? 's' : ''} connected
        </p>
      </div>

      {/* ── Bento Grid ────────────────────────────────────── */}
      <div className="dashboard__grid">

        {/* ═══════ Card 1: Living Note ═══════════════════════ */}
        <div
          className="card dashboard__card dashboard__card--living animate-fade-in"
          id="card-living-note"
        >
          <div className="dashboard__card-header">
            <img src="/Extras/Notes.svg" alt="" className="dashboard__card-icon" />
            <span className="dashboard__card-label">Living Note</span>
          </div>

          {livingNote ? (
            <>
              <h4 className="living__title">{livingNote.title}</h4>
              <div className="living__meta">
                <span className="living__watered">
                  <span className="living__watered-dot" />
                  Watered {formatWatered(livingNote.lastWatered)}
                </span>
              </div>
              <p className="living__snippet">{livingNote.content}</p>
              {livingNote.tags.length > 0 && (
                <div className="living__tags">
                  {livingNote.tags.map((tag) => (
                    <span key={tag} className="living__tag">{tag}</span>
                  ))}
                </div>
              )}
              <button
                className="living__open-btn"
                onClick={() => navigate(`/editor/${livingNote.id}`)}
              >
                Open Seed →
              </button>
            </>
          ) : (
            <p className="living__empty">No seeds planted yet. Start your garden!</p>
          )}
        </div>


        {/* ═══════ Card 2: Soil (Stats) ═════════════════════ */}
        <div
          className="card dashboard__card dashboard__card--soil animate-fade-in"
          id="card-soil-stats"
        >
          <div className="dashboard__card-header">
            <img src="/Extras/Dashboard.svg" alt="" className="dashboard__card-icon" />
            <span className="dashboard__card-label">Soil</span>
          </div>

          <div className="soil__stats">
            <div className="soil__stat">
              <span className="soil__stat-value">{notes.length}</span>
              <span className="soil__stat-label">Total Seeds</span>
            </div>
            <div className="soil__stat">
              <span className="soil__stat-value">{connections.length}</span>
              <span className="soil__stat-label">Density</span>
            </div>
            <div className="soil__stat">
              <span className="soil__stat-value">{streak}</span>
              <span className="soil__stat-label">Streak</span>
            </div>
            <div className="soil__stat">
              <span className="soil__stat-value">{health}%</span>
              <span className="soil__stat-label">Health</span>
            </div>
          </div>

          <div className="soil__health">
            <div className="soil__health-header">
              <span className="soil__health-label">Garden Health</span>
              <span className="soil__health-value">{health}%</span>
            </div>
            <div className="soil__health-track">
              <div
                className="soil__health-fill"
                style={{ width: `${health}%` }}
              />
            </div>
          </div>
        </div>


        {/* ═══════ Card 3: Activity (Search) ════════════════ */}
        <div
          className="card dashboard__card dashboard__card--activity animate-fade-in"
          id="card-activity-search"
        >
          <div className="dashboard__card-header">
            <img src="/Extras/search.svg" alt="" className="dashboard__card-icon" />
            <span className="dashboard__card-label">Activity</span>
          </div>

          <div className="activity__search-wrapper">
            <img
              src="/Extras/search.svg"
              alt=""
              className="activity__search-icon"
            />
            <input
              type="text"
              className="activity__search-input"
              placeholder="Probe the archive…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              id="dashboard-search-input"
            />
          </div>

          {searchQuery.trim() ? (
            <div className="activity__results">
              {searchResults.length > 0 ? (
                searchResults.map((note) => (
                  <Link
                    key={note.id}
                    to={`/editor/${note.id}`}
                    className="activity__result-item"
                  >
                    <span className="activity__result-dot" />
                    <span className="activity__result-title">{note.title}</span>
                    {note.tags[0] && (
                      <span className="activity__result-tag">{note.tags[0]}</span>
                    )}
                  </Link>
                ))
              ) : (
                <div className="activity__empty">No seeds match your query</div>
              )}
            </div>
          ) : (
            <div className="activity__empty">
              Search by title, content, or tags
            </div>
          )}
        </div>


        {/* ═══════ Card 4: Daily Sprout (Quote) ═════════════ */}
        <div
          className="card dashboard__card dashboard__card--sprout animate-fade-in"
          id="card-daily-sprout"
        >
          <div className="dashboard__card-header">
            <img src="/Extras/Logo.svg" alt="" className="dashboard__card-icon" />
            <span className="dashboard__card-label">Daily Sprout</span>
          </div>

          <div className="sprout__quote">
            <span className="sprout__quote-mark">"</span>
            <p className="sprout__quote-text">{quote.text}</p>
            <span className="sprout__quote-author">{quote.author}</span>
          </div>
        </div>


        {/* ═══════ Card 5: Graph Preview ════════════════════ */}
        <div
          className="card dashboard__card dashboard__card--graph animate-fade-in"
          id="card-graph-preview"
        >
          <div className="dashboard__card-header">
            <img src="/Extras/graph.svg" alt="" className="dashboard__card-icon" />
            <span className="dashboard__card-label">Root Graph</span>
          </div>

          <div className="graph-preview">
            {/* SVG connection lines */}
            <svg className="graph-preview__lines" viewBox="0 0 100 100" preserveAspectRatio="none">
              {connections.slice(0, 8).map((conn, i) => {
                const fromIdx = notes.findIndex((n) => n.id === conn.from);
                const toIdx   = notes.findIndex((n) => n.id === conn.to);
                if (fromIdx < 0 || toIdx < 0) return null;
                const fromNode = graphNodes[fromIdx % graphNodes.length];
                const toNode   = graphNodes[toIdx % graphNodes.length];
                if (!fromNode || !toNode) return null;
                return (
                  <line
                    key={`line-${i}`}
                    className="graph-preview__line"
                    x1={`${fromNode.x}%`}
                    y1={`${fromNode.y}%`}
                    x2={`${toNode.x}%`}
                    y2={`${toNode.y}%`}
                  />
                );
              })}
            </svg>

            {/* Node dots */}
            {graphNodes.map((node, i) => (
              <div
                key={`node-${i}`}
                className={`graph-preview__node graph-preview__node--${node.size}`}
                style={{
                  left: `${node.x}%`,
                  top: `${node.y}%`,
                  transform: 'translate(-50%, -50%)',
                  animationDelay: `${i * 300}ms`,
                }}
              />
            ))}
          </div>

          <div className="graph-preview__label">
            <span className="graph-preview__count">
              {notes.length} Node{notes.length !== 1 ? 's' : ''}
            </span>
            <span className="graph-preview__sub">
              &nbsp;·&nbsp;{connections.length} Root{connections.length !== 1 ? 's' : ''}
            </span>
          </div>

          <Link to="/graph" className="graph-preview__link">
            Explore Full Graph →
          </Link>
        </div>

      </div>
    </div>
  );
}
