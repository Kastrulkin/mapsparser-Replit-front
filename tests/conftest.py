"""
Общая конфигурация pytest.
- PYTHONPATH: src в пути для импорта worker, main, pg_db_utils и т.д.
- Детекция Docker: реальная проверка docker daemon (ping); skip только если Docker недоступен.
- Postgres (testcontainers) и запуск миграций для gate-тестов /api/client-info.
"""
import os
import pytest
import subprocess
import sys
from pathlib import Path

# Добавляем src в PYTHONPATH, чтобы можно было `import worker, parser_interception, main`
PROJECT_ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))


# sys.addaudithook cannot be unregistered. Run each guarded unittest module
# in its own interpreter so its prohibitions cannot affect Docker teardown.
AUDITED_WORKER_MODULES = {
    "test_worker_apify_ipc_safety.py",
    "test_worker_failure_reason_safety.py",
    "test_worker_parser_artifact_safety.py",
    "test_worker_parser_diagnostic_logs.py",
    "test_worker_proxy_diagnostic_safety.py",
}


class AuditedWorkerModule(pytest.Module):
    def collect(self):
        def run_guarded_suite():
            subprocess.run(
                [sys.executable, "-m", "unittest", "-v", f"tests.{self.path.stem}"],
                cwd=PROJECT_ROOT,
                check=True,
                timeout=120,
            )

        yield pytest.Function.from_parent(self, name=self.path.stem, callobj=run_guarded_suite)


@pytest.hookimpl(tryfirst=True)
def pytest_pycollect_makemodule(module_path, parent):
    if module_path.parent == PROJECT_ROOT / "tests" and module_path.name in AUDITED_WORKER_MODULES:
        return AuditedWorkerModule.from_parent(parent, path=module_path)


def _docker_available() -> bool:
    """Проверка доступности Docker daemon (реальная, не флаги)."""
    try:
        import docker
        client = docker.from_env()
        client.ping()
        return True
    except Exception:
        return False


def _run_flask_db_upgrade(project_root: Path, database_url: str) -> None:
    """Выполнить flask db upgrade с заданным DATABASE_URL (для testcontainers)."""
    env = os.environ.copy()
    env["DATABASE_URL"] = database_url
    env.setdefault("FLASK_APP", "src.main:app")
    env["PYTHONPATH"] = os.pathsep.join([str(project_root / "src"), str(project_root)])
    result = subprocess.run(
        [sys.executable, "-m", "flask", "db", "upgrade"],
        cwd=str(project_root),
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"flask db upgrade failed (exit {result.returncode}). "
            f"Install: pip install -r requirements.test.txt (flask-migrate, flask-sqlalchemy). "
            f"stderr: {result.stderr or result.stdout}"
        )


@pytest.fixture(scope="module")
def postgres_container():
    """
    PostgreSQL через testcontainers. Один раз на модуль.
    Skip только если Docker реально недоступен (docker.from_env().ping()).
    """
    local_dsn = os.getenv('LOCALOS_TEST_POSTGRES_DSN', '')
    if local_dsn:
        from urllib.parse import urlsplit
        from types import SimpleNamespace
        parsed = urlsplit(local_dsn)
        if parsed.hostname not in {'127.0.0.1', 'localhost'} or not parsed.path.startswith('/localos_max_qa_'):
            pytest.fail('LOCALOS_TEST_POSTGRES_DSN must point to a disposable loopback localos_max_qa_ database')
        import psycopg2
        connection = psycopg2.connect(local_dsn)
        connection.close()
        yield SimpleNamespace(get_connection_url=lambda: local_dsn)
        return
    if not _docker_available():
        pytest.skip("Docker daemon unavailable (docker.from_env().ping() failed)")
    try:
        from testcontainers.postgres import PostgresContainer
    except ImportError as e:
        pytest.skip(f"testcontainers not available: {e}")
    with PostgresContainer("pgvector/pgvector:0.8.0-pg16-trixie") as postgres:
        yield postgres


@pytest.fixture(scope="module")
def run_migrations(postgres_container):
    """
    Выполнить flask db upgrade перед тестами, чтобы в БД были
    users, businesses, parsequeue, businessmaplinks и др.
    Зависит от postgres_container (тот же модуль).
    """
    raw_url = postgres_container.get_connection_url()
    dsn = raw_url.replace("postgresql+psycopg2://", "postgresql://", 1) if "postgresql+psycopg2" in raw_url else raw_url
    _run_flask_db_upgrade(PROJECT_ROOT, dsn)
    yield
