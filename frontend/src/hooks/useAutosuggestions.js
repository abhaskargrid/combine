import { useMemo } from 'react';

import { DEFAULT_AUTOSUGGESTIONS, getSuggestionMatches, getSuggestionTone } from '../constants/autosuggestions';

export function useAutosuggestions(input) {
  const suggestions = useMemo(() => getSuggestionMatches(input), [input]);

  return {
    suggestions,
    hasSuggestions: suggestions.length > 0,
    defaultSuggestions: DEFAULT_AUTOSUGGESTIONS,
    getSuggestionTone,
  };
}
