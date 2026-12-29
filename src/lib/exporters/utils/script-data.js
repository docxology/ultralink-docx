// JSON string quoting alone does not protect data in an HTML script element.
// Escaping the opening angle bracket keeps the HTML parser out of the data.
function scriptData(value, indent) {
  return JSON.stringify(value, null, indent)
    .replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

module.exports = { scriptData };
