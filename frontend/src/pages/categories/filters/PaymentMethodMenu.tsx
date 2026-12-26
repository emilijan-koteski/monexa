import { useState } from 'react';
import { Button, Checkbox, Divider, ListItemText, Menu, MenuItem } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faCreditCard } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import type { PaymentMethod } from '../../../types/models';
import { toggleId } from '../../../utils/categoryFilters';

interface PaymentMethodMenuProps {
  paymentMethods: PaymentMethod[];
  selectedIds: number[];
  onChange: (update: (ids: number[]) => number[]) => void;
}

/** Button that says which payment methods are shown, with a menu to choose one or more; choosing none or all shows everything. */
const PaymentMethodMenu = ({ paymentMethods, selectedIds, onChange }: PaymentMethodMenuProps) => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const selectedNames = paymentMethods.filter(({ id }) => selectedIds.includes(id)).map(({ name }) => name).join(', ');
  const label = selectedNames || t('ALL');

  const toggle = (id: number) => onChange((ids) => {
    const chosen = toggleId(ids, id);
    return chosen.length === paymentMethods.length ? [] : chosen;
  });

  const options = [
    { id: 0, name: t('ALL_PAYMENT_METHODS'), isSelected: selectedIds.length === 0, choose: () => onChange(() => []) },
    ...paymentMethods.map(({ id, name }) => ({ id, name, isSelected: selectedIds.includes(id), choose: () => toggle(id) })),
  ];

  return (
    <>
      <Button
        className={`payment-button ${selectedNames ? 'active' : ''}`}
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-label={`${t('PAYMENT_METHOD')}: ${label}`}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        startIcon={<FontAwesomeIcon icon={faCreditCard} />}
        endIcon={<FontAwesomeIcon icon={faChevronDown} />}
      >
        <span className="payment-names">{label}</span>
      </Button>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { className: 'payment-menu' } }}
      >
        {options.flatMap(({ id, name, isSelected, choose }) => [
          <MenuItem key={id} role="menuitemcheckbox" aria-checked={isSelected} onClick={choose} className="payment-option">
            <Checkbox checked={isSelected} color="secondary" size="small" edge="start" tabIndex={-1} disableRipple inputProps={{ 'aria-hidden': true }} />
            <ListItemText primary={name} />
          </MenuItem>,
          id === 0 && <Divider key="divider" component="li" />,
        ])}
      </Menu>
    </>
  );
};

export default PaymentMethodMenu;
