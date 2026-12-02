import { useId } from 'react';
import logo from '@/assets/images/logo.png';
import goldMark from '@/assets/images/localos-gold-mark.png';
import { cn } from '@/lib/utils';

export default function MiniAppLogo({ className, onLightBackground = false }: { className: string; onLightBackground?: boolean }) {
  const filterId = useId();
  if (!onLightBackground) {
    return (
      <span className={cn('inline-flex items-center gap-2 whitespace-nowrap', className)}>
        <img src={goldMark} alt="" width="40" height="37" className="h-auto w-10 shrink-0" />
        <span className="text-[15px] font-semibold tracking-tight text-zinc-100">LocalOS.pro</span>
      </span>
    );
  }
  return (
    <svg role="img" aria-label="LocalOS" className={className} viewBox="208 192 608 576" width="76" height="72">
      <defs>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1 -1 -1 0 3" />
          <feComponentTransfer><feFuncA type="linear" slope="1.2" intercept="-0.12" /></feComponentTransfer>
        </filter>
      </defs>
      <image href={logo} width="1024" height="1024" filter={`url(#${filterId})`} />
    </svg>
  );
}
