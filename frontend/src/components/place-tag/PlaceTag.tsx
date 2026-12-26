import './place-tag.scss';
import { Chip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLocationDot } from '@fortawesome/free-solid-svg-icons';

const PlaceTag = ({ place }: { place: string }) => (
  <Chip icon={<FontAwesomeIcon icon={faLocationDot} />} label={place} size="small" variant="outlined" className="place-tag" />
);

export default PlaceTag;
