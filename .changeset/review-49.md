---
"@yadad/components": minor
---

Charts draw negative values below the zero line and leave room for long axis numbers (10,000 and up was cut off).

Focus stays where the user expects it: on Previous, Today and Next in the calendar, on the next tag after one is removed, and in the first field of a dialog that has one. Entering a long reference picker selects its text, so typing replaces the choice.

Names tell controls apart: "Move to day… <entry>" on the calendar (`moveAriaLabel`), and each row's phone menu after its first cell. A test that looked for the exact name "Move to day…" or "Actions (<caption>)" has to change.

Also: calendar days accept only dragged entries and keep their highlight while the pointer crosses them; "Move" is disabled without a date; Enter that confirms a composed word no longer adds a tag or picks a choice; a closing dialog leaves `inert` it did not set; board column headings are `h3` under the board's `h2`; `TablePager` takes `strings`; two problems of the same kind are both listed.
