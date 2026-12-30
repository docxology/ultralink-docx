# Versioning and releases

UltraLink uses CalVer for new development. The current candidate is
`2026.12.29`. The calendar format is `YYYY.MM.DD`. In npm and Python
package versions, omit leading zeroes from the month and day. For example,
January 3, 2027 becomes `2027.1.3`. Use the same numeric date throughout
the metadata. Reserve zero padding for display dates. For intermediate npm
builds use a prerelease suffix such as `-rc.1`.

Synchronize the npm package and lockfile root, Python metadata, CodeMeta,
citation, manuscript configuration and planned changelog entry. Leave all
dependency versions and existing release identities intact during a date change.

Before release, regenerate the documentation and run the tests. Add notes under
`docs/releases/` and tag only with maintainer authorization. Preserve published
tags and DOIs, including the original [0.1.0 release notes](../releases/v0.1.0.md).
