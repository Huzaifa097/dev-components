// Illustrative counts. The first five browser shares round to the supplied percentages.
(() => {
  const chart = document.querySelector('visitor-breakdown');
  chart.options = {duration: 0};
  chart.groups = [
    { label: 'Devices', rows: [['Desktop', 5710], ['Mobile', 3860], ['Tablet', 430]] },
    { label: 'Browsers', rows: [
      ['Chrome', 5340], ['Safari', 2690], ['Firefox', 880], ['Edge', 620],
      ['Samsung Internet', 230], ['Opera', 140], ['Other', 100]
    ] },
    { label: 'Operating systems', rows: [
      ['Windows', 3420], ['iOS', 2470], ['macOS', 2090], ['Android', 1680],
      ['Linux', 230], ['Other', 110]
    ] },
    { label: 'Screen sizes', rows: [
      ['1920 × 1080', 2880], ['390 × 844', 2140], ['1440 × 900', 1850],
      ['1366 × 768', 1420], ['360 × 800', 970], ['Other', 740]
    ] }
  ];
  chart.selectedIndex = 1;
  chart.options = {duration: 260};
})();
