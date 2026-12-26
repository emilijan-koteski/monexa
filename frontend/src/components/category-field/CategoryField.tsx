import '../../styles/add-option.scss';
import type { Ref } from 'react';
import { Autocomplete, TextField, createFilterOptions } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import type { Category } from '../../types/models';

const ADD_NEW = 'ADD_NEW';

type Option = Category | typeof ADD_NEW;

const filterCategories = createFilterOptions<Category>({ stringify: ({ name }) => name });

interface CategoryFieldProps {
  categories: Category[];
  value: number;
  onChange: (categoryId: number) => void;
  onAdd: () => void;
  inputRef?: Ref<HTMLInputElement>;
  error?: string;
}

/** Choice of a category, with a last option that adds a new one. */
const CategoryField = ({ categories, value, onChange, onAdd, inputRef, error }: CategoryFieldProps) => {
  const { t } = useTranslation();
  const label = (option: Option) => (option === ADD_NEW ? t('ADD_NEW_CATEGORY') : option.name);

  return (
    <Autocomplete<Option>
      fullWidth
      options={[...categories, ADD_NEW]}
      filterOptions={(options, state) => [
        ...filterCategories(options.filter((option) => option !== ADD_NEW), { ...state, getOptionLabel: ({ name }) => name }),
        ADD_NEW,
      ]}
      getOptionLabel={label}
      value={categories.find(({ id }) => id === value) ?? null}
      onChange={(_, chosen) => (chosen === ADD_NEW ? onAdd() : onChange(chosen?.id ?? 0))}
      renderOption={({ key, className, ...props }, option) => (
        <li key={key} {...props} className={`${className} ${option === ADD_NEW ? 'add-option' : ''}`}>
          {option === ADD_NEW && <FontAwesomeIcon icon={faPlus} />}
          {label(option)}
        </li>
      )}
      renderInput={(params) => (
        <TextField {...params} inputRef={inputRef} label={t('CATEGORY')} error={!!error} helperText={error && t(error)} />
      )}
    />
  );
};

export default CategoryField;
