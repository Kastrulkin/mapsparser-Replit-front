"""Keep the existing dispatch owner responsive while unrelated worker jobs run."""
import logging
import threading


def email_sync_sender_scope(pending_sender_ids: list[str]) -> tuple[str | None, list[str]]:
    """Refresh the oldest due mailbox first. Defer all others until their own sync."""
    if not pending_sender_ids:
        return None, []  # Normal idle mailbox monitoring.
    if any(not item.strip() for item in pending_sender_ids):
        raise ValueError("missing sender scope")
    first, *deferred = dict.fromkeys(pending_sender_ids)
    return first, deferred


class SerializedDispatchLoop:
    def __init__(self, callback, *, interval=10):
        self.callback = callback
        self.interval = interval
        self._tick_lock = threading.Lock()
        self._start_lock = threading.Lock()
        self._stop = threading.Event()
        self._thread = None

    def tick(self):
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
            if self._thread is not None and self._thread.is_alive():
                return self._thread
            self._thread = threading.Thread(target=self.run, name='outreach-native-dispatch', daemon=True)
            self._thread.start()
            return self._thread

    def request_stop(self):
        self._stop.set()

    def stop(self):
        """Wake the idle thread and drain its active callback before returning."""
        self.request_stop()
        thread = self._thread
        if thread is not None and thread is not threading.current_thread():
            thread.join()
