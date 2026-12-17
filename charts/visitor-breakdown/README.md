# Visitor Breakdown · 1.0.0

Extract the folder and open index.html. The standalone demo uses local scripts and the optional Inter font. Include OFL.txt when distributing the font.

## HTML

```html
<script src="./visitor-breakdown.js"></script>
<visitor-breakdown></visitor-breakdown>
<script>
  const chart = document.querySelector('visitor-breakdown');
  chart.options = { title: 'Visitors', duration: 260, decimals: 1, limit: 5 };
  chart.groups = [
    { label: 'Devices', rows: [['Desktop', 720], ['Mobile', 280]] },
    { label: 'Browsers', rows: [['Chrome', 580], ['Safari', 420]] }
  ];
  chart.selectedIndex = 1;
  chart.addEventListener('breakdown-change', event => console.log(event.detail));
</script>
```

Supply a nonempty array of groups with short labels and nonempty rows of [name, nonnegative count]. Rows follow input order. Each percentage uses the group's total and each bar uses the largest count as its full width. Independent rounding can affect the sum of displayed percentages. Zero totals show zero shares. To update a date range, assign the new groups. The component retains the selected index when available.

The options setter merges partial updates. Defaults are title "Visitors", limit 5, duration 260 ms, decimals 0 (0–6 supported), locale "en-US" and highContrast false. Use highContrast to remove the faded row, darken the header and give the toggle its own space. Use CSS properties --breakdown-width, --breakdown-row-height, --breakdown-font, --breakdown-background, --breakdown-text, --breakdown-accent, --breakdown-muted and --breakdown-bar on the host.

Scroll the tab strip horizontally or use the wheel. Arrow keys, Home and End select tabs. The toggle expands or collapses the list. Escape collapses it. Reduced motion skips transitions. The bubbling events breakdown-change and breakdown-toggle include index, label and expanded in event.detail.

## React and Tailwind

```jsx
import { useEffect, useRef } from 'react';

export function Breakdown({ groups }) {
  const ref = useRef(null);
  useEffect(() => {
    let active = true;
    import('./visitor-breakdown.js').then(() => {
      if (active) ref.current.groups = groups;
    });
    return () => { active = false; };
  }, [groups]);
  return <div className="w-full max-w-md"><visitor-breakdown ref={ref} /></div>;
}
```

## Sample data and visual assumptions

The first five browser percentages match the screenshot. All counts are illustrative, including the remaining 3% assigned to Opera and Other. Devices, Operating systems and the partially visible fourth tab (interpreted as Screen sizes) use sample data. The chevron was interpreted as a list toggle. Hover styling, expanded layout, colors and typography are visual estimates. No runtime packages or external services are required.
