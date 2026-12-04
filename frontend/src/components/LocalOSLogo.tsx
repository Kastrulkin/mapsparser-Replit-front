import logo from '@/assets/images/logo.png';
import goldMark from '@/assets/images/localos-gold-mark.png';
import './publicHeader.css';

export function LocalOSLogo({ compact = false, mark = false, alt = 'LocalOS' }: { compact?: boolean; mark?: boolean; alt?: string }) {
  return (
    <>
    <span className={mark ? 'public-logo-crop public-logo-crop--mark dashboard-logo-light' : compact ? 'public-logo-crop public-logo-crop--compact' : 'public-logo-crop'}>
      <img src={logo} alt={alt} className="public-logo-image" />
    </span>
    {mark && <img src={goldMark} alt={alt} width="40" height="37" className="dashboard-logo-dark hidden size-10 shrink-0 object-contain" />}
    </>
  );
}
