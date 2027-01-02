from check_en_dash import main


def test_en_dash_fails_and_hyphen_passes(tmp_path):
    f = tmp_path / "a.tex"
    f.write_text("pages 10-20\n")
    assert main([str(tmp_path)]) == 0
    f.write_text("pages 10\u201320\n")
    assert main([str(tmp_path)]) == 1


def test_empty_directory_does_not_pass(tmp_path):
    assert main([str(tmp_path)]) == 1
