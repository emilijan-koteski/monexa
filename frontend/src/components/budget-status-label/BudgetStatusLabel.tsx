import './budget-status-label.scss';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { BudgetStatus } from '../../enums/BudgetStatus';

/** Says in words when a budget is running low or is over, and nothing while it is fine. */
const BudgetStatusLabel = ({ status }: { status: BudgetStatus }) => {
  const { t } = useTranslation();

  if (status === BudgetStatus.OK) {
    return null;
  }

  return (
    <span className={`budget-status-label ${status.toLowerCase()}`}>
      <FontAwesomeIcon icon={status === BudgetStatus.OVER ? faTriangleExclamation : faCircleExclamation} />
      {t(`BUDGET_STATUS_${status}`)}
    </span>
  );
};

export default BudgetStatusLabel;
