"""Gmail reads keep progressing while a legacy send/reply cycle is blocked."""
import ast
import threading
from pathlib import Path
from services.outreach_dispatch_loop import SerializedDispatchLoop


def test_native_gmail_read_loop_does_not_wait_for_legacy_cycle(monkeypatch):
    from services import outreach_mail_history
    source = Path(__file__).resolve().parents[1] / 'src/worker.py'
    tree = ast.parse(source.read_text())
    callback = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == '_sync_gmail_history_cycle')
    namespace = {}
    exec(compile(ast.Module(body=[callback], type_ignores=[]), str(source), 'exec'), namespace)
    entered = threading.Event()
    release = threading.Event()
    checked = threading.Event()
    monkeypatch.setattr(outreach_mail_history, 'sync_due_connection', lambda: checked.set())
    def legacy():
        entered.set()
        release.wait(3)
    legacy_loop = SerializedDispatchLoop(legacy, interval=0.01)
    mail_loop = SerializedDispatchLoop(namespace['_sync_gmail_history_cycle'], interval=0.01)
    try:
        legacy_loop.start()
        assert entered.wait(1)
        mail_loop.start()
        assert checked.wait(1)
        assert not release.is_set()
        start = next(node for node in ast.walk(tree) if isinstance(node, ast.If) and ast.unparse(node.test) == "__name__ == '__main__'")
        dispatcher = next(node for node in start.body if isinstance(node, ast.If) and ast.unparse(node.test) == "_worker_role_enabled('dispatcher')")
        assert '_OUTREACH_MAIL_LOOP.start()' in ast.unparse(dispatcher)
        shutdown = next(node for node in tree.body if isinstance(node, ast.FunctionDef) and node.name == '_request_worker_shutdown')
        assert '_OUTREACH_MAIL_LOOP.request_stop()' in ast.unparse(shutdown)
        assert '_OUTREACH_MAIL_LOOP.stop()' in ast.unparse(start)
    finally:
        release.set()
        mail_loop.stop(timeout=2)
        legacy_loop.stop(timeout=2)
