# Maintaining the UltraLink manuscript

Use the [source index](README.md) for section order. Keep the manuscript
text in the numbered Markdown files and maintain renderer settings and
citations in [config.yaml](config.yaml) and [references.bib](references.bib).

When editing the evidence or methods, run the local redwood and grove
fixture in the [graph walkthrough](../getting-started/quick-start.md).
Check that JSON, GraphML, and CSV each preserve two entities and the
directed `grows_at` edge. Record the Node runtime and keep claims within
the measured scope described in [Limits and reuse](04_limits.md).

Follow the [pinned build](../manuscript-build.md) in a disposable checkout.
Run the render and validation stages, then review both PDF and HTML for
the results table and citations. Keep generated artifacts in the
registered checkout's `output/` directory.
