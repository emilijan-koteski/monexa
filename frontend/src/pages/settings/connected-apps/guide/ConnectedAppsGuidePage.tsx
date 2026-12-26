import './connected-apps-guide-page.scss';
import { Box, Container, IconButton, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';
import ChatbotGuide from '../../../../components/chatbot-guide/ChatbotGuide';
import { useAppNavigation } from '../../../../navigation/useAppNavigation';

function ConnectedAppsGuidePage() {
  const { t } = useTranslation();
  const { goBack } = useAppNavigation();

  return (
    <Container maxWidth="md" id="connected-apps-guide-page">
      <Box className="page-header">
        <IconButton
          color="primary"
          onClick={() => goBack('/settings/connected-apps')}
          className="back-button"
          aria-label={t('BACK')}
        >
          <FontAwesomeIcon icon={faArrowLeft} />
        </IconButton>
        <Typography variant="h5" component="h1" color="text.primary" fontWeight="600">
          {t('CHATBOT_GUIDE_TITLE')}
        </Typography>
      </Box>
      <ChatbotGuide />
    </Container>
  );
}

export default ConnectedAppsGuidePage;
