# Customer Table v1.0.0

Open index.html directly, or serve this folder over HTTP. All assets are local. The demo has 12 rows per page. On narrow screens swipe the table horizontally. Search matches customer names, products, regions, purchase states and delivery statuses. The header checkbox selects the current page. Selections survive page changes.

The first 12 rows match the supplied example. Portraits are illustrative Unsplash photos (sources in photos.txt). Products, regions and the remaining 648 records are fictional. Prices are whole USD with a period as the thousands separator. Edits are in memory. Refresh to reset. A downloaded invoice is a plain-text demo record. Archive a customer to reveal the Archived link and use the row menu there to restore them.

## Integration

Keep customer-table.css next to customer-table.js. Load the JS once as a classic script and place a customer-table element in the page. The host document should declare Inter as shown in index.html, or set --font on the element. Use --muted to adjust label contrast. Counts and edited prices animate for 260ms unless reduced motion is enabled.

Assign an array to element.rows with unique IDs and the fields below. The component copies each record. Set element.selection to an array of IDs after assigning rows. Read back either property to get a snapshot. Listen for customer-change events with detail.action and detail.row to connect your own persistence.

    { id: 1, name: "John Clarkson", purchase: "Waiting", status: "Delivery failed",
      date: "2026-09-05", price: 3412, product: "Headphones", region: "North America",
      avatar: "avatars/1.jpg", archived: false }

Avatar URL and archived flag are optional. Use ISO dates and nonnegative integer prices. Purchase options are Completed, Waiting and Processing. Status options are Delivery failed, Shipped, Delivery waiting and Confirmed.

## React

Load the classic script before mounting the app. Pass a stable rows array to avoid resetting local edits.

~~~jsx
import {useEffect, useRef} from "react"

export function Customers({rows, onChange}) {
  const ref = useRef(null)
  useEffect(() => { ref.current.rows = rows }, [rows])
  useEffect(() => {
    const table = ref.current
    const handle = event => onChange?.(event.detail)
    table.addEventListener("customer-change", handle)
    return () => table.removeEventListener("customer-change", handle)
  }, [onChange])
  return <customer-table ref={ref} />
}
~~~

Inter is distributed under the included OFL.txt. See https://unsplash.com/license for the demo photographs.
