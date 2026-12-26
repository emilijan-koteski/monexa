import './chatbot-guide-page.scss';
import { Container } from '@mui/material';
import { Trans, useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import ChatbotGuide from '../../components/chatbot-guide/ChatbotGuide';
import LanguageChange from '../../components/language-change/LanguageChange';
import { publicPath } from '../../config/publicPages';
import { tokenUtils } from '../../utils/tokenUtils';

function ChatbotGuidePage() {
  const { t, i18n } = useTranslation();

  return (
    <div id="chatbot-guide-page">
      <div className="guide-banner">
        <Container maxWidth="md">
          <div className="guide-top">
            <RouterLink to={publicPath('LANDING', i18n.language)} className="guide-wordmark">{t('APP_TITLE')}</RouterLink>
            <LanguageChange />
          </div>
          <h1>{t('CHATBOT_GUIDE_TITLE')}</h1>
          <p>{t('CHATBOT_GUIDE_LEAD')}</p>
          {!tokenUtils.isAuthenticated() && (
            <p>
              <Trans i18nKey="CHATBOT_GUIDE_ACCOUNT" components={{ register: <RouterLink to="/register" /> }} />
            </p>
          )}
        </Container>
      </div>
      <Container maxWidth="md">
        <ChatbotGuide />
      </Container>
    </div>
  );
}

export default ChatbotGuidePage;
