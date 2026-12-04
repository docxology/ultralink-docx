# Security Policy

## Supported Versions

UltraLink is currently in early development. We provide security updates for the following versions:

| Version | Supported          |
| ------- | ------------------ |
| 0.1.x   | :white_check_mark: |

## Reporting a Vulnerability

Report suspected vulnerabilities privately by emailing
[Daniel Ari Friedman](mailto:DanielAriFriedman@gmail.com). Include a
description, steps to reproduce the issue, its potential impact, and any
suggested mitigations. Keep the report private while the maintainers work on
a resolution.

We aim to acknowledge receipt within 24 hours, provide an estimated timeline,
and keep you updated.

## Library behavior

The [UltraLink package](../../package.json) exports an in-process graph API.
Entity creation checks for duplicate IDs by default, and adding a relationship
checks that both endpoints exist. The application validates incoming data and
enforces its own access and data policies.

[Full Blob](../../src/lib/exporters/full-blob.js) bundles graph data in several
formats. The `compressed` option on `toFullBlob()` returns the bundle as a JSON
string. Apply encryption through your application's storage or transport when
the bundle contains sensitive data.

[HTML Website exports](../deployment/README.md) include graph data in static
files. Set a Content Security Policy through your static host if needed, and
verify that it works with the assets in the generated site.

## Deployment practices

- Keep UltraLink and its dependencies current. Review dependency advisories for
  the versions you deploy.
- If you add an API, authenticate clients, limit exposure, and authorize
  graph queries, edits, and exports.
- Use HTTPS for network delivery and protect sensitive export files in storage.
  Inspect all files and remove sensitive data from the graph before exporting
  a site for public access.
- Log security-relevant events in the application or hosting layer and limit
  access to those logs.

See the [architecture proposal](security-architecture.md) for conceptual
designs for application-side controls.
