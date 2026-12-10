import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { newAuth } from '@/lib/auth_new';
import { OutreachContinuation } from './OutreachContinuation';

vi.mock('@/lib/auth_new', () => ({
  newAuth: { makeRequest: vi.fn() },
}));

describe('OutreachContinuation demo guard', () => {
  beforeEach(() => {
    vi.mocked(newAuth.makeRequest).mockReset();
  });

  it('does not read live continuation tasks in demo mode', async () => {
    const onTasksChange = vi.fn();
    const view = render(
      <OutreachContinuation businessId="demo-business" demoMode onTasksChange={onTasksChange} />,
    );

    await waitFor(() => expect(onTasksChange).toHaveBeenCalledWith([]));
    expect(newAuth.makeRequest).not.toHaveBeenCalled();
    expect(view.container).toBeEmptyDOMElement();
  });

  it('keeps the live continuation read for authenticated workspaces', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ enabled: false, items: [] });
    render(<OutreachContinuation businessId="live-business" />);

    await waitFor(() => {
      expect(newAuth.makeRequest).toHaveBeenCalledWith(
        '/partnership/continuations?business_id=live-business',
      );
    });
  });
});
