(() => {
  const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  function rows(values, rates) {
    return months.map((label, i) => ({
      label,
      value: values[i],
      rate: rates[i],
    }));
  }
  // Monthly values estimated from the plots and reconciled with the shown totals.
  const current = rows(
    [4200, 4800, 5600, 5100, 6400, 7200, 6800, 7600, 8400, 8100, 9200, 9800],
    [2.4, 2.6, 3.1, 2.9, 3.4, 3.8, 3.6, 4.1, 4.4, 4.2, 4.8, 5.2],
  );
  const previous = rows(
    [3100, 3400, 3900, 3700, 4300, 4600, 4400, 5100, 5400, 5200, 5900, 6300],
    [1.9, 2.1, 2.4, 2.2, 2.7, 2.9, 2.8, 3.2, 3.3, 3.1, 3.6, 3.9],
  );
  // Synthetic daily series for December. The paired deviations sum to zero.
  const december = Array.from({ length: 31 }, (_, i) => ({
    label: String(i + 1),
    value:
      316 +
      Math.round(81 * Math.sin(((i * 2 * Math.PI) / 31) * 4)) +
      (i < 4 ? 1 : 0),
    rate: Number(
      (5.2 + 0.6 * Math.sin(((i * 2 * Math.PI) / 31) * 3)).toFixed(1),
    ),
  }));
  document.querySelector("sessions-chart").periods = [
    { label: "This year", growth: 9.4, rows: current },
    { label: "Last 6 months", growth: 12.1, rows: current.slice(6) },
    { label: "Last year", growth: -2.8, rows: previous },
    { label: "This month", growth: (9800 / 9200 - 1) * 100, rows: december },
  ];
})();
