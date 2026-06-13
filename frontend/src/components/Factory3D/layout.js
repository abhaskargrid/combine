/**
 * Computes X, Y, Z coordinates for nodes dynamically.
 * X: Layer index based on longest topological path (flow direction).
 * Z: Stacked rows centered around Z=0 for parallel nodes in the same layer.
 * Y: Machine base height (ground level offset).
 */
export function compute3DLayout(nodes, relationships) {
  const nameSet = new Set(nodes.map((n) => n.name));
  const inEdges = new Map();
  const outEdges = new Map();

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

  // Kahn's BFS topological sort for layer assignment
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
      const allPredsDone = Array.from(inEdges.get(succ)).every((p) => layer.has(p));
      if (allPredsDone && !queue.includes(succ)) {
        queue.push(succ);
      }
    }
  }

  // Fallback for disconnected nodes
  for (const n of nodes) {
    if (!layer.has(n.name)) layer.set(n.name, 0);
  }

  // Group nodes by layer
  const byLayer = new Map();
  for (const n of nodes) {
    const l = layer.get(n.name);
    if (!byLayer.has(l)) byLayer.set(l, []);
    byLayer.get(l).push(n.name);
  }

  const positions = new Map();
  const sortedLayers = Array.from(byLayer.keys()).sort((a, b) => a - b);

  // Spacing configs (in meters/units)
  const SPACING_X = 6;  // distance between stations in the main flow
  const SPACING_Z = 4.5; // distance between parallel lines/stations
  const GROUND_Y = 0.5;  // pivot point height above ground plane

  for (const l of sortedLayers) {
    const colNodes = byLayer.get(l);
    const count = colNodes.length;
    const x = l * SPACING_X;

    colNodes.forEach((name, i) => {
      // Center parallel stations around Z = 0
      const z = (i - (count - 1) / 2) * SPACING_Z;
      positions.set(name, {
        name,
        x,
        y: GROUND_Y,
        z,
      });
    });
  }

  return positions;
}
