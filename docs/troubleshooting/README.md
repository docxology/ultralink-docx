# Troubleshooting UltraLink

This section provides troubleshooting guides and solutions for common issues you might encounter when working with UltraLink.

```mermaid
flowchart TD
    Issues[Common Issues]
    HTML[HTML Exports]
    Install[Installation]
    Format[Format Conversion]
    Vector[Vector Integration]
    Performance[Performance]
    
    Issues --> HTML
    Issues --> Install
    Issues --> Format
    Issues --> Vector
    Issues --> Performance
    
    style Issues fill:#f5f5f5,stroke:#333,stroke-width:2px
    style HTML fill:#d4f1f9,stroke:#333,stroke-width:1px
    style Install fill:#d5e8d4,stroke:#333,stroke-width:1px
    style Format fill:#fff2cc,stroke:#333,stroke-width:1px
    style Vector fill:#ffe6cc,stroke:#333,stroke-width:1px
    style Performance fill:#f8cecc,stroke:#333,stroke-width:1px
```

## Troubleshooting Resources

For dependency errors, check the [source installation guide](../getting-started/installation-guide.md).
For an unknown method, compare your call with the [shipped API](../api/shipped.md)
and [first graph](../getting-started/quick-start.md). The earlier
[troubleshooting draft](troubleshooting.md) also discusses proposed interfaces.

### [HTML Website Export Troubleshooting](./html-website-export.md)

Specific guidance for resolving issues with HTML website exports:

- Styling problems
- Interactive element issues
- Navigation errors
- Resource loading issues
- Browser compatibility problems

## Format-Specific Troubleshooting

For HTML export problems, use the [HTML Website Export Troubleshooting guide](./html-website-export.md).
For data layout and export behavior, see the format references:

- [JSON Format](../formats/JSON_FORMAT.md)
- [GraphML Format](../formats/GRAPHML_FORMAT.md)
- [CSV Format](../formats/CSV_FORMAT.md)
- [Obsidian Format](../formats/OBSIDIAN_FORMAT.md)
- [HTML Website Format](../formats/HTML_WEBSITE_FORMAT.md)
- [Bayesian Network Format](../formats/BAYESIAN_NETWORK_FORMAT.md)
- [KIF Format](../formats/KIF_FORMAT.md)

## Get Help from the Community

If you can't find a solution to your problem in the documentation:

- Check the [FAQ](../faq.md) for answers to common questions
- Get help from the [Community Support](../contributing/community-support.md) resources
- Report issues on the [UltraLink issue tracker](https://github.com/docxology/ultralink-docx/issues)