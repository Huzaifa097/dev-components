# Visitors Chart · 1.0.0

Open index.html after extracting the folder. The demo loads local assets only. No installation or runtime dependencies are required.

## Quick start

```html
<script src="./visitors-chart.js"></script>
<visitors-chart></visitors-chart>
<script>
  const chart = document.querySelector('visitors-chart');
  chart.options = { title: 'Visitors', duration: 260 };
  chart.periods = [{
    label: 'Quarter 1',
    previous: 9000,
    rows: [
      { label: 'Jan', values: [1800, 700, 450] },
      { label: 'Feb', values: [1900, 850, 550] },
      { label: 'Mar', values: [2100, 950, 600] }
    ]
  }];
  chart.addEventListener('visitors-inspect', event => console.log(event.detail));
</script>
```

Each period has a short label and 1–12 chronological rows. Each row contains a short label and three nonnegative integer visitor counts in stacking order. Use mutually exclusive sources. Assign a fresh periods array to refresh the data and select the first period. The picker appears for multiple periods.

The header sums all channels. Growth uses the change from the optional previous count, rounded to one decimal place. A missing or zero baseline hides the badge. Hover, tap or focus a month to inspect its counts. The badge is period-specific and hides during inspection. Move away with the mouse, tap outside or press Escape to restore totals. Tab reaches the picker and data points. Use arrows to navigate and Enter or Space to select. Each data button announces its month, total and source counts.

## Options and styling

Assign partial updates to chart.options. Defaults are title 'Visitors', labels ['Organic', 'Referral', 'Paid'], locale 'en-US', duration 260 milliseconds and showLegend, showGrowth and showPicker enabled. Use short labels. Currency formatting is inapplicable to visitor counts. Reduced motion skips interpolation. During a transition the header sums the rounded visible source values. Rapid updates resume from the current counts.

The visitors-period and visitors-inspect events bubble through the shadow boundary. Read event.detail.period for the range, index for the selected range or row, and label for the inspected row. Index -1 clears inspection.

Use --chart-width (maximum 576px by default), --chart-height (365px, use at least 300px), --chart-font, --lime, --sky, --purple, --organic-line, --referral-line and --paid-line on the host. The reference uses low-contrast axis text. For higher contrast use the following overrides.

```css
visitors-chart { --axis: #616161; --muted: #555; }
```

## React

```jsx
import { useEffect, useRef } from 'react';

export function Visitors({ periods, onPeriod }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    let active = true;
    import('./visitors-chart.js').then(() => {
      if (active) node.periods = periods;
    });
    return () => { active = false; };
  }, [periods]);
  useEffect(() => {
    const node = ref.current;
    const handle = event => onPeriod?.(event.detail);
    node.addEventListener('visitors-period', handle);
    return () => node.removeEventListener('visitors-period', handle);
  }, [onPeriod]);
  return <div className="w-full max-w-xl"><visitors-chart ref={ref} /></div>;
}
```

The wrapper works with Tailwind. Load the optional Inter font as shown in index.html for matching typography. Include OFL.txt when redistributing the font.

## Demo assumptions

The supplied image shows 94,700 visitors, +8.2% growth and source totals of 50,500, 25,900 and 18,300. Monthly points are estimates reconciled to those totals. Last year uses illustrative data totaling 87,523 with a fictional baseline of 83,000. Last 6 months compares July–December with January–June. The menu and inspection behavior follow the Sessions Chart. Colors and curve tangents are visual estimates.
