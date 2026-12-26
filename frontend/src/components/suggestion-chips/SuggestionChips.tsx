import './suggestion-chips.scss';
import { Box, Chip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { textKey } from '../../utils/string';
import { narrowSuggestions } from '../../utils/suggestions';

interface SuggestionChipsProps {
  about: string;
  suggestions: string[];
  value: string;
  onChoose: (suggestion: string) => void;
}

/** Suggestions for the text field above them. They narrow while the user types, so that a tap never replaces a text of their own. */
const SuggestionChips = ({ about, suggestions, value, onChoose }: SuggestionChipsProps) => {
  const { t } = useTranslation();
  const shown = narrowSuggestions(suggestions, value);

  if (shown.length === 0) {
    return null;
  }

  return (
    <Box className="suggestion-chips" role="group" aria-label={t('SUGGESTIONS_FOR', { name: about })}>
      {shown.map((suggestion) => {
        const isChosen = textKey(suggestion) === textKey(value);
        return (
          <Chip
            key={suggestion}
            label={suggestion}
            size="small"
            variant="outlined"
            onClick={() => onChoose(suggestion)}
            aria-pressed={isChosen}
            className={`suggestion-chip ${isChosen ? 'chosen' : ''}`}
          />
        );
      })}
    </Box>
  );
};

export default SuggestionChips;
