import { useTranslation } from 'react-i18next';
import { BudgetStatus } from '../../enums/BudgetStatus';
import StatusLabel from '../status-label/StatusLabel';

/** Says in words when a budget is running low or is over, and nothing while it is fine. */
const BudgetStatusLabel = ({ status }: { status: BudgetStatus }) => {
  const { t } = useTranslation();

  return status === BudgetStatus.OK ? null : (
    <StatusLabel over={status === BudgetStatus.OVER}>{t(`BUDGET_STATUS_${status}`)}</StatusLabel>
  );
};

export default BudgetStatusLabel;
