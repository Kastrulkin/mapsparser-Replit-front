from services.browser_engine.publication_journal import PublicationJournal, canonical_hash
import pytest


def test_click_fence_survives_restart_and_refuses_second_submit(tmp_path):
    directory = tmp_path/'attempts'; attempt='ab12ef34-1234-5678-9012-123456789012'
    journal=PublicationJournal(directory)
    record={'state':'submission_started','fingerprint':canonical_hash({'text':'approved text'})}
    assert journal.begin(attempt,record) is True
    assert PublicationJournal(directory).begin(attempt,record) is False
    assert PublicationJournal(directory).read(attempt)==record
    assert journal.path(attempt).stat().st_mode & 0o777 == 0o600


def test_receipt_replaces_fence_atomically_but_never_removes_it(tmp_path):
    journal=PublicationJournal(tmp_path/'attempts'); attempt='ab12ef34-1234-5678-9012-123456789012'
    assert journal.begin(attempt,{'state':'submission_started'})
    receipt={'state':'accepted','provider_post_id':'provider-123'}
    journal.save(attempt,receipt)
    assert journal.read(attempt)==receipt
    assert not journal.begin(attempt,{'state':'another_click'})
    assert not list(journal.directory.glob('*.tmp'))


def test_rejects_nonprivate_directory_and_path_traversal(tmp_path):
    directory=tmp_path/'attempts';directory.mkdir(mode=0o755)
    with pytest.raises(PermissionError):PublicationJournal(directory)
    directory.chmod(0o700);journal=PublicationJournal(directory)
    with pytest.raises(ValueError):journal.read('../../another-profile')
