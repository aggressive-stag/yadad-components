---
"@yadad/components": patch
---

The peer range now starts at `@yadad/core` 0.30.0: the table draws `TableProps.groups` (RFC 0013 item 5), whose `TableRowGroup` type the set's declarations reference, and 0.30.0 is the oldest core that has it. The floor proof (`pnpm check:engine --floor`) failed at 0.16.0 with `Property 'groups' does not exist on type 'TableProps'`; the set needs nothing newer.