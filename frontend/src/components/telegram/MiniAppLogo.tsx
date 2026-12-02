import { useId } from 'react';
import logo from '@/assets/images/logo.png';

export default function MiniAppLogo({ className, onLightBackground = false }: { className: string; onLightBackground?: boolean }) {
  const filterId = useId();
  return (
    <svg role="img" aria-label="LocalOS" className={className} viewBox="208 192 608 576" width="76" height="72">
      <defs>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          {/* Remove the pale canvas as on the website, with light ink and warm accents for the dark mini app. */}
          <feColorMatrix type="matrix" values={onLightBackground
            ? '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1 -1 0 3'
            : '0 0 0 0 0.97  -0.23 0 0.23 0 0.97  -0.72 0 0.72 0 0.97  -1 -1 -1 0 3'} />
          <feComponentTransfer><feFuncA type="linear" slope="1.2" intercept="-0.12" /></feComponentTransfer>
        </filter>
      </defs>
      <image href={logo} width="1024" height="1024" filter={`url(#${filterId})`} />
    </svg>
  );
}
