import { Autocomplete, InputAdornment, TextField } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationDot } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { usePlaces } from '../../../services/placeService';
import { textKey } from '../../../utils/string';
import { mergeTexts } from '../../../utils/suggestions';

interface PlaceFilterProps {
  value: string;
  onChange: (place: string) => void;
}

/** Choice of the one place whose records are shown. Hidden until the user has places. */
const PlaceFilter = ({ value, onChange }: PlaceFilterProps) => {
  const { t } = useTranslation();
  const { data: places = [] } = usePlaces();
  const options = mergeTexts(places, value ? [value] : []);

  if (options.length === 0) {
    return null;
  }

  return (
    <Autocomplete
      size="small"
      options={options}
      value={value || null}
      isOptionEqualToValue={(option, chosen) => textKey(option) === textKey(chosen)}
      onChange={(_, place) => onChange(place ?? '')}
      noOptionsText={t('PLACE_NOT_FOUND')}
      className={`place-filter ${value ? 'active' : ''}`}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder={t('PLACE')}
          slotProps={{
            htmlInput: { ...params.inputProps, 'aria-label': t('PLACE') },
            input: {
              ...params.InputProps,
              startAdornment: (
                <InputAdornment position="start">
                  <FontAwesomeIcon icon={faLocationDot} className="place-icon" />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
    />
  );
};

export default PlaceFilter;
