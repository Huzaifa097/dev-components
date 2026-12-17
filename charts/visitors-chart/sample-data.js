// Estimated monthly counts reconciled to the three annual totals.
(() => {
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const counts = [
    [2420, 2830, 3170, 3000, 3580, 4170, 4580, 4420, 5170, 5580, 5420, 6160],
    [1150, 1310, 1310, 1650, 1980, 1900, 2230, 2480, 2310, 2900, 3230, 3450],
    [840, 760, 1090, 930, 1260, 1430, 1430, 1840, 2010, 1930, 2180, 2600]
  ];
  const current = months.map((label,i) => ({label,values:counts.map(channel => channel[i])}));
  const previous = current.map(({label,values},i) => ({
    label, values:values.map(value => Math.round(value * (0.91 + 0.04*Math.sin(i))))
  }));
  const sum = rows => rows.flatMap(row => row.values).reduce((a,b) => a+b,0);
  previous[11].values[0] += 87523 - sum(previous);
  document.querySelector('visitors-chart').periods = [
    {label:'This year',rows:current,previous:sum(previous)},
    {label:'Last 6 months',rows:current.slice(6),previous:sum(current.slice(0,6))},
    {label:'Last year',rows:previous,previous:83000}
  ];
})();
