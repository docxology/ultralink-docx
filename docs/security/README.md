# UltraLink security

UltraLink is a Node.js library for working with an in-memory knowledge graph
and exporting graph data. Applications that use it provide authentication,
authorization, encryption, and audit logging. Graph checks, such as rejecting
relationships that refer to missing entities, check graph structure.

## Guides

- [Security policy and deployment practices](security.md) covers data handling,
  export hosting, and private reporting.
- [Security architecture proposal](security-architecture.md) illustrates
  security controls a service built around UltraLink could supply.
- [Static HTML export guide](../deployment/README.md) explains how to inspect the
  files before sharing them.
- [API reference](../api/README.md) lists the interfaces available in the
  current checkout.

## Reporting security issues

Report suspected vulnerabilities privately to
[Daniel Ari Friedman](mailto:DanielAriFriedman@gmail.com). Follow the
[reporting policy](security.md#reporting-a-vulnerability) for what to include.

## Additional resources

- [OWASP Top Ten](https://owasp.org/www-project-top-ten/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [Repository security and advisories](https://github.com/docxology/ultralink-docx/security)
