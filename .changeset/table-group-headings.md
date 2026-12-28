---
"@yadad/components": minor
---

Tables with grouped rows (RFC 0013 item 5): when the engine passes `groups`, the table draws one `tbody` per group, each headed by a `th scope="rowgroup"` that spans every column, and a group carried over from the page before is marked with a muted "(continued)" after its heading. The heading band takes `--yadad-table-group-background` (defaults to the column-header surface) and stays a band above the group's cards in the phone layout. A table without `groups` is unchanged.