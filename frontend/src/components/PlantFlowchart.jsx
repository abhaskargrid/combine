/**
 * PlantFlowchart.jsx
 *
 * Renders a directed flowchart from a plant model JSON (nodes + relationships).
 * Layout: topological-sort → layer assignment → column balancing → SVG rendering.
 * No external graph library required.
 */

import React, { useMemo, useState, useCallback, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

// ─── Visual constants ─────────────────────────────────────────────────────────

const NODE_W = 140;
const NODE_H = 52;
const H_GAP = 65;   // horizontal gap between columns
const V_GAP = 100;   // vertical gap between nodes in same column
const PAD_X = 40;
const PAD_Y = 40;

// Node type → visual style mapping (Single Responsibility)
const NODE_STYLES = {
  dark: {
    Source: {
      fill: '#1e3a5f',
      stroke: '#3b82f6',
      textColor: '#93c5fd',
      badge: 'SRC',
      badgeColor: '#3b82f6',
      shape: 'rounded',
    },
    Sink: {
      fill: '#1f2d1f',
      stroke: '#22c55e',
      textColor: '#86efac',
      badge: 'SNK',
      badgeColor: '#22c55e',
      shape: 'rounded',
    },
    Buffer: {
      fill: '#2d1f3d',
      stroke: '#8b5cf6',
      textColor: '#c4b5fd',
      badge: 'BUF',
      badgeColor: '#8b5cf6',
      shape: 'diamond',
    },
    Station: {
      fill: '#1f2937',
      stroke: '#f59e0b',
      textColor: '#fcd34d',
      badge: 'STN',
      badgeColor: '#f59e0b',
      shape: 'rounded',
    },
    default: {
      fill: '#1f2937',
      stroke: '#6b7280',
      textColor: '#d1d5db',
      badge: '?',
      badgeColor: '#6b7280',
      shape: 'rounded',
    },
  },
  light: {
    Source: {
      fill: '#eff6ff',
      stroke: '#3b82f6',
      textColor: '#1e3a8a',
      badge: 'SRC',
      badgeColor: '#3b82f6',
      shape: 'rounded',
    },
    Sink: {
      fill: '#f0fdf4',
      stroke: '#22c55e',
      textColor: '#14532d',
      badge: 'SNK',
      badgeColor: '#22c55e',
      shape: 'rounded',
    },
    Buffer: {
      fill: '#f5f3ff',
      stroke: '#8b5cf6',
      textColor: '#581c87',
      badge: 'BUF',
      badgeColor: '#8b5cf6',
      shape: 'diamond',
    },
    Station: {
      fill: '#fffbeb',
      stroke: '#f59e0b',
      textColor: '#78350f',
      badge: 'STN',
      badgeColor: '#f59e0b',
      shape: 'rounded',
    },
    default: {
      fill: '#f9fafb',
      stroke: '#9ca3af',
      textColor: '#374151',
      badge: '?',
      badgeColor: '#9ca3af',
      shape: 'rounded',
    },
  }
};

function getStyle(label, theme = 'dark') {
  const styles = NODE_STYLES[theme] || NODE_STYLES.dark;
  return styles[label] || styles.default;
}

// ─── Layout engine ────────────────────────────────────────────────────────────

/**
 * Assigns a 0-based layer (column) to every node via longest-path layering.
 * Returns Map<nodeName, layerIndex>.
 */
function assignLayers(nodes, relationships) {
  const nameSet = new Set(nodes.map((n) => n.name));
  const inEdges = new Map();   // name → Set of predecessors
  const outEdges = new Map();  // name → Set of successors

  for (const n of nodes) {
    inEdges.set(n.name, new Set());
    outEdges.set(n.name, new Set());
  }

  for (const rel of relationships) {
    if (nameSet.has(rel.from) && nameSet.has(rel.to)) {
      outEdges.get(rel.from).add(rel.to);
      inEdges.get(rel.to).add(rel.from);
    }
  }

  // Kahn's BFS topological sort
  const layer = new Map();
  const queue = [];

  for (const n of nodes) {
    if (inEdges.get(n.name).size === 0) {
      layer.set(n.name, 0);
      queue.push(n.name);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const curLayer = layer.get(cur);
    for (const succ of outEdges.get(cur)) {
      const proposed = curLayer + 1;
      if (!layer.has(succ) || layer.get(succ) < proposed) {
        layer.set(succ, proposed);
      }
      // Only enqueue once all predecessors are settled
      const allPredsDone = [...inEdges.get(succ)].every((p) => layer.has(p));
      if (allPredsDone && !queue.includes(succ)) {
        queue.push(succ);
      }
    }
  }

  // Fallback for any node not yet assigned (disconnected)
  for (const n of nodes) {
    if (!layer.has(n.name)) layer.set(n.name, 0);
  }

  return layer;
}

/**
 * Given layers, compute (x, y) pixel positions for each node.
 * Returns Map<nodeName, {x, y}>.
 */
function computePositions(nodes, layerMap) {
  // Group nodes by layer
  const byLayer = new Map();
  for (const n of nodes) {
    const l = layerMap.get(n.name);
    if (!byLayer.has(l)) byLayer.set(l, []);
    byLayer.get(l).push(n.name);
  }

  const maxNodesInLayer = Math.max(...[...byLayer.values()].map((v) => v.length));
  const totalHeight = (col) => {
    const count = (byLayer.get(col) || []).length;
    return count * NODE_H + (count - 1) * V_GAP;
  };

  const positions = new Map();
  const sortedLayers = [...byLayer.keys()].sort((a, b) => a - b);

  for (const l of sortedLayers) {
    const colNodes = byLayer.get(l);
    const colH = totalHeight(l);
    const maxH = maxNodesInLayer * NODE_H + (maxNodesInLayer - 1) * V_GAP;
    const startY = PAD_Y + (maxH - colH) / 2;
    const x = PAD_X + l * (NODE_W + H_GAP);

    colNodes.forEach((name, i) => {
      const y = startY + i * (NODE_H + V_GAP);
      positions.set(name, { x, y });
    });
  }

  return positions;
}

// ─── SVG sub-components ───────────────────────────────────────────────────────

function NodeShape({ x, y, style, name, label, isHovered }) {
  const w = NODE_W;
  const h = NODE_H;
  const glowOpacity = isHovered ? 0.35 : 0;

  // Wrap long names
  const display = name.length > 18 ? name.replace(/_/g, '_\u200B') : name;

  return (
    <g transform={`translate(${x}, ${y})`} style={{ cursor: 'pointer' }}>
      {/* Glow */}
      <rect
        x={-4} y={-4} width={w + 8} height={h + 8}
        rx={10}
        fill={style.stroke}
        opacity={glowOpacity}
        style={{ transition: 'opacity 0.2s' }}
      />
      {/* Body */}
      <rect
        x={0} y={0} width={w} height={h}
        rx={8}
        fill={style.fill}
        stroke={style.stroke}
        strokeWidth={isHovered ? 2 : 1.5}
        style={{ transition: 'stroke-width 0.15s' }}
      />
      {/* Badge strip */}
      <rect x={0} y={0} width={36} height={h} rx={8} fill={style.stroke} opacity={0.18} />
      <rect x={27} y={0} width={9} height={h} fill={style.fill} />
      <text
        x={13} y={h / 2 + 1}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={8}
        fontWeight="700"
        letterSpacing="0.08em"
        fill={style.badgeColor}
        style={{ userSelect: 'none' }}
      >
        {style.badge}
      </text>

      {/* Node name */}
      <foreignObject x={40} y={4} width={w - 46} height={h - 8}>
        <div
          xmlns="http://www.w3.org/1999/xhtml"
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden',
          }}
        >
          <span style={{
            fontSize: '10px',
            fontWeight: '600',
            color: style.textColor,
            lineHeight: '1.2',
            wordBreak: 'break-all',
            userSelect: 'none',
          }}>
            {name}
          </span>
        </div>
      </foreignObject>

      {/* Label subtitle */}
      <text
        x={w - 6} y={h - 5}
        textAnchor="end"
        fontSize={7}
        fill={style.stroke}
        opacity={0.6}
        style={{ userSelect: 'none' }}
      >
        {label}
      </text>
    </g>
  );
}

function EdgeArrow({ x1, y1, x2, y2, isHighlighted }) {
  // Bezier curve between node right-edge midpoint → node left-edge midpoint
  const mx = (x1 + x2) / 2;
  const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
  return (
    <g>
      <defs>
        <marker
          id={`arrow-${isHighlighted ? 'hl' : 'def'}`}
          markerWidth="8" markerHeight="8"
          refX="6" refY="3"
          orient="auto"
        >
          <path
            d="M0,0 L0,6 L8,3 z"
            fill={isHighlighted ? '#a78bfa' : '#4b5563'}
          />
        </marker>
      </defs>
      <path
        d={d}
        fill="none"
        stroke={isHighlighted ? '#8b5cf6' : '#374151'}
        strokeWidth={isHighlighted ? 2 : 1.5}
        strokeDasharray={isHighlighted ? 'none' : 'none'}
        markerEnd={`url(#arrow-${isHighlighted ? 'hl' : 'def'})`}
        style={{ transition: 'stroke 0.2s, stroke-width 0.2s' }}
      />
    </g>
  );
}

// ─── Legend ───────────────────────────────────────────────────────────────────

function Legend({ theme = 'dark' }) {
  const styles = NODE_STYLES[theme] || NODE_STYLES.dark;
  const items = [
    { label: 'Source', style: styles.Source },
    { label: 'Station', style: styles.Station },
    { label: 'Buffer', style: styles.Buffer },
    { label: 'Sink', style: styles.Sink },
  ];
  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '12px 16px',
      padding: '10px 16px',
      background: theme === 'dark' ? 'rgba(19, 23, 34, 0.2)' : 'rgba(249, 250, 251, 0.3)',
      borderTop: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
      borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px',
      transition: 'all 0.3s ease-in-out',
    }}>
      {items.map(({ label, style }) => (
        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{
            width: 12, height: 12, borderRadius: 3,
            background: style.fill, border: `1.5px solid ${style.stroke}`,
            transition: 'background-color 0.3s, border-color 0.3s',
          }} />
          <span style={{ fontSize: 11, color: theme === 'dark' ? '#9ca3af' : '#4b5563' }}>{label}</span>
        </div>
      ))}
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <svg width="24" height="10">
          <line x1="0" y1="5" x2="18" y2="5" stroke={theme === 'dark' ? '#4b5563' : '#9ca3af'} strokeWidth="1.5" />
          <polygon points="16,2 24,5 16,8" fill={theme === 'dark' ? '#4b5563' : '#9ca3af'} />
        </svg>
        <span style={{ fontSize: 11, color: theme === 'dark' ? '#9ca3af' : '#4b5563' }}>CONNECTED_TO</span>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * PlantFlowchart
 * @param {{ plantModel: { nodes: Array, relationships: Array } }} props
 */
const ZOOM_STEP = 0.15;
const ZOOM_MIN = 0.3;
const ZOOM_MAX = 3.0;

export default function PlantFlowchart({ plantModel }) {
  const [hoveredNode, setHoveredNode] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [zoomInput, setZoomInput] = useState('100');
  const { theme } = useTheme();

  const scrollRef  = useRef(null);   // ref to the scroll container
  const svgDimsRef = useRef({ w: 0, h: 0 });  // always-fresh SVG dimensions

  // Keep input in sync whenever zoom changes via buttons.
  // Also scrolls the container so the model's true center stays centered.
  const applyZoom = useCallback((val) => {
    const clamped = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, val));
    const rounded = Math.round(clamped * 100) / 100;
    setZoom(rounded);
    setZoomInput(String(Math.round(rounded * 100)));

    // After React re-renders and the browser paints, re-center the scroll
    // so the geometric center of the SVG model stays at the viewport center.
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (!el) return;
      const { w: sw, h: sh } = svgDimsRef.current;
      // The sizer div is Math.max(sw, sw*rounded) wide (flex-centered).
      // The model center sits exactly at sizer_width / 2 in scroll space.
      const sizerW = Math.max(sw, sw * rounded);
      const sizerH = Math.max(sh, sh * rounded);
      el.scrollLeft = Math.max(0, sizerW / 2 - el.clientWidth  / 2);
      el.scrollTop  = Math.max(0, sizerH / 2 - el.clientHeight / 2);
    });
  }, []);

  const zoomIn    = useCallback(() => applyZoom(zoom + ZOOM_STEP), [zoom, applyZoom]);
  const zoomOut   = useCallback(() => applyZoom(zoom - ZOOM_STEP), [zoom, applyZoom]);
  const zoomReset = useCallback(() => applyZoom(1), [applyZoom]);

  const commitInput = useCallback(() => {
    const parsed = parseFloat(zoomInput);
    if (!isNaN(parsed) && parsed > 0) {
      applyZoom(parsed / 100);
    } else {
      // revert to current zoom
      setZoomInput(String(Math.round(zoom * 100)));
    }
  }, [zoomInput, zoom, applyZoom]);

  const { positions, layerMap, svgWidth, svgHeight } = useMemo(() => {
    const { nodes, relationships } = plantModel;
    const lm = assignLayers(nodes, relationships);
    const pos = computePositions(nodes, lm);

    const maxX = Math.max(...[...pos.values()].map((p) => p.x)) + NODE_W + PAD_X;
    const maxY = Math.max(...[...pos.values()].map((p) => p.y)) + NODE_H + PAD_Y;

    return { positions: pos, layerMap: lm, svgWidth: maxX, svgHeight: maxY };
  }, [plantModel]);

  // Keep dims ref fresh every render (no stale closure inside applyZoom)
  svgDimsRef.current = { w: svgWidth, h: svgHeight };

  const { nodes, relationships } = plantModel;

  // Which nodes are connected to the hovered node?
  const connectedNames = useMemo(() => {
    if (!hoveredNode) return new Set();
    const s = new Set();
    for (const rel of relationships) {
      if (rel.from === hoveredNode) s.add(rel.to);
      if (rel.to === hoveredNode) s.add(rel.from);
    }
    return s;
  }, [hoveredNode, relationships]);

  return (
    <div style={{
      background: theme === 'dark' ? 'rgba(19, 23, 34, 0.35)' : 'rgba(255, 255, 255, 0.65)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      borderRadius: '16px',
      border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      transition: 'all 0.3s ease-in-out',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px',
        borderBottom: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        background: theme === 'dark' ? 'rgba(19, 23, 34, 0.2)' : 'rgba(249, 250, 251, 0.3)',
        transition: 'all 0.3s ease-in-out',
      }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 700, color: theme === 'dark' ? '#f9fafb' : '#111827' }}>Plant Model Graph</span>
          <span style={{ fontSize: 11, color: '#6b7280', marginLeft: 10 }}>
            {nodes.length} nodes · {relationships.length} connections
          </span>
        </div>

        {/* Zoom controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Zoom Out button */}
          <button
            onClick={zoomOut}
            disabled={zoom <= ZOOM_MIN}
            title="Zoom out (−15%)"
            style={{
              width: 26, height: 26, borderRadius: 6,
              background: theme === 'dark' ? 'rgba(31, 41, 55, 0.5)' : 'rgba(243, 244, 246, 0.6)',
              border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgba(0, 0, 0, 0.15)',
              color: zoom <= ZOOM_MIN ? (theme === 'dark' ? '#4b5563' : '#9ca3af') : (theme === 'dark' ? '#d1d5db' : '#374151'),
              fontSize: 15, lineHeight: 1,
              cursor: zoom <= ZOOM_MIN ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
          >−</button>

          {/* Editable percentage input */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input
              type="text"
              value={zoomInput}
              onChange={(e) => setZoomInput(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={commitInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { e.target.blur(); }
                if (e.key === 'Escape') {
                  setZoomInput(String(Math.round(zoom * 100)));
                  e.target.blur();
                }
              }}
              title="Type a zoom % and press Enter"
              style={{
                width: 52, height: 26, borderRadius: 6,
                background: theme === 'dark' ? 'rgba(9, 13, 22, 0.4)' : 'rgba(255, 255, 255, 0.5)',
                border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgba(0, 0, 0, 0.15)',
                color: theme === 'dark' ? '#e5e7eb' : '#111827',
                fontSize: 11, fontWeight: 600,
                textAlign: 'right', paddingRight: 18, paddingLeft: 4,
                outline: 'none', cursor: 'text',
                letterSpacing: '0.02em',
                transition: 'all 0.15s ease',
              }}
              onFocus={(e) => { e.target.style.borderColor = '#8b5cf6'; e.target.select(); }}
            />
            <span style={{
              position: 'absolute', right: 6,
              fontSize: 10, color: '#6b7280',
              pointerEvents: 'none', userSelect: 'none',
            }}>%</span>
          </div>

          {/* Reset to 100% */}
          <button
            onClick={zoomReset}
            title="Reset to 100%"
            style={{
              width: 26, height: 26, borderRadius: 6,
              background: zoom === 1 ? (theme === 'dark' ? 'rgba(26, 16, 51, 0.6)' : 'rgba(243, 232, 255, 0.7)') : (theme === 'dark' ? 'rgba(31, 41, 55, 0.5)' : 'rgba(243, 244, 246, 0.6)'),
              border: `1px solid ${zoom === 1 ? '#8b5cf6' : (theme === 'dark' ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)')}`,
              color: '#8b5cf6',
              fontSize: 10, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, letterSpacing: '-0.05em',
              transition: 'background 0.15s, border-color 0.15s',
            }}
          >1:1</button>

          {/* Zoom In button */}
          <button
            onClick={zoomIn}
            disabled={zoom >= ZOOM_MAX}
            title="Zoom in (+15%)"
            style={{
              width: 26, height: 26, borderRadius: 6,
              background: theme === 'dark' ? 'rgba(31, 41, 55, 0.5)' : 'rgba(243, 244, 246, 0.6)',
              border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid rgba(0, 0, 0, 0.15)',
              color: zoom >= ZOOM_MAX ? (theme === 'dark' ? '#4b5563' : '#9ca3af') : (theme === 'dark' ? '#d1d5db' : '#374151'),
              fontSize: 15, lineHeight: 1,
              cursor: zoom >= ZOOM_MAX ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
          >+</button>
        </div>


      </div>

      {/* SVG Canvas
           Strategy: keep the outer container always at a fixed scroll area
           (max of natural size and scaled size) so layout never reflows.
           Only the CSS transform animates → perfectly smooth, no pop.
           transform-origin: center center keeps the graph centered at all zoom levels. */}
      <div ref={scrollRef} style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 420 }}>
        {/* Scroll-area sizer: grows when zoomed in so scrollbars appear correctly;
            never shrinks below natural size so centering stays correct when zoomed out. */}
        <div style={{
          width:  Math.max(svgWidth,  svgWidth  * zoom),
          height: Math.max(svgHeight, svgHeight * zoom),
          minWidth:  '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          {/* Scale wrapper — only the transform changes, layout is stable */}
          <div style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
            transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            width: svgWidth,
            height: svgHeight,
            flexShrink: 0,
          }}>
            <svg
              width={svgWidth}
              height={svgHeight}
              style={{ display: 'block', background: theme === 'dark' ? 'rgba(11, 12, 16, 0.15)' : 'rgba(255, 255, 255, 0.2)', transition: 'background-color 0.3s' }}
            >
              {/* Defs: reusable arrow markers */}
              <defs>
                <marker id="arrow-def" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L8,3 z" fill="#4b5563" />
                </marker>
                <marker id="arrow-light-def" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L8,3 z" fill="#9ca3af" />
                </marker>
                <marker id="arrow-hl" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L8,3 z" fill="#a78bfa" />
                </marker>
              </defs>

              {/* Grid dots */}
              {Array.from({ length: Math.ceil(svgHeight / 24) }, (_, row) =>
                Array.from({ length: Math.ceil(svgWidth / 24) }, (_, col) => (
                  <circle
                    key={`${row}-${col}`}
                    cx={col * 24 + 12}
                    cy={row * 24 + 12}
                    r={1.5}
                    fill={theme === 'dark' ? '#374151' : '#d1d5db'}
                  />
                ))
              )}

              {/* Edges */}
              {relationships.map((rel, i) => {
                const fromPos = positions.get(rel.from);
                const toPos = positions.get(rel.to);
                if (!fromPos || !toPos) return null;

                const isHighlighted =
                  hoveredNode === rel.from ||
                  hoveredNode === rel.to;

                // Connect: right-center of source → left-center of target
                const x1 = fromPos.x + NODE_W;
                const y1 = fromPos.y + NODE_H / 2;
                const x2 = toPos.x;
                const y2 = toPos.y + NODE_H / 2;

                const mx = (x1 + x2) / 2;
                const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;

                return (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    stroke={isHighlighted ? '#8b5cf6' : (theme === 'dark' ? '#2d3748' : '#cbd5e1')}
                    strokeWidth={isHighlighted ? 2 : 1.5}
                    markerEnd={`url(#arrow-${isHighlighted ? 'hl' : (theme === 'dark' ? 'def' : 'light-def')})`}
                    style={{ transition: 'stroke 0.2s, stroke-width 0.2s' }}
                  />
                );
              })}

              {/* Nodes */}
              {nodes.map((node) => {
                const pos = positions.get(node.name);
                if (!pos) return null;
                const style = getStyle(node.label, theme);
                const isHovered = hoveredNode === node.name;

                return (
                  <g
                    key={node.name}
                    onMouseEnter={() => setHoveredNode(node.name)}
                    onMouseLeave={() => setHoveredNode(null)}
                  >
                    <NodeShape
                      x={pos.x}
                      y={pos.y}
                      style={style}
                      name={node.name}
                      label={node.label}
                      isHovered={isHovered}
                    />
                  </g>
                );
              })}
            </svg>
          </div>   {/* end: scale wrapper */}
        </div>   {/* end: space-reserving flex */}
      </div>   {/* end: scroll container */}


      {/* Tooltip panel for hovered node metadata */}
      {hoveredNode && (() => {
        const node = nodes.find((n) => n.name === hoveredNode);
        if (!node) return null;
        const style = getStyle(node.label, theme);
        const meta = Object.entries(node).filter(([k]) => !['name', 'label'].includes(k));
        return (
          <div style={{
            padding: '8px 16px',
            background: theme === 'dark' ? 'rgba(19, 21, 26, 0.25)' : 'rgba(249, 250, 251, 0.35)',
            borderTop: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            transition: 'all 0.3s ease-in-out',
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: style.textColor }}>
              {node.name}
            </span>
            <span style={{
              fontSize: 10, color: style.badgeColor,
              background: style.fill, border: `1px solid ${style.stroke}`,
              borderRadius: 4, padding: '1px 6px',
            }}>
              {node.label}
            </span>
            {meta.map(([k, v]) => (
              <span key={k} style={{ fontSize: 10, color: theme === 'dark' ? '#9ca3af' : '#4b5563' }}>
                <span style={{ color: theme === 'dark' ? '#6b7280' : '#9ca3af' }}>{k}: </span>
                <span style={{ color: theme === 'dark' ? '#e5e7eb' : '#1f2937' }}>{String(v)}</span>
              </span>
            ))}
            {meta.length === 0 && (
              <span style={{ fontSize: 10, color: theme === 'dark' ? '#4b5563' : '#9ca3af' }}>No additional properties</span>
            )}
          </div>
        );
      })()}

      <Legend theme={theme} />
    </div>
  );
}
