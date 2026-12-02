import logo from '@/assets/images/logo.png';
import './publicHeader.css';

export function LocalOSLogo({ compact = false, alt = 'LocalOS' }: { compact?: boolean; alt?: string }) {
  return (
    <span className={compact ? 'public-logo-crop public-logo-crop--compact' : 'public-logo-crop'}>
      <img src={logo} alt={alt} className="public-logo-image" />
    </span>
  );
}
