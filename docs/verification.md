# Verify UltraLink locally

GitHub Actions is disabled for this repository. The tracked
[CI](../.github/workflows/ci.yml) and
[manuscript workflow](../.github/workflows/manuscript-validation.yml)
describe jobs that can be run locally. Record the commit and command results
when reviewing changes.

Use the [full Node.js setup](getting-started/installation-guide.md) for the
graphics tests and Python 3.10 or later with pytest for the repository
contract. Run from the checkout root in a disposable output environment.

```bash
npm ci
npm test
python3 -m pytest -q tests/test_repository_standard.py
python3 .github/checks/render_manuscript.py --root . --formats md
python3 .github/checks/render_manuscript.py --root . --check
```

- The JavaScript runner exercises the required unit, integration, system,
  end-to-end and format suites. Performance tests are optional.
- The [repository contract](../tests/test_repository_standard.py) checks
  selected documentation, licensing, filenames and manuscript order.
- The local manuscript commands render Markdown and verify the recorded
  hashes. Follow the [pinned build](manuscript-build.md) for PDF and HTML.
- Review the hand-maintained [API reference](api/shipped.md) against the
  source. The [development guide](contributing/development-setup.md) covers
  focused tests and prerequisites.

A successful local run exits with status zero for each command. Record skips
and outstanding manual checks separately.
