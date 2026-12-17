# Methods

We created a small in-memory graph for a redwood and an example grove
and added the directed relationship `grows_at`. We read the native
JSON string, parsed the GraphML with the locked XML parser, and
checked the entity and relationship records in the CSV results.

The same fixture and assertions appear in the
[graph walkthrough](https://github.com/docxology/ultralink-docx/blob/main/docs/getting-started/quick-start.md).
The [archived numerical record](https://github.com/docxology/ultralink-docx/blob/d6ecdab2ba94cbc51dbdf1a45859e2b2b828acb1/data/graph-export-evidence.json)
records Node.js 22.23.5 and the observed row counts. Repeating the
walkthrough with Node.js 22.15.0 and the same dependency lock yielded
the same two entities and one directed relationship in all three
formats. The example needs no web service.
