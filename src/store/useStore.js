/* ============================================================
   TerraNote — Zustand Global Store (useStore.js)
   Persisted to localStorage via zustand/middleware
   ============================================================ */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/* ── Helper: Generate a unique ID ────────────────────────────── */
const generateId = () =>
  `note_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

/* ── Initial Seed Data ───────────────────────────────────────── */
const INITIAL_NOTES = [
  {
    id: 'note_seed_001',
    title: 'Welcome to TerraNote',
    content:
      'This is your first seed. TerraNote is your personal knowledge garden — plant ideas, watch them grow, and discover the roots that connect them.',
    tags: ['welcome', 'getting-started'],
    lastWatered: Date.now(),
  },
  {
    id: 'note_seed_002',
    title: 'How to Cultivate Knowledge',
    content:
      'Create notes as seeds. Tag them to categorize. The graph view reveals hidden connections between your thoughts — like roots beneath the soil.',
    tags: ['guide', 'tips'],
    lastWatered: Date.now() - 3600000, // 1 hour ago
  },
  {
    id: 'note_seed_003',
    title: 'The Art of Spaced Repetition',
    content:
      'Water your seeds regularly. The streak counter tracks your consistency. A healthy garden requires daily tending — revisit old notes to strengthen neural pathways.',
    tags: ['learning', 'science'],
    lastWatered: Date.now() - 86400000, // 1 day ago
  },
];

const INITIAL_CONNECTIONS = [
  { from: 'note_seed_001', to: 'note_seed_002' },
  { from: 'note_seed_002', to: 'note_seed_003' },
];

/* ── Store Definition ────────────────────────────────────────── */
const useStore = create(
  persist(
    (set, get) => ({
      /* ── State ─────────────────────────────────────────────── */
      notes: INITIAL_NOTES,
      connections: INITIAL_CONNECTIONS,
      streak: 1,
      lastActiveDate: new Date().toDateString(),
      recentNoteIds: ['note_seed_001'],     // last 7 opened note IDs
      sidebarExpanded: true,

      /* ── Notes CRUD ────────────────────────────────────────── */

      /** Add a new note, returns its ID */
      addNote: (title = 'Untitled Seed', content = '', tags = []) => {
        const id = generateId();
        const newNote = {
          id,
          title,
          content,
          tags,
          lastWatered: Date.now(),
        };
        set((state) => ({
          notes: [newNote, ...state.notes],
        }));
        get().pushRecent(id);
        get().updateStreak();
        return id;
      },

      /** Update an existing note by ID */
      updateNote: (id, updates) => {
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? { ...note, ...updates, lastWatered: Date.now() }
              : note
          ),
        }));
        get().pushRecent(id);
        get().updateStreak();
      },

      /** Delete a note and its connections */
      deleteNote: (id) => {
        set((state) => ({
          notes: state.notes.filter((n) => n.id !== id),
          connections: state.connections.filter(
            (c) => c.from !== id && c.to !== id
          ),
          recentNoteIds: state.recentNoteIds.filter((rid) => rid !== id),
        }));
      },

      /** Get a single note by ID */
      getNoteById: (id) => {
        return get().notes.find((n) => n.id === id) || null;
      },

      /* ── Connections ───────────────────────────────────────── */

      /** Add a connection between two notes */
      addConnection: (fromId, toId) => {
        const exists = get().connections.some(
          (c) =>
            (c.from === fromId && c.to === toId) ||
            (c.from === toId && c.to === fromId)
        );
        if (!exists && fromId !== toId) {
          set((state) => ({
            connections: [...state.connections, { from: fromId, to: toId }],
          }));
        }
      },

      /** Remove a specific connection */
      removeConnection: (fromId, toId) => {
        set((state) => ({
          connections: state.connections.filter(
            (c) =>
              !(
                (c.from === fromId && c.to === toId) ||
                (c.from === toId && c.to === fromId)
              )
          ),
        }));
      },

      /* ── Streak Tracking ───────────────────────────────────── */

      updateStreak: () => {
        const today = new Date().toDateString();
        const { lastActiveDate, streak } = get();

        if (lastActiveDate === today) return; // already counted today

        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const wasYesterday = lastActiveDate === yesterday.toDateString();

        set({
          streak: wasYesterday ? streak + 1 : 1,
          lastActiveDate: today,
        });
      },

      /* ── Recents ───────────────────────────────────────────── */

      /** Push a note ID to recents (max 7, no duplicates) */
      pushRecent: (id) => {
        set((state) => {
          const filtered = state.recentNoteIds.filter((rid) => rid !== id);
          return {
            recentNoteIds: [id, ...filtered].slice(0, 7),
          };
        });
      },

      /** Get the full note objects for recent IDs */
      getRecentNotes: () => {
        const { recentNoteIds, notes } = get();
        return recentNoteIds
          .map((id) => notes.find((n) => n.id === id))
          .filter(Boolean);
      },

      /* ── Sidebar ───────────────────────────────────────────── */

      toggleSidebar: () => {
        set((state) => ({ sidebarExpanded: !state.sidebarExpanded }));
      },

      setSidebarExpanded: (expanded) => {
        set({ sidebarExpanded: expanded });
      },

      /* ── Derived / Computed ────────────────────────────────── */

      /** Get the most recently edited note */
      getMostRecentNote: () => {
        const { notes } = get();
        if (notes.length === 0) return null;
        return [...notes].sort((a, b) => b.lastWatered - a.lastWatered)[0];
      },

      /** Search notes by query string (title + content + tags) */
      searchNotes: (query) => {
        if (!query || query.trim() === '') return get().notes;
        const q = query.toLowerCase().trim();
        return get().notes.filter(
          (note) =>
            note.title.toLowerCase().includes(q) ||
            note.content.toLowerCase().includes(q) ||
            note.tags.some((tag) => tag.toLowerCase().includes(q))
        );
      },

      /** Calculate garden "health" percentage from streak */
      getHealth: () => {
        const { streak } = get();
        // Health scales: 7-day streak = 100%
        return Math.min(Math.round((streak / 7) * 100), 100);
      },
    }),
    {
      name: 'terranote-storage',       // localStorage key
      version: 1,
      partialize: (state) => ({
        // Only persist data, not functions
        notes: state.notes,
        connections: state.connections,
        streak: state.streak,
        lastActiveDate: state.lastActiveDate,
        recentNoteIds: state.recentNoteIds,
        sidebarExpanded: state.sidebarExpanded,
      }),
    }
  )
);

export default useStore;
