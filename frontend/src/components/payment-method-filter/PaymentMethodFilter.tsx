import { Box, Stack, Skeleton } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { usePaymentMethods } from '../../services/paymentMethodService';
import FilterChip from '../filter-chip/FilterChip';

interface PaymentMethodFilterProps {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}

function PaymentMethodFilter({ selectedIds, onChange }: PaymentMethodFilterProps) {
  const { t } = useTranslation();
  const { data: paymentMethods, isLoading } = usePaymentMethods();

  const handleToggle = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter(i => i !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const handleSelectAll = () => {
    onChange([]);
  };

  if (isLoading) {
    return (
      <Box>
        <Stack direction="row" gap={1}>
          <Skeleton variant="rounded" width={120} height={40} />
          <Skeleton variant="rounded" width={80} height={40} />
          <Skeleton variant="rounded" width={100} height={40} />
        </Stack>
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" columnGap={1} rowGap={{ xs: 1.5, sm: 1 }} flexWrap="wrap">
        <FilterChip
          label={t('ALL_PAYMENT_METHODS')}
          selected={selectedIds.length === 0}
          onClick={handleSelectAll}
        />
        {paymentMethods?.map((pm) => (
          <FilterChip
            key={pm.id}
            label={pm.name}
            selected={selectedIds.includes(pm.id)}
            onClick={() => handleToggle(pm.id)}
          />
        ))}
      </Stack>
    </Box>
  );
}

export default PaymentMethodFilter;
