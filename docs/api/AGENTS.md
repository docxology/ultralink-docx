# Maintaining the API reference

Use the API index to navigate, the [shipped reference](shipped.md) for
contracts, and the usage guide for runnable examples.
[API index](README.md) · [Usage guide](../API_USAGE.md#getting-started)

Check public exports and method signatures before changing examples. Use
`const { UltraLink } = require('.')` in a CommonJS file at the checkout
root. Verify argument order, return values and defaults against the code.
[Package entry point](../../src/index.js) · [Graph class](../../src/ultralink.js)

Keep the temporal history and snapshot examples labeled as design sketches.
Run changed runnable snippets against a locked checkout.
[Temporal API design](temporal-api.md) · [Development verification](../contributing/development-setup.md)
