# docxology public-repository standard (v0.1.0)

UltraLink applies the docxology public-repository standard to a Node.js
library. The [profile](../compliance_profile.yaml) lists repository surfaces.
The [local verification guide](verification.md) describes the available
checks and their limits. The manuscript also uses [Docxology Template](manuscript-build.md).

Requirement words: **MUST** = required (checker failure if absent),
**SHOULD** = recommended (checker warning if absent).

## 1. Scope

- Applies to every public `docxology/*` repository, including template
  exemplars, software packages, data/analysis projects, and manuscripts.
- Private repositories SHOULD follow the same layout and checks, except that
  publication, release, and public documentation steps are disabled and private
  sources are never published.
- Repositories with a different primary language (for example Node/TypeScript)
  MUST still provide the documentation, manuscript, versioning, test, and CI
  surfaces; the Python-specific checker rules MAY be satisfied by equivalent
  scripts and declared in `compliance_profile.yaml`.

## 2. Required root files

| File | Requirement | Purpose |
| --- | --- | --- |
| `README.md` | MUST | Front door; MUST mention docs (`docs/`), tests, license, and citation |
| `LICENSE` | MUST | UltraLink uses the [MIT License](../LICENSE) |
| `CITATION.cff` | MUST | CFF 1.2.0 with `title`, `authors`, `license`, `repository-code`, `version` |
| `CHANGELOG.md` | MUST | Keep a Changelog format; newest released heading matches the package version; keeps `Unreleased` (SHOULD) |
| `AGENTS.md` | MUST | Working rules for human and AI contributors |
| `CONTRIBUTING.md` | MUST | Development setup, contribution workflow, checks, release steps |
| `pyproject.toml` | MUST | PEP 621 metadata declaring `[project].version` and dependencies (other stacks: equivalent manifest plus documented mapping) |
| `codemeta.json` | SHOULD | CodeMeta software metadata |
| `compliance_profile.yaml` | SHOULD | Declarative inventory of project requirements |
| `run.sh` | SHOULD | Convenience entry point for common checks |

## 3. `docs/` layout

Every repository MUST keep its documentation under `docs/`:

| Path | Requirement | Purpose |
| --- | --- | --- |
| `docs/README.md` | MUST | Documentation front door and map |
| `docs/documentation-index.md` | MUST | Complete index of documents |
| `docs/repository-standard.md` | MUST | Repository-specific or inherited standard it abides by |
| `docs/verification.md` | MUST | Exact reproducible verification commands and what they prove |
| `docs/guides/*.md` | MUST (≥2) | Task-oriented guides (getting started, testing, rendering, release, …) |
| `docs/manuscript/` | MUST | Canonical manuscript sources (Section 4) |
| `docs/api/` | MUST | API reference (Section 5) |
| `docs/releases/*.md` | SHOULD | Release notes per version |
| `docs/architecture.md` | SHOULD | How the repository is structured |

Relative links in Markdown SHOULD resolve to tracked files; repositories SHOULD
run a local link check in CI.

## 4. `docs/manuscript/` contract

Standalone public repositories carry their manuscript sources under
`docs/manuscript/`:

| Path | Requirement | Purpose |
| --- | --- | --- |
| `docs/manuscript/README.md` | MUST | How the manuscript is built, validated, and rendered |
| `docs/manuscript/config.yaml` | MUST | `paper.title`, `paper.version`, `authors` (non-empty), `files` (ordered list, non-empty), `publication` (SHOULD) |
| `docs/manuscript/references.bib` | MUST | Non-empty BibTeX bibliography |
| `docs/manuscript/<section>.md` | MUST | Every file listed in `files` exists, is non-empty, and stays inside `docs/manuscript/` |
| `docs/manuscript/figures/` | SHOULD | Figure assets or figure registry |

Additional rules:

- No unresolved result placeholders such as `{{token}}` or `<<TOKEN>>` may
  remain in manuscript sections.
- Rendered output belongs under `output/manuscript/` (ignored, regenerable) and
  MUST include a deterministic `render_manifest.json` with SHA-256 digests of
  sources, bibliography, config, and outputs.
- [The local manuscript checker](../.github/checks/render_manuscript.py) MUST
  validate, render, and verify (`--check`) the manuscript offline.
- `config.yaml` metadata is compatible with the rendering pipeline in
  `docxology/template`; repositories migrating from the template MUST keep the
  hydrated sources and figure/evidence registries consistent with what the
  rendered manuscript claims.

## 5. API documentation

The [API index](api/README.md) and [shipped reference](api/shipped.md) are
maintained by hand. Compare examples with the [package entry](../src/index.js)
and [graph methods](../src/ultralink.js), then run them in the locked checkout.
Label proposed interfaces as design drafts.

## 6. Tests and local verification

Verification is local. GitHub Actions is disabled for this repository.
The tracked workflow definitions describe possible jobs and provide no
evidence that those jobs ran.

- `tests/` MUST contain at least one real test file (`test_*.py` or
  `*_test.py`, or an equivalent documented suite for other stacks).
- Tests MUST use real files/fixtures or crafted temporary data; mocking the
  behavior under test is prohibited for conformance-critical paths.
- `.github/workflows/` MUST contain at least one workflow that invokes the test
  suite.
- CI SHOULD also check version consistency, API-doc freshness, manuscript
  validation/rendering, and the compliance audit itself.
- Test results and commands SHOULD be summarized in `docs/verification.md`.

## 7. Versioning and releases

- The project MUST declare a version in `pyproject.toml` matching either
  Semantic Versioning (`MAJOR.MINOR.PATCH`, optional pre-release/build suffix)
  or calendar versioning (`YYYY.MM.DD` with optional `.N`).
- The version MUST be consistent across:
  1. `pyproject.toml` → `[project].version`
  2. `package.json` → `version`
  3. `CITATION.cff` → `version`
  4. newest released `CHANGELOG.md` heading
- `CHANGELOG.md` MUST follow Keep a Changelog and SHOULD keep an `Unreleased`
  section.
- Releases SHOULD add `docs/releases/v<version>.md` and record validation
  evidence. Tags and public releases MUST NOT be moved or deleted; DOI/Zenodo
  or alphaXiv actions require explicit maintainer authorization.
- Private repositories still track versions and changelogs but MUST NOT publish
  releases, DOIs, or rendered outputs.

## 8. Licensing, citation, and integrity

- UltraLink’s license metadata must match the [MIT License](../LICENSE).
- `CITATION.cff` MUST carry accurate title, authors, repository code, license,
  and version; DOIs MUST NOT be invented.
- `AGENTS.md` MUST prohibit secrets in tracked files, force-pushes, moving
  tags, bypassing failing gates, and hand-editing generated artifacts.
- Repositories MUST NOT retain machine-local absolute paths (`/Users/<name>/`,
  `/home/<name>/`) in tracked public outputs.

## 9. Relationship to `docxology/template`

`docxology/template` is the manuscript-rendering and research-codebase
meta-repo. Compliance with its conventions means, at minimum:

- the documentation, manuscript, API, test, versioning, and CI surfaces above
  exist and are verifiable offline;
- `docs/manuscript/` sources and rendering metadata are valid and consistent
  with the paper version and provenance;
- generated artifacts are reproducible and never hand-edited;
- repository layout stays composable so the template's pipeline, publishing
  scripts, and fleet sweeps can inspect any repository uniformly.

## 10. Local checks

Follow [verification](verification.md) for the JavaScript suite, repository
contract tests and manuscript checks. Review the remaining checklist items
manually. The contract tests cover selected requirements only.

Discovery issues across the fleet use five severity labels in the title prefix:

| Severity | Meaning |
| --- | --- |
| `[critical]` | Security, data loss, broken release, or invalid publication claim |
| `[major]` | Missing required standard surface, failing tests/render, incorrect core behavior |
| `[medium]` | Substantive documentation, API, versioning, or test gap |
| `[minor]` | Narrow clarity, metadata, or hygiene improvement |
| `[ambitious]` | Larger composability, automation, or research capability worth pursuing |

## 11. Checklist

- [ ] README, LICENSE, CITATION.cff, CHANGELOG.md, AGENTS.md, CONTRIBUTING.md, pyproject.toml
- [ ] docs/README.md, docs/documentation-index.md, docs/repository-standard.md, docs/verification.md
- [ ] docs/guides/ (≥2), docs/releases/, docs/manuscript/, docs/api/
- [ ] docs/manuscript/config.yaml valid; sections and references present; no placeholders
- [ ] Check the version, review the API reference, render the manuscript and verify the manifest
- [ ] Run the local tests in `tests/` and record the results
- [ ] Version consistent in pyproject, package, CITATION.cff, CHANGELOG.md
- [ ] `python3 -m pytest -q tests/test_repository_standard.py` passes
