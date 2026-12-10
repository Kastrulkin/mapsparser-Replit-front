"""Keep the existing dispatch owner responsive while unrelated worker jobs run."""
import logging
import threading


class SerializedDispatchLoop:
    def __init__(self, callback, *, interval=10):
        self.callback = callback
        self.interval = interval
        self._tick_lock = threading.Lock()
        self._start_lock = threading.Lock()
        self._stop = threading.Event()
        self._thread = None

    def tick(self):
        if self._stop.is_set():
            return False
        # Legacy call sites and the dedicated loop share one owner in this worker.
        if not self._tick_lock.acquire(blocking=False):
            return False
        try:
            if self._stop.is_set():
                return False
            self.callback()
            return True
        finally:
            self._tick_lock.release()

    def run(self):
        while not self._stop.is_set():
            try:
                self.tick()
            except Exception:
                logging.getLogger(__name__).exception('Outreach dispatch cycle failed')
            self._stop.wait(self.interval)

    def start(self):
        with self._start_lock:
            if self._stop.is_set():
                return None
            if self._thread is not None and self._thread.is_alive():
                return self._thread
            self._thread = threading.Thread(target=self.run, name='outreach-native-dispatch', daemon=True)
            self._thread.start()
            return self._thread

    def request_stop(self):
        """Stop admission; an already running cycle keeps ownership until done."""
        self._stop.set()

    def stop(self, timeout=None):
        """Drain the existing owner without killing a provider call."""
        self.request_stop()
        thread = self._thread
        if thread is not None and thread is not threading.current_thread():
            thread.join(timeout)
        return thread is None or not thread.is_alive()


_EMAIL_SYNC_SCOPE_LOCK = threading.Lock()
_LAST_EMAIL_SYNC_SENDER_ID = None


def email_sync_sender_scope(pending_sender_ids):
    """Rotate the single sync owner; defer every other account for this cycle."""
    global _LAST_EMAIL_SYNC_SENDER_ID
    ordered = list(dict.fromkeys(pending_sender_ids))
    with _EMAIL_SYNC_SCOPE_LOCK:
        if not ordered:
            return None, []
        index = ((ordered.index(_LAST_EMAIL_SYNC_SENDER_ID) + 1) % len(ordered)
                 if _LAST_EMAIL_SYNC_SENDER_ID in ordered else 0)
        selected = ordered[index]
        _LAST_EMAIL_SYNC_SENDER_ID = selected
        return selected, [sender for sender in ordered if sender != selected]
