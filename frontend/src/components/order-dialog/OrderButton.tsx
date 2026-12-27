import { useState } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowsUpDown } from '@fortawesome/free-solid-svg-icons';
import OrderDialog, { type OrderDialogProps } from './OrderDialog';

const FEWEST_TO_ORDER = 2;

/** Opens the dialog that arranges the items. Hidden while there is nothing to arrange. */
const OrderButton = ({ title, items, ...dialogProps }: Omit<OrderDialogProps, 'open' | 'onClose'>) => {
  const [open, setOpen] = useState(false);

  if (items.length < FEWEST_TO_ORDER) {
    return null;
  }

  return (
    <>
      <Tooltip title={title}>
        <IconButton color="secondary" size="large" onClick={() => setOpen(true)}>
          <FontAwesomeIcon icon={faArrowsUpDown} fontSize="medium" />
        </IconButton>
      </Tooltip>
      <OrderDialog {...dialogProps} title={title} items={items} open={open} onClose={() => setOpen(false)} />
    </>
  );
};

export default OrderButton;
