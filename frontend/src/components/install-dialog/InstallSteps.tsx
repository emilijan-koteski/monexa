import { faArrowUpFromBracket, faBars, faEllipsis, faEllipsisVertical } from '@fortawesome/free-solid-svg-icons';
import { faSquarePlus } from '@fortawesome/free-regular-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Trans, useTranslation } from 'react-i18next';
import { InstallGuide } from '../../enums/InstallGuide';
import type { InstallDevice } from '../../utils/installDevice';
import { getPhoneButtonName, type PhoneButton } from '../../utils/phoneButtons';

const APPLE_ENDING = ['INSTALL_STEP_ADD_TO_HOME', 'INSTALL_STEP_ADD'];
const OLD_APPLE_ENDING = ['INSTALL_STEP_ADD_TO_HOME_OLD', 'INSTALL_STEP_ADD'];

const STEPS: Record<InstallGuide, string[]> = {
  [InstallGuide.COMPUTER]: [],
  [InstallGuide.IN_APP_BROWSER]: ['INSTALL_ELSEWHERE_COPY', 'INSTALL_ELSEWHERE_OPEN', 'INSTALL_ELSEWHERE_CONTINUE'],
  [InstallGuide.IPHONE_SAFARI]: ['INSTALL_STEP_PAGE_MENU', 'INSTALL_STEP_SHARE', ...APPLE_ENDING],
  [InstallGuide.IPHONE_SAFARI_26]: ['INSTALL_STEP_MORE', 'INSTALL_STEP_SHARE', ...APPLE_ENDING],
  [InstallGuide.IPHONE_SAFARI_OLD]: ['INSTALL_STEP_SHARE_BOTTOM', ...OLD_APPLE_ENDING],
  [InstallGuide.IPAD_SAFARI]: ['INSTALL_STEP_SHARE_TOP', ...APPLE_ENDING],
  [InstallGuide.IPAD_SAFARI_OLD]: ['INSTALL_STEP_SHARE_TOP', ...OLD_APPLE_ENDING],
  [InstallGuide.APPLE_CHROME]: ['INSTALL_STEP_SHARE_ADDRESS', ...APPLE_ENDING],
  [InstallGuide.APPLE_OTHER]: ['INSTALL_STEP_SHARE_ANYWHERE', ...APPLE_ENDING],
  [InstallGuide.ANDROID_CHROME]: ['INSTALL_STEP_CHROME_MENU', 'INSTALL_STEP_INSTALL_AND_SHORTCUT', 'INSTALL_STEP_INSTALL'],
  [InstallGuide.ANDROID_CHROME_OLD]: ['INSTALL_STEP_CHROME_MENU', 'INSTALL_STEP_ADD_TO_ANDROID_HOME', 'INSTALL_STEP_INSTALL'],
  [InstallGuide.ANDROID_OTHER]: ['INSTALL_STEP_BROWSER_MENU', 'INSTALL_STEP_ADD_TO_ANDROID_HOME', 'INSTALL_STEP_INSTALL_OR_ADD'],
};

interface PhoneButtonLabelProps {
  button: PhoneButton;
  isApple: boolean;
}

/** The name of a phone's button, which stays in the phone's language whatever language the app is in. */
function PhoneButtonLabel({ button, isApple }: PhoneButtonLabelProps) {
  const { text, language } = getPhoneButtonName(button, isApple);

  return <strong lang={language} translate="no">{text}</strong>;
}

/** A phone's button that has only an icon, so screen readers get a description. */
function IconButtonLabel({ icon, label }: { icon: IconDefinition; label: string }) {
  return <FontAwesomeIcon icon={icon} role="img" aria-hidden={false} aria-label={label} />;
}

/** The numbered steps for the browser at hand. */
function InstallSteps({ device }: { device: InstallDevice }) {
  const { t } = useTranslation();
  const { guide, isApple, browser } = device;

  const parts = {
    share: <PhoneButtonLabel button="share" isApple={isApple} />,
    addToHome: <PhoneButtonLabel button="addToHome" isApple={isApple} />,
    viewMore: <PhoneButtonLabel button="viewMore" isApple={isApple} />,
    add: <PhoneButtonLabel button="add" isApple={isApple} />,
    install: <PhoneButtonLabel button="install" isApple={isApple} />,
    installAndShortcut: <PhoneButtonLabel button="installAndShortcut" isApple={isApple} />,
    shareIcon: <FontAwesomeIcon icon={faArrowUpFromBracket} />,
    plusIcon: <FontAwesomeIcon icon={faSquarePlus} />,
    lines: <IconButtonLabel icon={faBars} label={t('INSTALL_THREE_LINES')} />,
    dots: <IconButtonLabel icon={faEllipsis} label={t('INSTALL_THREE_DOTS')} />,
    verticalDots: <IconButtonLabel icon={faEllipsisVertical} label={t('INSTALL_THREE_DOTS')} />,
    note: <p className="step-note" />,
  };

  return (
    <ol role="list" className="install-steps">
      {STEPS[guide].map((step, index) => (
        <li key={step}>
          <span className="step-number" aria-hidden="true">{index + 1}</span>
          <div className="step-text">
            <Trans t={t} i18nKey={step} values={{ browser }} components={parts} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export default InstallSteps;
