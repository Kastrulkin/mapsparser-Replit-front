import { useCallback, useLayoutEffect, useRef, useState } from 'react';

/** Keep following replies unless the reader deliberately leaves the bottom. */
export function useChatAutoScroll(conversationKey: string | null | undefined, messageCount = 0, startAtTop = false) {
  const element = useRef<HTMLDivElement | null>(null);
  const following = useRef(true);
  const cleanup = useRef<(() => void) | undefined>();
  const [readingHistory, setReadingHistory] = useState(false);
  const [hasNewMessages, setHasNewMessages] = useState(false);
  const previousCount = useRef(messageCount);
  const previousConversation = useRef(conversationKey);
  const follow = useCallback(() => {
    const node = element.current;
    if (node && following.current) node.scrollTop = node.scrollHeight;
  }, []);
  const scrollToLatest = useCallback(() => {
    following.current = true;
    setReadingHistory(false);
    setHasNewMessages(false);
    follow();
  }, [follow]);
  const ref = useCallback((node: HTMLDivElement | null) => {
    cleanup.current?.();
    cleanup.current = undefined;
    element.current = startAtTop ? null : node;
    if (!node) return;
    if (startAtTop) {
      // The listing summary and approval are above the details, even while they load.
      node.scrollTop = 0;
      following.current = true;
      setReadingHistory(false);
      setHasNewMessages(false);
      return;
    }
    const onScroll = () => {
      following.current = node.scrollHeight - node.clientHeight - node.scrollTop <= 48;
      setReadingHistory(!following.current);
      if (following.current) setHasNewMessages(false);
    };
    node.addEventListener('scroll', onScroll, { passive: true });
    node.addEventListener('load', follow, true);
    const mutations = new MutationObserver(follow);
    mutations.observe(node, { childList: true, subtree: true, characterData: true });
    const resize = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(follow);
    resize?.observe(node);
    cleanup.current = () => {
      node.removeEventListener('scroll', onScroll);
      node.removeEventListener('load', follow, true);
      mutations.disconnect();
      resize?.disconnect();
    };
    follow();
  }, [follow, startAtTop]);
  useLayoutEffect(() => {
    if (previousConversation.current !== conversationKey) {
      previousConversation.current = conversationKey;
      scrollToLatest();
    } else if (messageCount > previousCount.current && !following.current) {
      setHasNewMessages(true);
    }
    previousCount.current = messageCount;
    follow();
  }, [conversationKey, messageCount, follow, scrollToLatest]);
  useLayoutEffect(() => () => cleanup.current?.(), []);
  return { ref, readingHistory, hasNewMessages, scrollToLatest };
}
