import './creator-credit.scss';
import { useState } from 'react';
import { IconButton, Popover, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faQrcode } from '@fortawesome/free-solid-svg-icons';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';

const SUPPORT_ADDRESS = 'buymeacoffee.com/emilijan';
const SUPPORT_URL = `https://${SUPPORT_ADDRESS}`;
const QR_SIZE_PX = 176;

/** Says who made the app and links to where people can support them, with a QR code for opening that on a phone. */
function CreatorCredit() {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const isOpen = anchor !== null;

  return (
    <Typography component="div" variant="caption" className="creator-credit">
      <span>Crafted with 💙 by Emilijan Koteski</span>
      <span className="creator-support">
        <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer">{t('SUPPORT_LINK')}</a>
        <IconButton
          size="small"
          edge="end"
          aria-label={t('SUPPORT_SHOW_QR')}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={(event) => setAnchor(event.currentTarget)}
        >
          <FontAwesomeIcon icon={faQrcode} />
        </IconButton>
      </span>
      <Popover
        open={isOpen}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        slotProps={{ paper: { className: 'creator-support-popup', role: 'dialog', 'aria-label': t('SUPPORT_SCAN') } }}
      >
        <div className="creator-support-qr">
          <QRCodeSVG value={SUPPORT_URL} size={QR_SIZE_PX} marginSize={2} title={SUPPORT_ADDRESS} />
        </div>
        <p>{t('SUPPORT_SCAN')}</p>
        <p className="creator-support-address">{SUPPORT_ADDRESS}</p>
      </Popover>
    </Typography>
  );
}

export default CreatorCredit;
