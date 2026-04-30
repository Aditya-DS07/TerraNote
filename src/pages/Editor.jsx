/* ============================================================
   TerraNote — Seedling Editor Page (Editor.jsx)
   Handles both "new" note creation and existing note editing
   ============================================================ */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import './Editor.css';

/* ── Time-ago helper ─────────────────────────────────────────── */
function timeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60)   return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60)   return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)     return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1)     return 'Yesterday';
  return `${days} days ago`;
}

/* ── Editor Component ────────────────────────────────────────── */
export default function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();

  const getNoteById = useStore((s) => s.getNoteById);
  const addNote     = useStore((s) => s.addNote);
  const updateNote  = useStore((s) => s.updateNote);
  const deleteNote  = useStore((s) => s.deleteNote);

  const isNew = id === 'new';

  /* ── Local editor state ──────────────────────────────────── */
  const [title, setTitle]       = useState('');
  const [content, setContent]   = useState('');
  const [tags, setTags]         = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [noteId, setNoteId]     = useState(isNew ? null : id);
  const [lastWatered, setLastWatered] = useState(null);
  const [showToast, setShowToast]     = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  /* ── Load existing note data ─────────────────────────────── */
  useEffect(() => {
    if (!isNew && id) {
      const note = getNoteById(id);
      if (note) {
        setTitle(note.title);
        setContent(note.content);
        setTags([...note.tags]);
        setNoteId(note.id);
        setLastWatered(note.lastWatered);
      } else {
        /* Note not found — redirect to new */
        navigate('/editor/new', { replace: true });
      }
    }
  }, [id, isNew, getNoteById, navigate]);

  /* ── Word & character counts ─────────────────────────────── */
  const wordCount = useMemo(() => {
    if (!content.trim()) return 0;
    return content.trim().split(/\s+/).length;
  }, [content]);

  const charCount = content.length;

  /* ── Tag management ──────────────────────────────────────── */
  const addTag = useCallback((raw) => {
    const tag = raw.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (tag && !tags.includes(tag) && tags.length < 10) {
      setTags((prev) => [...prev, tag]);
    }
    setTagInput('');
  }, [tags]);

  const removeTag = useCallback((tagToRemove) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }, []);

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    }
    if (e.key === 'Backspace' && tagInput === '' && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  /* ── Toast helper ────────────────────────────────────────── */
  const flash = (message) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2200);
  };

  /* ── Save handler ────────────────────────────────────────── */
  const handleSave = useCallback(() => {
    const trimmedTitle = title.trim() || 'Untitled Seed';

    if (isNew || !noteId) {
      /* Creating a brand-new note */
      const newId = addNote(trimmedTitle, content, tags);
      setNoteId(newId);
      setLastWatered(Date.now());
      /* Replace URL so subsequent saves are updates, not creates */
      navigate(`/editor/${newId}`, { replace: true });
      flash('🌱 Seed planted!');
    } else {
      /* Updating existing note — lastWatered is set by updateNote */
      updateNote(noteId, { title: trimmedTitle, content, tags });
      setLastWatered(Date.now());
      flash('💧 Seed watered!');
    }
  }, [title, content, tags, isNew, noteId, addNote, updateNote, navigate]);

  /* ── Delete handler ──────────────────────────────────────── */
  const handleDelete = useCallback(() => {
    if (!noteId) return;
    const confirmDelete = window.confirm(
      'Are you sure you want to uproot this seed? This cannot be undone.'
    );
    if (confirmDelete) {
      deleteNote(noteId);
      navigate('/notes', { replace: true });
    }
  }, [noteId, deleteNote, navigate]);

  /* ── Keyboard shortcut: Ctrl/Cmd + S ─────────────────────── */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);

  return (
    <div className="editor-page" id="editor-page">

      {/* ── Top Bar ───────────────────────────────────────── */}
      <div className="editor__topbar">
        <button
          className="editor__back-btn"
          onClick={() => navigate('/notes')}
          id="editor-back-btn"
        >
          <img
            src="/Extras/back.svg"
            alt=""
            className="editor__back-icon"
          />
          Back to Archive
        </button>

        <div className="editor__actions">
          {/* Delete (only for existing notes) */}
          {noteId && !isNew && (
            <button
              className="editor__action-btn editor__action-btn--delete"
              onClick={handleDelete}
              id="editor-delete-btn"
            >
              <img
                src="/Extras/delete.svg"
                alt=""
                className="editor__action-icon"
              />
              Uproot
            </button>
          )}

          {/* Save */}
          <button
            className="editor__action-btn editor__action-btn--save"
            onClick={handleSave}
            id="editor-save-btn"
          >
            <img
              src="/Extras/save.svg"
              alt=""
              className="editor__action-icon"
            />
            {isNew && !noteId ? 'Plant Seed' : 'Water Seed'}
          </button>
        </div>
      </div>

      {/* ── Editor Card ───────────────────────────────────── */}
      <div className="card editor__card" id="editor-card">

        {/* Status bar */}
        <div className="editor__status">
          <span
            className={`editor__status-badge ${
              isNew && !noteId
                ? 'editor__status-badge--new'
                : 'editor__status-badge--editing'
            }`}
          >
            {isNew && !noteId ? '● New Seed' : '● Editing'}
          </span>

          {lastWatered && (
            <span className="editor__status-watered">
              <span className="editor__status-dot" />
              Last watered {timeAgo(lastWatered)}
            </span>
          )}
        </div>

        {/* Title */}
        <input
          type="text"
          className="editor__title-input"
          placeholder="Name your seed…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          id="editor-title-input"
          autoFocus={isNew}
        />

        {/* Tags */}
        <div className="editor__tags-section">
          <label className="editor__tags-label">
            <img
              src="/Extras/tag.svg"
              alt=""
              className="editor__tags-label-icon"
            />
            Tags
          </label>

          <div className="editor__tags-container" id="editor-tags-container">
            {tags.map((tag) => (
              <span key={tag} className="editor__tag">
                {tag}
                <button
                  className="editor__tag-remove"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                >
                  ×
                </button>
              </span>
            ))}
            <input
              type="text"
              className="editor__tag-input"
              placeholder={tags.length === 0 ? 'Add tags (press Enter or comma)…' : 'Add more…'}
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={() => tagInput.trim() && addTag(tagInput)}
              id="editor-tag-input"
            />
          </div>
          {tags.length >= 10 && (
            <p className="editor__tag-hint">Maximum 10 tags reached</p>
          )}
        </div>

        {/* Content */}
        <label className="editor__content-label">Content</label>
        <textarea
          className="editor__textarea"
          placeholder="Start writing your thoughts… Let the seed grow."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          id="editor-content-textarea"
        />

        {/* Footer — word/char count */}
        <div className="editor__footer">
          <span className="editor__wordcount">
            {wordCount} word{wordCount !== 1 ? 's' : ''}
          </span>
          <span className="editor__charcount">
            {charCount} character{charCount !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* ── Save Toast ────────────────────────────────────── */}
      {showToast && (
        <div className="editor__toast" id="editor-toast">
          <span className="editor__toast-icon">{toastMessage.split(' ')[0]}</span>
          <span>{toastMessage.slice(toastMessage.indexOf(' ') + 1)}</span>
        </div>
      )}

    </div>
  );
}
