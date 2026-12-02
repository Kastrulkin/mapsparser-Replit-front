import { useId } from 'react';
import logo from '@/assets/images/logo.png';
import './publicHeader.css';

export function LocalOSLogo({ compact = false, alt = 'LocalOS' }: { compact?: boolean; alt?: string }) {
  const filterId = useId();
  return (
    <span className={compact ? 'public-logo-crop public-logo-crop--compact' : 'public-logo-crop'}>
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true" focusable="false">
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1 -1 0 3" />
            <feComponentTransfer><feFuncA type="linear" slope="1.2" intercept="-0.12" /></feComponentTransfer>
          </filter>
        </defs>
      </svg>
      <img src={logo} alt={alt} className="public-logo-image" style={{ filter: `url(#${filterId})` }} />
    </span>
  );
}
