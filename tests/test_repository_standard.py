"""Repository-standard sanity tests for compliance-ultralink-docx."""

from hashlib import sha256
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_required_docs_exist() -> None:
    for rel in (
        "docs/README.md",
        "docs/repository-standard.md",
        "docs/documentation-index.md",
        "docs/verification.md",
        "docs/manuscript/config.yaml",
        "docs/manuscript/references.bib",
        "docs/api/README.md",
    ):
        assert (ROOT / rel).is_file(), rel


def test_manuscript_renderers_and_readme_share_one_section_order() -> None:
    manuscript = ROOT / "docs/manuscript"
    config = (manuscript / "config.yaml").read_text(encoding="utf-8")
    readme = (manuscript / "README.md").read_text(encoding="utf-8")
    numbered = sorted(path.name for path in manuscript.glob("[0-9]*.md"))
    entries = re.search(r"^files:\n((?:  - .+\n?)+)", config, re.MULTILINE)
    assert entries
    assert [line[4:] for line in entries[1].splitlines()] == numbered
    assert re.findall(r"\]\((\d[^/()]+\.md)\)", readme) == numbered
    sections = [path.split("_", 1)[1] for path in numbered]
    assert sections.index("introduction.md") < sections.index("design.md")
    assert sections.index("results.md") < sections.index("discussion.md") < sections.index("limits.md")


def test_kif_exports_keep_the_system_spelling() -> None:
    systems = ROOT / "output/systems"
    paths = list(systems.glob("*/kif/*.kif"))
    assert {path.parents[1].name for path in paths} >= {
        "ActiveInferenceLab", "DesertEcosystem", "ResearchTeam", "USAHistory"
    }
    assert len({str(path).casefold() for path in paths}) == len(paths)
    for path in paths:
        assert path.stem == path.parents[1].name


def test_license_metadata_matches_the_distribution() -> None:
    assert (ROOT / "LICENSE").read_text(encoding="utf-8").startswith("MIT License")
    assert json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["license"] == "MIT"
    assert json.loads((ROOT / "codemeta.json").read_text(encoding="utf-8"))["license"] == "https://spdx.org/licenses/MIT"
    assert "license: MIT" in (ROOT / "CITATION.cff").read_text(encoding="utf-8").splitlines()
    for path in ("License.md", "docs/repository-standard.md"):
        assert re.search(r"\[MIT License\]\((?:\.\./)?LICENSE\)", (ROOT / path).read_text(encoding="utf-8"))


def test_current_guide_points_to_source_and_local_checks() -> None:
    for path in ("docs/faq.md", "docs/guides/api-user-guide.md"):
        text = (ROOT / path).read_text(encoding="utf-8")
        assert "installation-guide.md" in text
        assert not re.search(r"\b(?:npm (?:i|install)|yarn add) ultralink\b", text)
    assert "on npm" not in (ROOT / "CITATION.cff").read_text(encoding="utf-8")
    for path in (
        "docs/guides/api-user-guide.md",
        "docs/troubleshooting/troubleshooting.md",
        "docs/tutorials/llm-getting-started.md",
    ):
        assert "Historical design draft" in (ROOT / path).read_text(encoding="utf-8")[:250]
    guide = (ROOT / "docs/verification.md").read_text(encoding="utf-8")
    assert "GitHub Actions is disabled" in guide
    assert "npm test" in guide
    scripts = re.findall(r"^python3 (?:-m pytest -q )?(\S+\.py)", guide, re.MULTILINE)
    assert set(scripts) >= {"tests/test_repository_standard.py", ".github/checks/render_manuscript.py"}
    for script in scripts:
        assert (ROOT / script).is_file()
    for path in ("docs/verification.md", "docs/repository-standard.md", "compliance_profile.yaml"):
        text = (ROOT / path).read_text(encoding="utf-8")
        assert "check_compliance.py" not in text and "build_api_docs.py" not in text


def test_archived_guide_inventory() -> None:
    """Preserve the historical sources and account for every reference separately."""
    archive = ROOT / "docs/archive/guides"
    original = {
        "EXAMPLES.md": "3de520e3e3e2ec18de210275b9f51f9404794970d3b300f1f4c7a616c6573469",
        "INSTALLATION.md": "e9c0705a852aaaee09263ff5bec993baa081e6e87e213556c99f01304574eb8d",
    }
    profile = (ROOT / "compliance_profile.yaml").read_text(encoding="utf-8")
    sections = re.findall(r"^links:\n((?:[ \t]+[^\n]*\n)+)", profile, re.MULTILINE)
    assert sections == ["  exclude:\n" + "".join(f"    - docs/archive/guides/{name}\n" for name in original)]

    missing = set()
    for name, digest in original.items():
        text = (archive / name).read_text(encoding="utf-8")
        assert sha256(text.encode("utf-8")).hexdigest() == digest, name
        targets = re.findall(r"!?\[[^\]\n]*\]\(([^)\n]+)\)", text)
        if name == "EXAMPLES.md":
            assert len(targets) == 34
            assert sum(t.startswith("examples/images/") and t.endswith(".png") for t in targets) == 28
            assert sum(t.startswith("./examples/templates/") and t.endswith(".js") for t in targets) == 4
            assert {"./examples/", "./examples/README.md"} <= set(targets)
            missing.update(targets)
        else:
            assert len(targets) == 11
            headings = re.findall(r"^#{2,3} (.+)$", text, re.MULTILINE)
            anchors = {"#" + heading.lower().replace(".", "").replace(" ", "-") for heading in headings}
            assert len(set(targets[:8])) == 8 and set(targets[:8]) <= anchors
            assert targets[8:] == [
                "https://nodejs.org/",
                "docs/troubleshooting/troubleshooting.md",
                "https://github.com/docxology/ultralink-docx/issues",
            ]
            missing.add(targets[9])
            assert "has no published\nbrowser bundle (`dist/`)" in text

    assert len(missing) == 35
    for target in missing:
        path = archive / target
        assert not path.exists() and not path.is_symlink(), f"Review restored archive target: {target}"

    index = (archive / "README.md").read_text(encoding="utf-8")
    for target in (
        "../../examples/README.md",
        "../../../examples/README.md",
        "../../troubleshooting/README.md",
        "../../troubleshooting/troubleshooting.md",
        "../../getting-started/installation-guide.md",
    ):
        assert f"]({target})" in index and (archive / target).is_file()
