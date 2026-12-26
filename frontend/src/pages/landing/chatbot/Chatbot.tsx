import './chatbot.scss';
import { useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';
import { publicPath } from '../../../config/publicPages';

const EXAMPLES = ['ADD', 'ASK', 'BIGGEST', 'PAUSE'];

interface ChatbotProps {
  foodSpent: string;
}

/** Shows that Monexa can be used by writing to a chatbot, with sentences about the example month. */
function Chatbot({ foodSpent }: ChatbotProps) {
  const { t, i18n } = useTranslation();

  return (
    <section className="landing-chatbot">
      <h2>{t('LANDING_CHAT_TITLE')}</h2>
      <p className="landing-lead">{t('LANDING_CHAT_LEAD')}</p>
      <ul role="list" className="chatbot-examples">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <p className="chatbot-said">{t(`LANDING_CHAT_${example}`)}</p>
            <p className="chatbot-reply">{t(`LANDING_CHAT_${example}_REPLY`, { amount: foodSpent })}</p>
          </li>
        ))}
      </ul>
      <p className="landing-lead">
        {t('LANDING_CHAT_WORKS_WITH')}{' '}
        <RouterLink to={publicPath('CHATBOT_GUIDE', i18n.language)} className="landing-link">{t('LANDING_CHAT_GUIDE')}</RouterLink>
      </p>
    </section>
  );
}

export default Chatbot;
