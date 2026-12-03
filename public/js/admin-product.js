(async function () {
  await adminReady;
  const form = document.getElementById("product-form");
  const status = document.getElementById("save-status");
  const f = form.elements;

  const res = await api("/product");
  if (res.ok) {
    f.name.value = res.data.name;
    f.price.value = res.data.price;
    f.size.value = res.data.size;
    f.description.value = res.data.description;
    f.ingredients.value = res.data.ingredients;
    f.inStock.checked = res.data.inStock;
  } else {
    status.textContent = (res.data && res.data.error) || "Could not load the product.";
    status.hidden = false;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.hidden = true;
    const saved = await api("/product", {
      method: "PUT",
      auth: true,
      body: {
        name: f.name.value,
        price: f.price.value,
        size: f.size.value,
        description: f.description.value,
        ingredients: f.ingredients.value,
        inStock: f.inStock.checked,
      },
    });
    status.textContent = saved.ok ? "Saved. The Product page now shows these details." : (saved.data && saved.data.error) || "Could not save.";
    status.hidden = false;
    if (saved.status === 401) location.replace("/admin/login.html?ended=1");
  });
})();
