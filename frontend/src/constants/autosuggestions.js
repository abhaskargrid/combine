export const COMMON_ACTION_SUGGESTIONS = [
  'add',
  'create',
  'connect',
  'configure',
  'delete',
  'edit',
  'explain',
  'export',
  'generate',
  'import',
  'insert',
  'inspect',
  'link',
  'monitor',
  'optimize',
  'pause',
  'remove',
  'reset',
  'resume',
  'run',
  'show',
  'start',
  'stop',
  'set',
  'update',
  'analyze',
  'compare',
  'describe',
  'simulate',
];

export const COMMON_CHAT_PHRASES = [
  'Build a model',
  'Create a new line',
  'Connect Source to Buffer',
  'Connect Conveyor to Station',
  'Add a Worker',
  'Add a Robot',
  'Add a QueueFile',
  'Set shift calendar',
  'Assign a resource pool',
  'Run the simulation',
  'Explain the results',
  'Show throughput chart',
  'Find bottlenecks',
  'Analyze utilization',
  'Optimize cycle time',
  'Inspect network objects',
  'Compare scenarios',
  'Export the report',
  'Reset the model',
];

export const PLANT_SIMULATION_TERMS = [
  'Source',
  'Drain',
  'Buffer',
  'SingleProc',
  'ParallelProc',
  'Assembly',
  'Dismantle',
  'Conveyor',
  'Line',
  'Station',
  'Turntable',
  'Transporter',
  'Track',
  'Worker',
  'Robot',
  'Shift Calendar',
  'Method',
  'Variable',
  'DataTable',
  'QueueFile',
  'CardFile',
  'EventController',
  'Sensor',
  'Frame',
  'Class Library',
  'MU (Moving Unit)',
  'Broker',
  'Interface',
  'Chart',
  'Sankey Diagram',
  'Gantt Chart',
  'Experiment Manager',
  'Optimizer',
  'Bottleneck Analyzer',
  '3D Object',
  'Resource Pool',
  'Workplace',
  'Exit Strategy',
  'Entrance Control',
  'Flow Control',
  'Network Objects',
];

export const AUTOSUGGESTIONS = [
  ...COMMON_ACTION_SUGGESTIONS,
  ...COMMON_CHAT_PHRASES,
  ...PLANT_SIMULATION_TERMS,
];

export const DEFAULT_AUTOSUGGESTIONS = COMMON_CHAT_PHRASES.slice(0, 8);

export function normalizeAutosuggestion(value) {
  return value.trim().toLowerCase();
}

export function getSuggestionMatches(input) {
  const query = normalizeAutosuggestion(input);

  if (!query) {
    return DEFAULT_AUTOSUGGESTIONS;
  }

  const lastToken = query.split(/\s+/).pop() || query;

  return AUTOSUGGESTIONS.filter((suggestion) => {
    const normalizedSuggestion = suggestion.toLowerCase();
    const suggestionTokens = normalizedSuggestion.split(/\s+/);

    return (
      normalizedSuggestion.startsWith(query) ||
      normalizedSuggestion.includes(query) ||
      suggestionTokens.some((token) => token.startsWith(lastToken))
    );
  }).slice(0, 8);
}

export function getSuggestionTone(text) {
  if (PLANT_SIMULATION_TERMS.includes(text)) {
    return 'domain';
  }

  if (COMMON_ACTION_SUGGESTIONS.includes(text.toLowerCase())) {
    return 'action';
  }

  return 'phrase';
}
