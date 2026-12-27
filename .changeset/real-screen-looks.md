---
"@yadad/components": patch
---

Looks found on real screens:

- On a touch screen a boolean's checkbox takes a tap in a 44px area around the box (token-sized, `--yadad-boolean-tap`); the box keeps its size. In a table cell it gets 2px of margin so that two rows' areas do not overlap.
- A table title no longer breaks at every word in the stacked phone layout.
- A dialog's buttons have a gap between them (`--yadad-dialog-actions-gap`). With too little room beside the close control, such as a phone at 200% text, the dialog title takes the line below it instead of breaking words (`--yadad-dialog-title-min-width`).

The declared engine range is corrected to `@yadad/core >=0.16.0 <1.0.0`. The set could not be imported beside an older core since 0.30.0; a host on one now gets a peer warning (or an error from npm) at install instead of a failure at run time.
