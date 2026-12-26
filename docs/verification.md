# Verification — ultralink-docx

Run these checks from a clean checkout with Node.js 22+ and Python 3 for the repository-standard contract test:

```bash
npm ci
npm test
python3 -m pytest -q tests/test_repository_standard.py
```

| Surface | Verified by |
| --- | --- |
| JavaScript library | `npm test` (unit, integration, and system export suites under `tests/`) |
| Standard contract | `tests/test_repository_standard.py` checks required docs and manuscript config |
| Manuscript sources | `docs/manuscript/config.yaml` lists `00_abstract.md`, `01_design.md`, `02_methods.md`, `03_results.md`, `04_limits.md`, `99_references.md`; all present and placeholder-free |
| Documentation | `docs/` index and local links |
| Versioning | `0.1.0` in `package.json`, `pyproject.toml`, `CITATION.cff`, and `CHANGELOG.md` |
| CI | `.github/workflows/ci.yml` runs the npm test suite and the repository-standard test |

## Expected results

The npm and Python contract suites pass; `check_compliance.py --root .`
reports all required checks passed.
