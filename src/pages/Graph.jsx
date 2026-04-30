/* ============================================================
   TerraNote — Root Graph Page (Graph.jsx)
   Custom force-directed node graph on HTML5 Canvas
   Physics: charge repulsion + link springs + center gravity
   ============================================================ */

import { useRef, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import './Graph.css';

/* ── Physics Constants ───────────────────────────────────────── */
const REPULSION       = 3000;     // Coulomb repulsion strength
const SPRING_STRENGTH = 0.006;    // Hooke's law spring constant
const SPRING_LENGTH   = 160;      // Ideal link rest length
const CENTER_GRAVITY  = 0.01;     // Pull toward canvas center
const DAMPING         = 0.88;     // Velocity damping per frame
const DRIFT_FORCE     = 0.15;     // Gentle float for disconnected nodes
const MIN_VELOCITY    = 0.01;     // Threshold to consider settled
const NODE_RADIUS     = 8;        // Base node radius
const HIT_RADIUS      = 18;       // Click/hover detection radius

/* ── Color Palette (mirrors CSS vars) ────────────────────────── */
const COLORS = {
  sage:       '#647E4D',
  sageLight:  '#7F9B66',
  sageBright: '#96B87A',
  linen:      '#F5EBD2',
  linenMuted: 'rgba(245, 235, 210, 0.35)',
  linenFaint: 'rgba(245, 235, 210, 0.12)',
  forest:     '#2B4C36',
  forestDeep: '#1E3526',
  glowSage:   'rgba(100, 126, 77, 0.6)',
  glowHover:  'rgba(127, 155, 102, 0.9)',
};


/* ── Helper: Create simulation nodes from store data ─────────── */
function createSimNodes(notes, canvasW, canvasH) {
  const cx = canvasW / 2;
  const cy = canvasH / 2;
  const count = notes.length;

  return notes.map((note, i) => {
    /* Distribute in a circle initially to avoid overlaps */
    const angle  = (i / Math.max(count, 1)) * Math.PI * 2;
    const spread = Math.min(canvasW, canvasH) * 0.25;

    return {
      id: note.id,
      title: note.title,
      tagCount: note.tags.length,
      x: cx + spread * Math.cos(angle) + (Math.random() - 0.5) * 40,
      y: cy + spread * Math.sin(angle) + (Math.random() - 0.5) * 40,
      vx: 0,
      vy: 0,
      /* Gentle per-node drift angle for floating */
      driftAngle: Math.random() * Math.PI * 2,
      driftSpeed: 0.002 + Math.random() * 0.003,
    };
  });
}


/* ── Graph Component ─────────────────────────────────────────── */
export default function Graph() {
  const notes       = useStore((s) => s.notes);
  const connections  = useStore((s) => s.connections);
  const navigate     = useNavigate();

  const canvasRef       = useRef(null);
  const wrapRef         = useRef(null);
  const nodesRef        = useRef([]);
  const animFrameRef    = useRef(null);
  const hoveredRef      = useRef(null);
  const mouseRef        = useRef({ x: 0, y: 0 });
  const draggingRef     = useRef(null);
  const scaleRef        = useRef(1);
  const panRef          = useRef({ x: 0, y: 0 });
  const isPanningRef    = useRef(false);
  const panStartRef     = useRef({ x: 0, y: 0 });
  const panOffsetRef    = useRef({ x: 0, y: 0 });

  const [tooltip, setTooltip]     = useState({ visible: false, x: 0, y: 0, title: '', tags: 0 });
  const [canvasSize, setCanvasSize] = useState({ w: 800, h: 600 });

  /* ── Initialize / update nodes when notes change ─────────── */
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    setCanvasSize({ w, h });

    /* Preserve existing node positions if just adding/removing */
    const existingMap = new Map(nodesRef.current.map((n) => [n.id, n]));
    const newNodes = notes.map((note, i) => {
      if (existingMap.has(note.id)) {
        const existing = existingMap.get(note.id);
        existing.title = note.title;
        existing.tagCount = note.tags.length;
        return existing;
      }
      /* New node — place in circle */
      const angle  = (i / Math.max(notes.length, 1)) * Math.PI * 2;
      const spread = Math.min(w, h) * 0.25;
      return {
        id: note.id,
        title: note.title,
        tagCount: note.tags.length,
        x: w / 2 + spread * Math.cos(angle) + (Math.random() - 0.5) * 40,
        y: h / 2 + spread * Math.sin(angle) + (Math.random() - 0.5) * 40,
        vx: 0,
        vy: 0,
        driftAngle: Math.random() * Math.PI * 2,
        driftSpeed: 0.002 + Math.random() * 0.003,
      };
    });

    nodesRef.current = newNodes;
  }, [notes]);

  /* ── Resize observer ─────────────────────────────────────── */
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setCanvasSize({ w: width, h: height });
      }
    });
    obs.observe(wrap);
    return () => obs.disconnect();
  }, []);

  /* ── Hit-test: which node is under (mx, my)? ─────────────── */
  const hitTest = useCallback((mx, my) => {
    const scale = scaleRef.current;
    const pan = panRef.current;
    /* Transform mouse coords to world coords */
    const wx = (mx - pan.x) / scale;
    const wy = (my - pan.y) / scale;

    for (let i = nodesRef.current.length - 1; i >= 0; i--) {
      const node = nodesRef.current[i];
      const dx = wx - node.x;
      const dy = wy - node.y;
      if (dx * dx + dy * dy < HIT_RADIUS * HIT_RADIUS) {
        return node;
      }
    }
    return null;
  }, []);

  /* ── Physics step ────────────────────────────────────────── */
  const physicsStep = useCallback(() => {
    const nodes = nodesRef.current;
    const n = nodes.length;
    if (n === 0) return;

    const cw = canvasSize.w;
    const ch = canvasSize.h;
    const cx = cw / 2;
    const cy = ch / 2;

    /* 1. Charge repulsion between all pairs */
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = nodes[i];
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 1) dist = 1;

        const force = REPULSION / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;

        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    /* 2. Spring attraction along connections */
    const nodeMap = new Map(nodes.map((nd) => [nd.id, nd]));
    for (const conn of connections) {
      const a = nodeMap.get(conn.from);
      const b = nodeMap.get(conn.to);
      if (!a || !b) continue;

      let dx = b.x - a.x;
      let dy = b.y - a.y;
      let dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 1) dist = 1;

      const displacement = dist - SPRING_LENGTH;
      const force = SPRING_STRENGTH * displacement;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;

      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    /* 3. Center gravity + drift + apply velocity */
    for (const node of nodes) {
      /* Skip dragged node */
      if (draggingRef.current && draggingRef.current.id === node.id) {
        node.vx = 0;
        node.vy = 0;
        continue;
      }

      /* Center pull */
      node.vx += (cx - node.x) * CENTER_GRAVITY;
      node.vy += (cy - node.y) * CENTER_GRAVITY;

      /* Gentle organic drift */
      node.driftAngle += node.driftSpeed;
      node.vx += Math.cos(node.driftAngle) * DRIFT_FORCE;
      node.vy += Math.sin(node.driftAngle) * DRIFT_FORCE;

      /* Damping */
      node.vx *= DAMPING;
      node.vy *= DAMPING;

      /* Clamp tiny velocities */
      if (Math.abs(node.vx) < MIN_VELOCITY) node.vx = 0;
      if (Math.abs(node.vy) < MIN_VELOCITY) node.vy = 0;

      /* Integrate position */
      node.x += node.vx;
      node.y += node.vy;

      /* Soft boundary — keep nodes within canvas (with padding) */
      const pad = 40;
      if (node.x < pad) { node.x = pad; node.vx *= -0.5; }
      if (node.x > cw - pad) { node.x = cw - pad; node.vx *= -0.5; }
      if (node.y < pad) { node.y = pad; node.vy *= -0.5; }
      if (node.y > ch - pad) { node.y = ch - pad; node.vy *= -0.5; }
    }
  }, [connections, canvasSize]);

  /* ── Render frame ────────────────────────────────────────── */
  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { w, h } = canvasSize;
    const scale = scaleRef.current;
    const pan = panRef.current;
    const nodes = nodesRef.current;
    const hovered = hoveredRef.current;

    /* Clear */
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(scale, scale);

    /* ── Draw edges ─────────────────────────────────────── */
    const nodeMap = new Map(nodes.map((nd) => [nd.id, nd]));
    for (const conn of connections) {
      const a = nodeMap.get(conn.from);
      const b = nodeMap.get(conn.to);
      if (!a || !b) continue;

      const isHighlighted =
        hovered && (hovered.id === a.id || hovered.id === b.id);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = isHighlighted
        ? COLORS.linenMuted
        : COLORS.linenFaint;
      ctx.lineWidth = isHighlighted ? 1.5 : 0.8;
      ctx.stroke();
    }

    /* ── Draw nodes ─────────────────────────────────────── */
    for (const node of nodes) {
      const isHovered = hovered && hovered.id === node.id;
      const radius = isHovered ? NODE_RADIUS + 3 : NODE_RADIUS;

      /* Outer glow */
      ctx.save();
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius + 6, 0, Math.PI * 2);
      ctx.fillStyle = isHovered ? COLORS.glowHover : COLORS.glowSage;
      ctx.shadowColor = isHovered ? COLORS.sageBright : COLORS.sage;
      ctx.shadowBlur = isHovered ? 24 : 14;
      ctx.globalAlpha = isHovered ? 0.6 : 0.3;
      ctx.fill();
      ctx.restore();

      /* Core circle */
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(
        node.x - radius * 0.3,
        node.y - radius * 0.3,
        radius * 0.1,
        node.x,
        node.y,
        radius
      );
      grad.addColorStop(0, isHovered ? COLORS.sageBright : COLORS.sageLight);
      grad.addColorStop(1, COLORS.sage);
      ctx.fillStyle = grad;
      ctx.fill();

      /* Thin ring */
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius + 1, 0, Math.PI * 2);
      ctx.strokeStyle = isHovered
        ? 'rgba(245, 235, 210, 0.50)'
        : 'rgba(245, 235, 210, 0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();

      /* Label */
      ctx.save();
      ctx.font = `${isHovered ? '500' : '400'} 11px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = isHovered ? COLORS.linen : COLORS.linenMuted;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 4;

      /* Truncate long titles */
      let label = node.title;
      if (label.length > 22) label = label.slice(0, 20) + '…';
      ctx.fillText(label, node.x, node.y + radius + 8);
      ctx.restore();
    }

    ctx.restore();
  }, [connections, canvasSize]);

  /* ── Animation loop ──────────────────────────────────────── */
  useEffect(() => {
    const loop = () => {
      physicsStep();
      renderFrame();
      animFrameRef.current = requestAnimationFrame(loop);
    };
    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [physicsStep, renderFrame]);

  /* ── Mouse events ────────────────────────────────────────── */
  const handleMouseMove = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    mouseRef.current = { x: mx, y: my };

    /* Dragging a node */
    if (draggingRef.current) {
      const scale = scaleRef.current;
      const pan = panRef.current;
      draggingRef.current.x = (mx - pan.x) / scale;
      draggingRef.current.y = (my - pan.y) / scale;
      return;
    }

    /* Panning */
    if (isPanningRef.current) {
      panRef.current = {
        x: panOffsetRef.current.x + (mx - panStartRef.current.x),
        y: panOffsetRef.current.y + (my - panStartRef.current.y),
      };
      return;
    }

    /* Hover detection */
    const hit = hitTest(mx, my);
    hoveredRef.current = hit;

    if (hit) {
      setTooltip({
        visible: true,
        x: mx,
        y: my,
        title: hit.title,
        tags: hit.tagCount,
      });
    } else {
      setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    }
  }, [hitTest]);

  const handleMouseDown = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const hit = hitTest(mx, my);
    if (hit) {
      draggingRef.current = hit;
    } else {
      /* Start panning */
      isPanningRef.current = true;
      panStartRef.current = { x: mx, y: my };
      panOffsetRef.current = { ...panRef.current };
    }
  }, [hitTest]);

  const handleMouseUp = useCallback(() => {
    draggingRef.current = null;
    isPanningRef.current = false;
  }, []);

  const handleClick = useCallback((e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    /* Only navigate if we didn't drag */
    if (!isPanningRef.current) {
      const hit = hitTest(mx, my);
      if (hit) {
        navigate(`/editor/${hit.id}`);
      }
    }
  }, [hitTest, navigate]);

  /* ── Scroll zoom ─────────────────────────────────────────── */
  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.92 : 1.08;
    const newScale = Math.min(Math.max(scaleRef.current * delta, 0.3), 3);

    /* Zoom toward mouse position */
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const ratio = newScale / scaleRef.current;
    panRef.current = {
      x: mx - ratio * (mx - panRef.current.x),
      y: my - ratio * (my - panRef.current.y),
    };
    scaleRef.current = newScale;
  }, []);

  /* ── Zoom controls ───────────────────────────────────────── */
  const zoomIn = () => {
    const newScale = Math.min(scaleRef.current * 1.2, 3);
    scaleRef.current = newScale;
  };

  const zoomOut = () => {
    const newScale = Math.max(scaleRef.current * 0.8, 0.3);
    scaleRef.current = newScale;
  };

  const resetView = () => {
    scaleRef.current = 1;
    panRef.current = { x: 0, y: 0 };
  };

  return (
    <div className="graph-page" id="graph-page">

      {/* ── Header ────────────────────────────────────────── */}
      <div className="graph__header">
        <div className="graph__title-group">
          <h2 className="graph__title">Root Graph</h2>
          <div className="graph__stats">
            <span className="graph__stat">
              <span className="graph__stat-dot graph__stat-dot--node" />
              {notes.length} node{notes.length !== 1 ? 's' : ''}
            </span>
            <span className="graph__stat">
              <span className="graph__stat-dot graph__stat-dot--edge" />
              {connections.length} root{connections.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        <div className="graph__controls">
          <button
            className="graph__control-btn"
            onClick={zoomIn}
            aria-label="Zoom in"
            id="graph-zoom-in"
          >
            +
          </button>
          <button
            className="graph__control-btn"
            onClick={zoomOut}
            aria-label="Zoom out"
            id="graph-zoom-out"
          >
            −
          </button>
          <button
            className="graph__control-btn"
            onClick={resetView}
            aria-label="Reset view"
            id="graph-reset-view"
          >
            ⟲
          </button>
        </div>
      </div>

      {/* ── Canvas ────────────────────────────────────────── */}
      <div className="graph__canvas-wrap" ref={wrapRef} id="graph-canvas-container">
        <canvas
          ref={canvasRef}
          className="graph__canvas"
          width={canvasSize.w}
          height={canvasSize.h}
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={handleClick}
          onWheel={handleWheel}
        />

        {/* Tooltip */}
        <div
          className={`graph__tooltip ${tooltip.visible ? 'visible' : ''}`}
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="graph__tooltip-title">{tooltip.title}</div>
          <div className="graph__tooltip-meta">
            {tooltip.tags} tag{tooltip.tags !== 1 ? 's' : ''} · Click to edit
          </div>
        </div>

        {/* Empty state */}
        {notes.length === 0 && (
          <div className="graph__empty">
            <img
              src="/Extras/graph.svg"
              alt=""
              className="graph__empty-icon"
            />
            <p className="graph__empty-text">No roots to visualize</p>
            <p className="graph__empty-sub">Plant some seeds first to grow your knowledge graph</p>
          </div>
        )}

        {/* Legend */}
        {notes.length > 0 && (
          <div className="graph__legend">
            <div className="graph__legend-item">
              <span className="graph__legend-swatch graph__legend-swatch--node" />
              <span>Seed (note)</span>
            </div>
            <div className="graph__legend-item">
              <span className="graph__legend-swatch graph__legend-swatch--edge" />
              <span>Root (connection)</span>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
