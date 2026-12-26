import './chatbot.scss';
import { useTranslation } from 'react-i18next';

const CONNECT_GUIDE_URL = 'https://github.com/emilijan-koteski/monexa/blob/master/docs/MCP.md';
const EXAMPLES = ['ADD', 'ASK', 'BIGGEST', 'PAUSE'];

interface ChatbotProps {
  foodSpent: string;
}

/** Shows that Monexa can be used by writing to a chatbot, with sentences about the example month. */
function Chatbot({ foodSpent }: ChatbotProps) {
  const { t } = useTranslation();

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
        <a href={CONNECT_GUIDE_URL} className="landing-link">{t('LANDING_CHAT_GUIDE')}</a>
      </p>
    </section>
  );
}

export default Chatbot;
