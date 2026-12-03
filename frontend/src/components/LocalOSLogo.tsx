import logo from '@/assets/images/logo.png';
import './publicHeader.css';

export function LocalOSLogo({ compact = false, mark = false, alt = 'LocalOS' }: { compact?: boolean; mark?: boolean; alt?: string }) {
  return (
    <span className={mark ? 'public-logo-crop public-logo-crop--mark' : compact ? 'public-logo-crop public-logo-crop--compact' : 'public-logo-crop'}>
      <img src={logo} alt={alt} className="public-logo-image" />
    </span>
  );
}
