import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { PromotionKey } from '@/content/promotionContent';
import { PromotionDirectionPreview } from './PromotionDirectionPreview';
import { PromotionIllustration } from './PromotionIllustration';

afterEach(cleanup);

const directionImageCases: Array<{ direction: PromotionKey; accessibleName: RegExp; fileName: string }> = [
  { direction: 'maps', accessibleName: /Геомаркетинг LocalOS/, fileName: 'maps-geomarketing.png' },
  { direction: 'bloggers', accessibleName: /Работа с местными блогерами/, fileName: 'local-bloggers.png' },
  { direction: 'partners', accessibleName: /Локальные партнёрства/, fileName: 'local-partnerships.png' },
];

describe('promotion hero images', () => {
  it('uses the supplied infographic on the Russian home page', () => {
    render(<PromotionIllustration direction="home" />);
    expect(screen.getByRole('img', { name: /Инфографика LocalOS/ })).toHaveAttribute(
      'src',
      expect.stringContaining('home-infographic.png'),
    );
  });

  it.each(directionImageCases)('uses the supplied Russian image for $direction', ({ direction, accessibleName, fileName }) => {
    render(<PromotionDirectionPreview direction={direction} english={false} />);
    expect(screen.getByRole('img', { name: accessibleName })).toHaveAttribute(
      'src',
      expect.stringContaining(fileName),
    );
  });

  it('keeps the existing localized previews for non-Russian pages', () => {
    render(<PromotionDirectionPreview direction="maps" english />);
    expect(screen.queryByRole('img', { name: /Геомаркетинг LocalOS/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Maps, reviews and posts')).toBeInTheDocument();
  });
});
