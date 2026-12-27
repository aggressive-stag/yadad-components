---
"@yadad/components": patch
---

Series charts thin their x labels by the width each one really needs, instead of a fixed 48px per label, so long labels such as "Week of 8/17/26" no longer overlap or get clipped. The first and last group keep their labels (only the last where two cannot fit), and a gap bucket in a bar chart is now labelled like any other group. The table, mark names and tooltips keep every full label.
