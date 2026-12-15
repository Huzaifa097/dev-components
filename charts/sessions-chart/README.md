# Sessions chart · 0.2.0

Open index.html directly for the demo. No install, network or build required.
Load sessions-chart.js once and render <sessions-chart></sessions-chart>.
In React import './sessions-chart.js' once and set ref.current.periods in an effect.
Use index.html as the data example. Inter is optional. If bundling the font, include OFL.txt.

Assign a nonempty array of {label, growth?, rows}. Each period needs 1–12 rows of
{label: string, value: nonnegative integer, rate: number in percentage points}.
Use unique short month names. Growth is supplied by the caller.
Sessions are summed and conversion is the arithmetic mean of monthly percentages.
The demo uses estimated data from screenshots and a fictional previous year.
The six-month sample represents July–December.

Hover or tap a month to inspect. Tap a blank part of the card to reset.
Keyboard: Tab, arrow keys, Enter, Escape.
CSS overrides on sessions-chart: --lime, --sky, --muted.
The light axis labels reproduce the reference. Increase contrast for accessible production use.
Counts and rates animate for 260 ms from the displayed value. Reduced motion skips the transition.
