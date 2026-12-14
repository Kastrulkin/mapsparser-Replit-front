import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useChatAutoScroll } from './useChatAutoScroll';

it('opens the listing approval at the top and resumes following the working chat on exit', async () => {
  const node = document.createElement('div');
  Object.defineProperty(node, 'scrollHeight', { value: 1400 });
  const view = renderHook(({ review, count }) => useChatAutoScroll('pilot', count, review), {
    initialProps: { review: false, count: 2 },
  });
  act(() => view.result.current.ref(node));
  expect(node.scrollTop).toBe(1400);

  act(() => view.result.current.ref(null));
  view.rerender({ review: true, count: 2 });
  act(() => view.result.current.ref(node));
  await act(async () => { node.append('Посмотреть и поручить'); });
  expect(node.scrollTop).toBe(0);
  node.scrollTop = 130;
  view.rerender({ review: true, count: 3 });
  await act(async () => { node.append('Статус поручения'); });
  expect(node.scrollTop).toBe(130);

  act(() => view.result.current.ref(null));
  view.rerender({ review: false, count: 3 });
  act(() => view.result.current.ref(node));
  expect(node.scrollTop).toBe(1400);
  expect(view.result.current.readingHistory).toBe(false);
});
