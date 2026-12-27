import './install-dialog.scss';
import { type ReactNode, useState } from 'react';
import {
  Button,
  Checkbox,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
} from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faCopy, faHandPointer, faMaximize, faStore } from '@fortawesome/free-solid-svg-icons';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';
import { InstallGuide } from '../../enums/InstallGuide';
import { copyText } from '../../utils/clipboard';
import type { InstallDevice } from '../../utils/installDevice';
import { openInstallPrompt, useInstallState } from '../../utils/installPrompt';
import { installLink } from '../../utils/installQuestion';
import { localStorageUtils } from '../../utils/storage';
import AppDialog from '../app-dialog/AppDialog';
import InstallSteps from './InstallSteps';

const INSTALL_TIMEOUT_MS = 60 * 1000;
const QR_SIZE_PX = 200;

const BENEFITS = [
  { icon: faMaximize, text: 'INSTALL_BENEFIT_FULL_SCREEN' },
  { icon: faHandPointer, text: 'INSTALL_BENEFIT_ONE_TAP' },
  { icon: faStore, text: 'INSTALL_BENEFIT_NO_STORE' },
];

interface InstallDialogProps {
  device: InstallDevice;
  open: boolean;
  isQuestion: boolean;
  onClose: () => void;
}

interface ViewProps {
  title: string;
  dismissLabel: string;
  action?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

function View({ title, dismissLabel, action, onClose, children }: ViewProps) {
  return (
    <>
      <div className="install-title">
        <span className="install-app-icon" aria-hidden="true" />
        <DialogTitle>{title}</DialogTitle>
      </div>
      <DialogContent className="install-body">{children}</DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{dismissLabel}</Button>
        {action}
      </DialogActions>
    </>
  );
}

/** Remembers the choice the moment it is made, so it holds however the dialog is closed. */
function NeverAskCheckbox() {
  const { t } = useTranslation();
  const [neverAsk, setNeverAsk] = useState(localStorageUtils.getInstallNeverAsk);

  const choose = (checked: boolean) => {
    setNeverAsk(checked);
    localStorageUtils.setInstallNeverAsk(checked);
  };

  return (
    <FormControlLabel
      className="install-never"
      control={<Checkbox checked={neverAsk} onChange={(_, checked) => choose(checked)} />}
      label={t('INSTALL_NEVER_ASK')}
    />
  );
}

/** Copies the install link, and shows it to be copied by hand when the browser does not allow that. */
function useLinkCopy(failedText: string) {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState<boolean | null>(null);
  const link = installLink();

  const copyButton = (
    <Button
      variant="contained"
      startIcon={<FontAwesomeIcon icon={isCopied ? faCheck : faCopy} />}
      onClick={async () => setIsCopied(await copyText(link))}
    >
      {t(isCopied ? 'INSTALL_LINK_COPIED' : 'INSTALL_COPY_LINK')}
    </Button>
  );
  const linkToCopy = isCopied === false && (
    <>
      <p role="alert">{failedText}</p>
      <code className="install-link">{link}</code>
    </>
  );
  return { link, copyButton, linkToCopy };
}

/** For browsers that let the page open their own install window. */
function ButtonView({ isInstalling, onInstall, onClose, children }: {
  isInstalling: boolean;
  onInstall: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const spinner = isInstalling ? <CircularProgress size={14} color="inherit" /> : undefined;

  return (
    <View
      title={t('INSTALL_TITLE')}
      dismissLabel={t('INSTALL_NOT_NOW')}
      onClose={onClose}
      action={(
        <Button variant="contained" onClick={onInstall} disabled={isInstalling} startIcon={spinner}>
          {t(isInstalling ? 'INSTALL_IN_PROGRESS' : 'INSTALL_BUTTON')}
        </Button>
      )}
    >
      <ul role="list" className="install-benefits">
        {BENEFITS.map(({ icon, text }) => (
          <li key={text}><FontAwesomeIcon icon={icon} /><span>{t(text)}</span></li>
        ))}
      </ul>
      {children}
    </View>
  );
}

/** For browsers where the user has to find the way through the menu. */
function StepsView({ device, onClose, children }: { device: InstallDevice; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();

  const confirmAdded = () => {
    localStorageUtils.setInstallNeverAsk(true);
    onClose();
  };

  return (
    <View
      title={t('INSTALL_TITLE')}
      dismissLabel={t('INSTALL_NOT_NOW')}
      onClose={onClose}
      action={device.isApple && <Button variant="contained" onClick={confirmAdded}>{t('INSTALL_ADDED')}</Button>}
    >
      <p className="install-lead">{t('INSTALL_LEAD')}</p>
      <InstallSteps device={device} />
      {device.isApple && <p className="install-account">{t('INSTALL_SAME_ACCOUNT')}</p>}
      {children}
    </View>
  );
}

/** For browsers inside other apps, which cannot install anything. */
function ElsewhereView({ device, onClose, children }: { device: InstallDevice; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  const { copyButton, linkToCopy } = useLinkCopy(t('INSTALL_COPY_FAILED'));

  return (
    <View
      title={t('INSTALL_ELSEWHERE_TITLE', { browser: device.browser })}
      dismissLabel={t('INSTALL_NOT_NOW')}
      onClose={onClose}
      action={copyButton}
    >
      <p className="install-lead">
        {t('INSTALL_ELSEWHERE_LEAD', { app: device.hostApp ?? t('INSTALL_ANOTHER_APP') })}
      </p>
      <InstallSteps device={device} />
      {linkToCopy}
      {children}
    </View>
  );
}

/** For computers, from which the user moves on to a phone. */
function ComputerView({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { link, copyButton, linkToCopy } = useLinkCopy(t('INSTALL_COPY_FAILED_COMPUTER'));

  return (
    <View title={t('INSTALL_PHONE_TITLE')} dismissLabel={t('INSTALL_CLOSE')} onClose={onClose} action={copyButton}>
      <p className="install-lead">{t('INSTALL_PHONE_LEAD')}</p>
      <div className="install-qr">
        <QRCodeSVG value={link} size={QR_SIZE_PX} marginSize={2} title={t('INSTALL_PHONE_TITLE')} />
      </div>
      <p className="install-lead">{t('INSTALL_PHONE_LINK')}</p>
      {linkToCopy}
    </View>
  );
}

/** Helps to install the app, in the way that suits the device and browser. What it shows stays the same while it closes. */
function InstallDialog({ device, open, isQuestion, onClose }: InstallDialogProps) {
  const { prompt, timesInstalled } = useInstallState();
  const [installingSince, setInstallingSince] = useState<number | null>(null);
  const isInstalling = installingSince === timesInstalled;
  const canInstall = prompt !== null || isInstalling;
  const [hasButton, setHasButton] = useState(canInstall);

  if (open && hasButton !== canInstall) {
    setHasButton(canInstall);
  }

  const install = async () => {
    setInstallingSince(timesInstalled);
    const outcome = await openInstallPrompt();
    if (outcome === 'accepted') {
      window.setTimeout(() => setInstallingSince(null), INSTALL_TIMEOUT_MS);
      return;
    }
    setInstallingSince(null);
    if (outcome === 'dismissed') {
      onClose();
    }
  };

  const view = () => {
    const neverAsk = isQuestion && <NeverAskCheckbox />;
    if (device.guide === InstallGuide.COMPUTER) {
      return <ComputerView onClose={onClose} />;
    }
    if (hasButton) {
      return <ButtonView isInstalling={isInstalling} onInstall={install} onClose={onClose}>{neverAsk}</ButtonView>;
    }
    if (device.guide === InstallGuide.IN_APP_BROWSER) {
      return <ElsewhereView device={device} onClose={onClose}>{neverAsk}</ElsewhereView>;
    }
    return <StepsView device={device} onClose={onClose}>{neverAsk}</StepsView>;
  };

  return (
    <AppDialog open={open} onClose={onClose} maxWidth="xs" fullWidth id="install-dialog">
      {view()}
    </AppDialog>
  );
}

export default InstallDialog;
