"""Basic executable acceptance check."""

from ogwusearch_ai.cli import main


def test_doctor_reports_integration_pending(capsys) -> None:
    exit_code = main(["doctor"])
    output = capsys.readouterr().out
    assert exit_code == 0
    assert "PENDING (not configured)" in output
    assert "Engineering calculations executed: NO" in output
