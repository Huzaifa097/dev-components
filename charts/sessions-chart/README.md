# Sessions Chart v0.3.0

Open index.html locally. The demo includes Inter and its OFL license. No build or network is required.

## Integration

Load sessions-chart.js once, add a <sessions-chart></sessions-chart> element and assign its periods property as in sample-data.js. The demo uses a 576px maximum width and a 365px card height.

In a client-side React app:

```jsx
import {useEffect, useRef} from "react";
import "./sessions-chart.js";

export function Sessions({periods}) {
  const ref = useRef(null);
  useEffect(() => { ref.current.periods = periods; }, [periods]);
  return <sessions-chart ref={ref} />;
}
```

For server rendering, import the custom element only on the client before assigning periods.

## Data

Supply a nonempty array of periods. Each period has a short label, optional signed growth in percentage points and 1–31 rows. Each row has a short label, a nonnegative integer value and a nonnegative conversion rate in percentage points. The card sums values and averages rates without weighting.

Monthly rows are estimates reconciled to the reference totals. The first three growth badges are independent inputs from the screenshots. Last 6 months uses July through December. This month uses simulated December days and compares December sessions to November. Replace sample-data.js with your own data for production.

## Interaction and styling

Use the picker or call element.choose(index) with a zero-based index. Hover, focus or tap a column to inspect it. Use arrow keys in the picker and Escape to dismiss. Range changes animate columns, line, scale and figures from their current values. Set element.duration in milliseconds (default 260). Reduced motion skips transitions.

Override --surface, --lime, --sky, --muted, --axis and --font on sessions-chart. Use a darker --axis such as #626262 for higher contrast.
