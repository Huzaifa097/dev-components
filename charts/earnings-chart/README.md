# Earnings Chart v1.0.1

Open index.html directly or serve this directory. No build required. The demo bundles Inter under OFL.txt.

Load earnings-chart.js once, render <earnings-chart></earnings-chart> and assign its periods property as in sample-data.js. The component uses Shadow DOM. Use a container up to 672px wide for the reference layout.

Each period takes a short label, amount in USD, signed growth in percent, and twelve Jan–Dec values in the fixed $0–$12,000 domain. The three headline amounts and percentages follow the recording. The monthly values are estimated from bar heights. They are independent of the headlines.

Select a period or call chart.choose(index). The numbers transition for 260ms and bars for 500ms. Set chart.duration for numbers and --bar-duration for columns. Reduced motion skips both. Override --lime, --track, --surface, --axis, --muted, --font and --active on the host. For stronger contrast set --axis to #626262.

Hover, focus or tap a column to inspect an estimate. The header shows the full month and amount without the growth badge. The active track is outlined. Customize --outline and --inactive-opacity to tune the contrast. Leave the chart, tap elsewhere or press Escape to restore the summary. Arrow keys move between months or periods.

## React

In a client-side React app:

```jsx
import {useEffect, useRef} from 'react'
import './earnings-chart.js'

export function Earnings({periods}) {
  const ref = useRef(null)
  useEffect(() => { ref.current.periods = periods }, [periods])
  return <earnings-chart ref={ref} />
}
```

With server rendering, load the registration script on the client before setting periods.
