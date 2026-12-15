# Activity Card · 1.0.0

A dependency-free Web Component with three concentric SVG progress rings. Open `index.html` directly after extracting the folder. The demo works offline and keeps its example metrics in `sample-data.js`.

## HTML

Load `activity-card.js` as a classic script or import it on the client. Give the element up to three metrics, ordered from the outside in. The element is hidden until data is assigned.

```html
<script src="./activity-card.js"></script>
<activity-card id="activity"></activity-card>
<script>
  const card = document.querySelector('#activity');
  card.options = { title: 'Activity', locale: 'en-US', duration: 260 };
  card.metrics = [
    { id: 'move', label: 'Move', value: 1592, goal: 1950, unit: 'kcal' },
    { id: 'exercise', label: 'Exercise', value: 105, goal: 175, format: 'duration' },
    { id: 'running', label: 'Running', value: 5.2, goal: 6.9, unit: 'km', decimals: 1 },
  ];

  card.addEventListener('activity-select', ({ detail }) => {
    console.log(detail.id, detail.metric, detail.dateRange);
  });
</script>
```

## React and Tailwind CSS

Load the registration script once on the client. Set properties in a React effect to pass arrays, formatters and callbacks directly. For SSR frameworks, keep the import inside the effect so registration only runs in the browser.

```jsx
import { useEffect, useRef } from 'react';

export function Activity({ metrics, dateRange, onSelect }) {
  const ref = useRef(null);

  useEffect(() => {
    let mounted = true;

    import('./activity-card.js').then(() => {
      if (!mounted || !ref.current) return;
      const card = ref.current;
      card.options = { dateRange, onSelect };
      card.metrics = metrics;
    });

    return () => { mounted = false; };
  }, [metrics, dateRange, onSelect]);

  return (
    <div className="w-full max-w-md">
      <activity-card ref={ref} />
    </div>
  );
}
```

Tailwind utilities can style the outer wrapper. Use CSS custom properties on the element to theme its shadow DOM.

## Configuration

| Property | Details |
| --- | --- |
| `metrics` | Array of up to three entries. Each has a unique string `id`, string `label`, finite `value ≥ 0` and finite `goal > 0`. Assign a new array to update. Stable IDs let values animate from their currently displayed amount. |
| `color`, `activeColor` | Optional CSS colors on each metric. Order defaults to pink, lime and blue. |
| `unit`, `decimals` | Optional unit suffix and fixed decimal precision. The default is zero decimal places. |
| `format` | Set `'duration'` for minutes displayed as hours and minutes, `'percent'` for percentage points, or supply `(value, locale) => string`. |
| `currency` | ISO 4217 currency code, such as `USD`. Use `decimals: 2` for two decimal places. |
| `options` | Partial updates to `title`, `locale`, `duration` (ms), `showTitle`, `showLegend`, `showRings`, `highContrast`, `dateRange`, `onSelect` and `onHighlight`. |
| `selectedMetric` | Selected ID or `null`. Assign to select or clear a metric from application code. |

The host owns date filtering. Set `options.dateRange` to an accessible range label and assign the corresponding metrics with the same IDs. Numeric values and arc progress animate together over 260 ms by default. Arc lengths cap at a full circle. The accessible summary reports the actual percentage, including values over 100%.

```js
card.options = { dateRange: 'August 1–31', highContrast: true };
card.metrics = [
  { id: 'revenue', label: 'Revenue', value: 4200, goal: 5000, currency: 'USD', decimals: 2 },
  { id: 'completion', label: 'Complete', value: 75.4, goal: 100, format: 'percent', decimals: 1 },
];
```

### CSS custom properties

- Dimensions: `--activity-width` (448px), `--activity-ring-size` (182px), `--activity-radius` (20px).
- Type: `--activity-font` (Inter, Arial, sans-serif), `--activity-font-size` (14px).
- Colors: `--activity-background`, `--activity-tile-background`, `--activity-label-color`, `--activity-value-color`, `--activity-focus-color`.

## Interaction and accessibility

Hover over a legend tile or ring to highlight that metric. Moving away restores the current selection or the default view. Click or tap to pin or clear a selection. Escape, a blank area inside the card, or a tap or click outside clears it. Tab moves among the legend buttons. Arrow keys cycle through them. Enter and Space toggle selection.

`activity-select` reports the pinned ID, metric and date range. `activity-highlight` reports the currently highlighted ID and date range. Both bubble across shadow boundaries, and their matching callbacks receive the same detail.

The legend buttons expose values, goals and percentages, and the SVG is decorative for assistive technology. With the legend hidden, interaction is disabled and a screen-reader list exposes the data. The reference's faded labels have low contrast during highlighting. Set `highContrast: true` for stronger text contrast and an outline on the highlighted tile. Reduced-motion settings turn off CSS transitions and numeric animation.

## Reference and assets

The default view and Exercise and Running highlights reproduce the three supplied states. The visible figures are 1,592 kcal, 1h 45m and 5.2 km. The screenshots omit goal values, so the demo uses 1,950 kcal, 175 minutes and 6.9 km to match the arc lengths. The screenshots provide no font metadata. The demo uses the same Inter asset as the repository's Sessions chart and estimates colors from the supplied views. No dropdown or tooltip appears in the references.

The bundled Inter font is optional and licensed under the SIL Open Font License 1.1. See `OFL.txt` for its license and copyright notices. The component requires no runtime libraries, build tools, image assets or network calls.
