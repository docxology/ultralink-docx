# Install from source

The locked dependencies require Node.js 22.22.2 or later on the 22.x line,
Node.js 24.15.0 or later on the 24.x line, or Node.js 26.0.0 or later. Install
Node and npm with your usual version manager. For the full environment, run:

```bash
git clone https://github.com/docxology/ultralink-docx.git
cd ultralink-docx
node --version
npm ci
```

The complete development environment includes the locked native
`canvas` dependency. When npm builds it from source, install the
platform's C/C++ toolchain, Python, pkg-config, Cairo and Pango
development packages. The selected canvas features may also use
JPEG, GIF and SVG libraries. [Canvas installation guide](https://github.com/Automattic/node-canvas#compiling)

For the portable JSON, GraphML and CSV checks in a checkout without
graphics build libraries, install the same lock with
`npm ci --ignore-scripts`. Use this setup for the [first graph](quick-start.md)
and the [scoped data tests](../contributing/development-setup.md).
Native graphics and the complete visualization suite require the full setup.
