import { useEffect, useRef, useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { useDelayedCall } from '../../../hooks/useDelayedCall';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Search text that is passed on when the typing pauses, and that follows the value when it changes elsewhere. */
const SearchField = ({ value, onChange }: SearchFieldProps) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const sentValue = useRef(value);
  const { schedule, cancel } = useDelayedCall();

  useEffect(() => {
    if (value !== sentValue.current) {
      cancel();
      sentValue.current = value;
      setDraft(value);
    }
  }, [value, cancel]);

  const type = (text: string, delay?: number) => {
    setDraft(text);
    schedule(() => {
      sentValue.current = text.trim();
      onChange(sentValue.current);
    }, delay);
  };

  const clear = () => {
    type('', 0);
    inputRef.current?.focus();
  };

  return (
    <TextField
      value={draft}
      onChange={(event) => type(event.target.value)}
      placeholder={t('SEARCH_CATEGORIES_PLACEHOLDER')}
      size="small"
      fullWidth
      inputRef={inputRef}
      className="search-field"
      slotProps={{
        htmlInput: { 'aria-label': t('SEARCH_CATEGORIES'), enterKeyHint: 'search', autoComplete: 'off' },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <FontAwesomeIcon icon={faSearch} className="search-icon" />
            </InputAdornment>
          ),
          endAdornment: draft ? (
            <InputAdornment position="end">
              <IconButton size="small" edge="end" onClick={clear} aria-label={t('CLEAR_SEARCH')}>
                <FontAwesomeIcon icon={faXmark} />
              </IconButton>
            </InputAdornment>
          ) : null,
        },
      }}
    />
  );
};

export default SearchField;
