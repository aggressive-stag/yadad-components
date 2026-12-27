---
"@yadad/components": patch
---

number: a touch scroll that starts on a − or + button no longer changes the value, and a stale press no longer swallows a later click.

- Touch and pen: a tap steps once on release; holding starts stepping only after the hold delay; a scroll (pointercancel) changes nothing. Mouse still steps on press.
- A press that ends without a click (cancelled, released off the button, blurred) no longer makes the next bare click (screen reader, voice control) a no-op.
