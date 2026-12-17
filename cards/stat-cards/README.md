# Stat Cards v1.0.0

Open index.html to preview the four sample metrics. No installation or server is required. The demo grid uses two columns at 576px of available space and one below it. Inter is included under OFL.txt.

Load stat-card.js once and insert a stat-card element for each metric. Assign data on the element to render or update a card.

```js
const card = document.querySelector('stat-card')
card.data = {
  icon: 'revenue',
  label: 'Total revenue',
  value: 152313.92,
  currency: 'USD',
  change: 16,
  info: 'Total sales revenue this month, before refunds.',
  period: 'From last month'
}
card.data = {...card.data, value: 153000, change: 16.5}
```

Use revenue, orders, customers or refunds for the icon. Omit currency for integer counts. Change is a signed percentage. Negative values show a downward arrow. Hover, focus or tap the info button for the metric description. Escape closes it.

Set card.duration in milliseconds (default 260) or use zero for immediate updates. Reduced motion is respected. Updates resume from the displayed values. CSS variables on the host include --surface, --ink, --muted and --font.

## React

Load the registration script on the client before rendering.

```jsx
import {useEffect, useRef} from 'react'

export function StatCard({data}) {
  const ref = useRef(null)
  useEffect(() => { ref.current.data = data }, [data])
  return <stat-card ref={ref} />
}
```
