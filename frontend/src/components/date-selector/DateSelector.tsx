import './date-selector.scss';
import { useState, useRef } from 'react';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Box, ButtonBase, Typography, Chip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendar } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import { format, isToday } from 'date-fns';
import { enGB, mk } from 'date-fns/locale';
import { localStorageUtils } from '../../utils/storage';
import { Language } from '../../enums/Language';

interface DateSelectorProps {
  selectedDate: Date;
  onChange: (date: Date | null) => void;
}

function DateSelector({ selectedDate, onChange }: DateSelectorProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const currentLanguage = localStorageUtils.getLanguage();
  const locale = currentLanguage === Language.MK ? mk : enGB;
  const formattedDate = format(selectedDate, 'EEEE, d MMMM, yyyy', { locale });
  const isTodaySelected = isToday(selectedDate);

  const handleDateChange = (newDate: Date | null) => {
    if (newDate) {
      onChange(newDate);
    }
    setOpen(false);
  };

  return (
    <Box ref={anchorRef}>
      <ButtonBase id="date-selector" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
        <Box component="span" className="date-display">
          <FontAwesomeIcon icon={faCalendar} className="calendar-icon" />
          <Box component="span" className="date-text">
            <Typography variant="body2" component="span" className="date-label">
              {t('SELECTED_DATE')}
            </Typography>
            <Typography variant="h6" component="span" className="date-value">
              {formattedDate}
            </Typography>
          </Box>
          {isTodaySelected && (
            <Chip component="span" label={t('TODAY')} className="today-chip" size="small" />
          )}
        </Box>
      </ButtonBase>

      <DatePicker
        value={selectedDate}
        onChange={handleDateChange}
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          textField: { sx: { display: 'none' } },
          popper: {
            anchorEl: anchorRef.current,
            modifiers: [
              {
                name: 'offset',
                options: {
                  offset: [0, 8],
                },
              },
            ],
          },
          actionBar: {
            actions: ['today', 'cancel'],
          },
        }}
      />
    </Box>
  );
}

export default DateSelector;
