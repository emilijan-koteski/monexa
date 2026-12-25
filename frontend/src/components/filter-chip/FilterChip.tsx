import './filter-chip.scss';
import { Chip } from '@mui/material';

interface FilterChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

const FilterChip = ({ label, selected, onClick }: FilterChipProps) => (
  <Chip
    className="filter-chip"
    label={label}
    onClick={onClick}
    color={selected ? 'secondary' : 'default'}
    variant={selected ? 'filled' : 'outlined'}
    aria-pressed={selected}
  />
);

export default FilterChip;
