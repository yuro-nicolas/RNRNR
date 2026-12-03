// Fills the product name, price, size, description and stock on public pages
// from the API. If the server isn't reachable the placeholder text stays.
(async function () {
  const { ok, data } = await api("/product");
  if (!ok || !data) return;

  const peso = (n) => Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const values = {
    name: data.name,
    price: peso(data.price),
    size: data.size,
    description: data.description,
    stock: data.inStock ? "In stock" : "Out of stock",
  };

  document.querySelectorAll("[data-product]").forEach((el) => {
    const value = values[el.dataset.product];
    if (value) el.textContent = value;
  });
  if (data.name) {
    document.querySelectorAll("[data-product-label]").forEach((el) => el.setAttribute("aria-label", data.name));
  }
})();
