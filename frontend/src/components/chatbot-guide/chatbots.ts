export interface Chatbot {
  id: string;
  name: string;
  url: string;
  steps: string[];
}

const ADDRESS_STEP = 'PASTE';

export const CHATBOTS: Chatbot[] = [
  {
    id: 'CLAUDE',
    name: 'Claude',
    url: 'https://claude.ai/customize/connectors',
    steps: ['OPEN', 'ADD', ADDRESS_STEP, 'APPROVE'],
  },
  {
    id: 'CHATGPT',
    name: 'ChatGPT',
    url: 'https://chatgpt.com',
    steps: ['OPEN', 'ADD', ADDRESS_STEP, 'CONFIRM', 'APPROVE', 'USE'],
  },
  {
    id: 'GEMINI',
    name: 'Gemini',
    url: 'https://gemini.google.com',
    steps: ['OPEN', 'ADD', ADDRESS_STEP, 'APPROVE'],
  },
  {
    id: 'GROK',
    name: 'Grok',
    url: 'https://grok.com/connectors',
    steps: ['OPEN', 'ADD', ADDRESS_STEP, 'APPROVE'],
  },
];

/** Tells whether the address of Monexa is needed in a step. */
export const needsAddress = (step: string): boolean => step === ADDRESS_STEP;
