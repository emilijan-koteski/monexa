import { useState, type SyntheticEvent } from 'react';
import { Autocomplete, Checkbox, Chip, TextField, type AutocompleteChangeDetails, type AutocompleteChangeReason } from '@mui/material';
import type { Category } from '../../types/models';

interface CategoryPickerProps {
  label: string;
  categories: Category[];
  value: Category[];
  onChange: (categories: Category[]) => void;
  allOption: Category;
  allChecked: boolean;
  allIndeterminate?: boolean;
  onAllToggle: () => void;
  errorText?: string;
}

/** Multi-select of categories whose first option stands for all of them; what that option does is up to the parent. */
function CategoryPicker({ label, categories, value, onChange, allOption, allChecked, allIndeterminate = false, onAllToggle, errorText }: CategoryPickerProps) {
  const [open, setOpen] = useState(false);

  const handleChange = (
    _: SyntheticEvent,
    options: Category[],
    _reason: AutocompleteChangeReason,
    details?: AutocompleteChangeDetails<Category>,
  ) => {
    if (details?.option.id === allOption.id) {
      onAllToggle();
      setOpen(false);
      return;
    }
    onChange(options.filter((option) => option.id !== allOption.id));
  };

  return (
    <Autocomplete
      multiple
      options={[allOption, ...categories]}
      value={value}
      onChange={handleChange}
      getOptionLabel={(option) => option.name}
      getOptionKey={(option) => option.id}
      isOptionEqualToValue={(option, selected) => option.id === selected.id}
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      disableCloseOnSelect
      renderOption={({ key, ...optionProps }, option) => (
        <li key={key} {...optionProps}>
          {option.id === allOption.id ? (
            <Checkbox checked={allChecked} indeterminate={allIndeterminate} />
          ) : (
            <Checkbox checked={value.some((category) => category.id === option.id)} />
          )}
          <span>{option.name}</span>
        </li>
      )}
      renderTags={(selected, getTagProps) =>
        selected.map((option, index) => {
          const { key, ...tagProps } = getTagProps({ index });
          return (
            <Chip
              key={key}
              label={option.name}
              size="small"
              {...tagProps}
              sx={option.color ? { borderLeft: `3px solid ${option.color}` } : undefined}
            />
          );
        })
      }
      renderInput={(params) => (
        <TextField {...params} label={label} error={!!errorText} helperText={errorText} />
      )}
    />
  );
}

export default CategoryPicker;
