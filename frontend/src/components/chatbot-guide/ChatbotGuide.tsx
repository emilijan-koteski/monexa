import './chatbot-guide.scss';
import { useState } from 'react';
import { Button, Link, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCopy } from '@fortawesome/free-solid-svg-icons';
import { Trans, useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { ENV } from '../../config/env';
import ConnectedAppPrivacyNotice from '../connected-app-privacy-notice/ConnectedAppPrivacyNotice';
import FilterChip from '../filter-chip/FilterChip';
import { CHATBOTS, needsAddress } from './chatbots';

const TECHNICAL_GUIDE_URL = 'https://github.com/emilijan-koteski/monexa/blob/master/docs/MCP.md';
const EXAMPLES = ['ADD', 'ASK', 'BIGGEST'];

function MonexaAddress() {
  const { t } = useTranslation();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ENV.MCP_URL);
      toast.success(t('ACCESS_TOKEN_COPIED'));
    } catch {
      toast.error(t('ACCESS_TOKEN_COPY_FAILED'));
    }
  };

  return (
    <div className="guide-address">
      <code>{ENV.MCP_URL}</code>
      <Button variant="contained" startIcon={<FontAwesomeIcon icon={faCopy} />} onClick={copy}>
        {t('CHATBOT_GUIDE_COPY')}
      </Button>
    </div>
  );
}

/** Steps for connecting a chatbot to Monexa, written for people who have never done it. */
function ChatbotGuide() {
  const { t } = useTranslation();
  const [chatbot, setChatbot] = useState(CHATBOTS[0]);

  return (
    <div className="chatbot-guide">
      <section>
        <Typography variant="h6" component="h2">{t('CHATBOT_GUIDE_PICK')}</Typography>
        <div className="guide-choices">
          {CHATBOTS.map((option) => (
            <FilterChip
              key={option.id}
              label={option.name}
              selected={option.id === chatbot.id}
              onClick={() => setChatbot(option)}
            />
          ))}
        </div>
        <p className="guide-who">{t(`CHATBOT_GUIDE_${chatbot.id}_WHO`)}</p>

        <ol role="list" className="guide-steps">
          {chatbot.steps.map((step, index) => (
            <li key={`${chatbot.id}-${step}`}>
              <span className="guide-step-number" aria-hidden="true">{index + 1}</span>
              <div>
                <p>
                  <Trans
                    i18nKey={`CHATBOT_GUIDE_${chatbot.id}_${step}`}
                    components={{
                      b: <strong />,
                      open: <Link href={chatbot.url} target="_blank" rel="noopener noreferrer" />,
                    }}
                  />
                </p>
                {needsAddress(step) && <MonexaAddress />}
              </div>
            </li>
          ))}
        </ol>
        <p className="guide-aside">{t('CHATBOT_GUIDE_NOT_LISTED')}</p>
      </section>

      <section>
        <Typography variant="h6" component="h2">{t('CHATBOT_GUIDE_TRY_TITLE')}</Typography>
        <ul role="list" className="guide-examples">
          {EXAMPLES.map((example) => <li key={example}>{t(`CHATBOT_GUIDE_TRY_${example}`)}</li>)}
        </ul>
      </section>

      <section>
        <Typography variant="h6" component="h2">{t('CHATBOT_GUIDE_LIMITS_TITLE')}</Typography>
        <p>{t('CHATBOT_GUIDE_CAN')}</p>
        <p>{t('CHATBOT_GUIDE_CANNOT')}</p>
        <p>{t('CHATBOT_GUIDE_STOP')}</p>
        <ConnectedAppPrivacyNotice />
      </section>

      <p className="guide-aside">
        <Trans
          i18nKey="CHATBOT_GUIDE_OTHER"
          components={{ guide: <Link href={TECHNICAL_GUIDE_URL} target="_blank" rel="noopener noreferrer" /> }}
        />
      </p>
    </div>
  );
}

export default ChatbotGuide;
