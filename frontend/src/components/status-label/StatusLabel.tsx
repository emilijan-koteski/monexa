import './status-label.scss';
import type { ReactNode } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons';

interface StatusLabelProps {
  over: boolean;
  children: ReactNode;
}

/** Text with a warning icon, red once a limit has been exceeded. */
const StatusLabel = ({ over, children }: StatusLabelProps) => (
  <span className={`status-label ${over ? 'over' : ''}`}>
    <FontAwesomeIcon icon={over ? faTriangleExclamation : faCircleExclamation} />
    {children}
  </span>
);

export default StatusLabel;
