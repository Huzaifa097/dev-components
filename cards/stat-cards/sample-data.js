(() => {
  const metrics = [
    {
      icon: "revenue",
      label: "Total revenue",
      value: 152313.92,
      currency: "USD",
      change: 16,
      info: "Total sales revenue this month, before refunds.",
    },
    {
      icon: "orders",
      label: "Total orders",
      value: 25162,
      change: 20,
      info: "Number of orders placed this month.",
    },
    {
      icon: "customers",
      label: "New customers",
      value: 3847,
      change: 8.1,
      info: "Customers who placed their first order this month.",
    },
    {
      icon: "refunds",
      label: "Refunds",
      value: 4209.44,
      currency: "USD",
      change: -2.4,
      info: "Total amount refunded to customers this month.",
    },
  ];
  for (const data of metrics) {
    const card = document.createElement("stat-card");
    card.data = data;
    document.querySelector("main").append(card);
  }
})();
