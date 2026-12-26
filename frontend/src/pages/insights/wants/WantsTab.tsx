import './wants-tab.scss';
import { useState } from 'react';
import { Box } from '@mui/material';
import WantsDialog, { type WantsSelection } from '../../../components/wants-dialog/WantsDialog';
import { BudgetPeriod } from '../../../enums/BudgetPeriod';
import { useReturnFocus } from '../../../hooks/useReturnFocus';
import { categorySource, useIsReloadingStatistics } from '../../../services/categoryStatisticsService';
import { usePendingWants } from '../../../services/recordService';
import PeriodComparisonView from '../period-comparison/PeriodComparisonView';
import WantsOverview from './WantsOverview';

const PERIODS = [BudgetPeriod.MONTHLY, BudgetPeriod.YEARLY] as const;

/** What the user marked as wants in a month or year, in total and by category. */
const WantsTab = () => {
  const [selection, setSelection] = useState<WantsSelection | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const selectedRowRef = useReturnFocus<HTMLDivElement>(dialogOpen);
  const isReloading = useIsReloadingStatistics();
  const isSaving = usePendingWants().size > 0;

  const openDialog = (selected: WantsSelection) => {
    setSelection(selected);
    setDialogOpen(true);
  };

  return (
    <Box id="wants-tab">
      <PeriodComparisonView source={categorySource} periods={PERIODS} isOutdated={isSaving || isReloading}>
        {(comparison) => (
          <WantsOverview
            comparison={comparison}
            selectedId={selection?.categoryId}
            selectedRowRef={selectedRowRef}
            onSelect={openDialog}
          />
        )}
      </PeriodComparisonView>

      {selection && <WantsDialog open={dialogOpen} onClose={() => setDialogOpen(false)} selection={selection} />}
    </Box>
  );
};

export default WantsTab;
