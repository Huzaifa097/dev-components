(() => {
  const first = [
    ["John Clarkson", 1, 0, "09-05", 3412],
    ["Aspen Lubin", 1, 0, "03-25", 1899],
    ["Michael Ekstrom", 0, 1, "08-01", 2752],
    ["Kianna Vaccaro", 0, 1, "04-02", 145],
    ["Livia Saris", 2, 0, "11-14", 708],
    ["Jaydon Aminoff", 2, 2, "07-17", 224],
    ["Maria Lubin", 0, 1, "11-15", 2959],
    ["Ann Press", 2, 2, "09-20", 2646],
    ["Zaire Torff", 0, 3, "02-04", 3770],
    ["Gretchen Septimus", 0, 1, "04-20", 3740],
    ["Omar Vetrovs", 1, 0, "07-10", 1747],
    ["Talan Calzoni", 0, 3, "11-13", 3976],
  ];
  const given =
    "Ella Arlo Nadia Max Finn Lana Joy Leo Lily Freya Enzo Iris Dylan Luca Ivy Ines Adam Cole Niko Rita Zayn June Jules Ezra Nora Kai Amira".split(
      " ",
    );
  const family =
    "Young Jones Reed Singh Kim Patel Cruz Bell Fisher Brown Garcia Stone Chen Cook Diaz Hassan James Flores Wong Lane Wells Scott Yu Green".split(
      " ",
    );
  const table = document.querySelector("customer-table");
  table.rows = Array.from({ length: 660 }, (_, i) => {
    const n = i - 12;
    const [name, p, s, date, price] = first[i] || [
      given[n % 27] + " " + family[(Math.floor(n / 27) + n * 7) % 24],
      i % 3,
      [0, 3, 2, 1, 0, 2, 3][i % 7],
      new Date(Date.UTC(2026, 0, 1 + ((i * 137) % 365)))
        .toISOString()
        .slice(5, 10),
      50 + ((i * 937) % 4950),
    ];
    return {
      id: i + 1,
      name,
      purchase: ["Completed", "Waiting", "Processing"][p],
      status: ["Delivery failed", "Shipped", "Delivery waiting", "Confirmed"][
        s
      ],
      date: "2026-" + date,
      price,
      product: ["Headphones", "Keyboard", "Monitor", "Camera", "Mouse"][i % 5],
      region: [
        "North America",
        "Europe",
        "Asia",
        "Oceania",
        "Africa",
        "South America",
      ][Math.floor((i * 7) / 3) % 6],
      avatar: i < 8 ? "avatars/" + (i + 1) + ".jpg" : null,
    };
  });
  table.selection = [2, 3];
})();
