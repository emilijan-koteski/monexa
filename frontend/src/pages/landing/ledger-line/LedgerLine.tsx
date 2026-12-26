import './ledger-line.scss';
import type { CSSProperties, ReactNode } from 'react';

const SIZE_CURVE = 0.6;

interface LedgerLineProps {
  margin: ReactNode;
  label: string;
  amount: string;
  share: number;
  isStep?: boolean;
  children?: ReactNode;
}

/** One line of the ledger, set larger the more it cost; share is its cost beside the most expensive line. */
function LedgerLine({ margin, label, amount, share, isStep, children }: LedgerLineProps) {
  return (
    <li
      className={`ledger-line ${children ? 'with-note' : ''}`}
      style={{ '--weight': share ** SIZE_CURVE, '--characters': amount.length } as CSSProperties}
      data-scroll-step={isStep || undefined}
    >
      <div className="ledger-entry">
        <span className="ledger-margin">{margin}</span>
        <span className="ledger-text">
          <span>{label}</span>
          <span className="ledger-amount">{amount}</span>
        </span>
      </div>
      {children && <div className="ledger-note">{children}</div>}
    </li>
  );
}

export default LedgerLine;
