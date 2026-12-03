// Checks and cleans what a visitor typed. Returns { errors, values }.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (v) => (typeof v === "string" ? v.trim() : "");

export function validateInquiry(body = {}) {
  const errors = {};
  const name = clean(body.name);
  const email = clean(body.email);
  const phone = clean(body.phone);
  const message = clean(body.message);

  if (!name) errors.name = "Please enter your name.";
  else if (name.length > 100) errors.name = "Name is too long.";

  if (!email) errors.email = "Please enter your email address.";
  else if (email.length > 254 || !EMAIL.test(email)) errors.email = "That email address doesn't look right.";

  if (phone.length > 30) errors.phone = "Phone number is too long.";

  let bottles = null;
  if (body.bottles !== undefined && body.bottles !== null && body.bottles !== "") {
    const n = Number(body.bottles);
    if (!Number.isInteger(n) || n < 1 || n > 10000) errors.bottles = "Bottles must be a whole number, 1 or more.";
    else bottles = n;
  }

  if (!message) errors.message = "Please tell us how we can help.";
  else if (message.length > 2000) errors.message = "Message is too long (2000 characters at most).";

  return { errors, values: { name, email, phone: phone || null, bottles, message } };
}

export function validateProduct(body = {}) {
  const errors = {};
  const name = clean(body.name);
  const size = clean(body.size);
  const description = clean(body.description);
  const ingredients = clean(body.ingredients);

  if (!name) errors.name = "Name is required.";
  else if (name.length > 120) errors.name = "Name is too long.";

  const price = Number(body.price);
  if (body.price === "" || body.price === null || body.price === undefined || !Number.isFinite(price) || price < 0 || price > 1000000) {
    errors.price = "Enter a price in pesos, 0 or more.";
  }
  if (size.length > 60) errors.size = "Size is too long.";
  if (description.length > 2000) errors.description = "Description is too long.";
  if (ingredients.length > 1000) errors.ingredients = "Ingredients is too long.";
  if (typeof body.inStock !== "boolean") errors.inStock = "inStock must be true or false.";

  return {
    errors,
    values: { name, priceCentavos: Math.round(price * 100), size, description, ingredients, inStock: body.inStock === true },
  };
}
