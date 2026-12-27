---
"@yadad/components": patch
---

Phones with large text:

- A number field with steppers no longer pushes the page sideways or squeezes its value away: when the row is too narrow, −, the value and + each take a line. The input and unit are now wrapped in `data-part="value"` when the buttons show; `--yadad-number-stack-width` sets where it stacks.
- A section with a long word in its title no longer widens the page: the fieldset may be narrower than its content and the title breaks.
- The series chart makes room for larger labels: the top axis number is no longer clipped and x labels no longer touch the y axis. The chart is unchanged at normal text size.
