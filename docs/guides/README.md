# UltraLink Guides

This directory contains practical guides and tutorials for working with UltraLink. These guides provide step-by-step instructions, best practices, and examples to help you get the most out of UltraLink.

```mermaid
flowchart TD
    UL[UltraLink Guides]
    
    subgraph Core[Core Usage]
        API[Shipped JavaScript API]
        Formats[Export Formats]
        Choosing[Choosing Format]
        Perf[Performance]
        Vis[Visualization]
        Migration[Migration Guide]
    end
    
    subgraph LLM[LLM Integration]
        LLMInt[LLM Integration]
        Prompt[Prompt Engineering]
        Security[LLM Security]
        Agents[Autonomous Agents]
    end
    
    subgraph Extend[Extending UltraLink]
        Custom[Custom Exporters]
    end
    
    UL --> Core
    UL --> LLM
    UL --> Extend
    
    style UL fill:#f5f5f5,stroke:#333,stroke-width:2px
    style Core fill:#d4f1f9,stroke:#333,stroke-width:1px
    style LLM fill:#d5e8d4,stroke:#333,stroke-width:1px
    style Extend fill:#fff2cc,stroke:#333,stroke-width:1px
```

## Core Usage Guides

### [Shipped JavaScript API](../api/shipped.md)
Use the [API usage guide](../API_USAGE.md) for runnable code. The earlier
[API design draft](api-user-guide.md) includes unimplemented proposals.

### [Export Formats Guide](../formats/README.md)
Learn about the various export formats supported by UltraLink and how to use them effectively.

### [Choosing the Right Format](./choosing-format.md)
Guidelines for selecting the most appropriate format for your specific use case.

### [Performance Guide](./performance.md)
Tips and techniques for optimizing performance when working with large knowledge graphs.

### [Visualization Guide](./visualization.md)
Learn how to create effective visualizations of your knowledge graphs using UltraLink's visualization capabilities.

### [Migration Guide](./migration-guide.md)
Instructions for migrating from previous versions of UltraLink or from other knowledge graph systems.

## LLM Integration Guides

### [LLM Integration Guide](./llm-integration.md)
Learn how to integrate UltraLink with language models to enhance your knowledge graphs with AI capabilities.

### [Prompt Engineering Guide](./prompt-engineering.md)
Best practices for crafting effective prompts when using UltraLink with language models.

### [LLM Security Guide](./llm-security.md)
Guidelines for ensuring security and privacy when integrating UltraLink with language models.

### [Autonomous Agents Guide](./autonomous-agents.md)
Learn how to create autonomous agents that can interact with and manipulate UltraLink knowledge graphs.

## Extending UltraLink

### [Custom Exporters Guide](./custom-exporters.md)
Instructions for creating custom exporters to support new formats or specialized output requirements.

## Getting Started

Start with the [first graph](../getting-started/quick-start.md), then
choose an [export format](../formats/README.md). The LLM and extension
guides describe [design proposals](../api/README.md#design-notes).

## Related Documentation

- [API Reference](../api/README.md) - Detailed API documentation
- [Core Features](../core-features/README.md) - Information about UltraLink's core features
- [Formats](../formats/README.md) - Detailed specifications for supported formats
- [Technical Documentation](../technical/README.md) - In-depth technical information 