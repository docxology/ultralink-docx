# Early UltraLink guides

The preserved [project index](INDEX.md), [installation guide](INSTALLATION.md),
and [examples](EXAMPLES.md) describe an earlier checkout. The registry installation
commands in those files are historical. UltraLink is distributed from
the source repository. Avoid installing an unverified package by name.

For current instructions, use [installation from source](../../getting-started/installation-guide.md),
the [first graph walkthrough](../../getting-started/quick-start.md), and the
[documentation index](../../README.md).

## What the archive includes

These two guides retain their original text and paths under the
[archive rules](AGENTS.md). An unfiltered link check finds **35 missing
relative targets** in the preserved text. The maintained documentation
and this index remain in the ordinary link check.

| Original guide | Missing references | Where to look now |
| --- | --- | --- |
| [Examples](EXAMPLES.md) | 28 PNG illustrations under `examples/images/` | These illustrations are absent. The [example guide](../../examples/README.md) describes other examples. |
| [Examples](EXAMPLES.md) | The `examples/` directory, its README and four scripts under `examples/templates/` | Use the [source checkout examples](../../../examples/README.md). They cover different use cases. |
| [Installation](INSTALLATION.md) | One troubleshooting link resolves relative to this archive instead of the documentation root. | Use the [troubleshooting index](../../troubleshooting/README.md). The [earlier design notes](../../troubleshooting/troubleshooting.md) describe proposed interfaces. |

The browser section of the installation guide says that no published
browser bundle is available. The ignored `dist/` directory refers to build
output. Start with the [source installation guide](../../getting-started/installation-guide.md).

The [repository tests](../../../tests/test_repository_standard.py) check
the original guide text, local headings, external URL inventory and all
35 missing targets separately. A newly available file or changed guide
requires a fresh review of this inventory. External URLs are recorded
without requesting them.
