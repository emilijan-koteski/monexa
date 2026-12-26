import { Autocomplete, TextField } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { usePlaces } from '../../services/placeService';
import { mergeTexts } from '../../utils/suggestions';

const MAX_PLACE_LENGTH = 100;

interface PlaceFieldProps {
  value: string;
  onChange: (place: string) => void;
  nearbyPlaces?: string[];
}

/** Free text for a shop or other place. While the user types it offers matching places, the nearby ones before the rest of theirs. */
const PlaceField = ({ value, onChange, nearbyPlaces = [] }: PlaceFieldProps) => {
  const { t } = useTranslation();
  const { data: places = [] } = usePlaces();

  return (
    <Autocomplete
      freeSolo
      fullWidth
      options={value.trim() ? mergeTexts(nearbyPlaces, places) : []}
      value={null}
      inputValue={value}
      onInputChange={(_, typed) => onChange(typed)}
      renderInput={(params) => (
        <TextField
          {...params}
          label={t('PLACE')}
          placeholder={t('PLACE_PLACEHOLDER')}
          slotProps={{ htmlInput: { ...params.inputProps, maxLength: MAX_PLACE_LENGTH } }}
        />
      )}
    />
  );
};

export default PlaceField;
