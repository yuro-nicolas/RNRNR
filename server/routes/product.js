import { Router } from "express";
import * as Product from "../db/product.js";
import { requireAdmin } from "../middleware/adminAuth.js";
import { validateProduct } from "../lib/inquiryValidation.js";

export const productRouter = Router();

const toJson = (p) => ({
  name: p.name,
  price: p.price_centavos / 100,
  size: p.size,
  description: p.description,
  ingredients: p.ingredients,
  inStock: p.in_stock,
});

// GET /api/product (public)
productRouter.get("/", async (req, res, next) => {
  try {
    const product = await Product.get();
    if (!product) return res.status(404).json({ error: "Product not set up yet. Run npm run db:setup." });
    res.json(toJson(product));
  } catch (err) {
    next(err);
  }
});

// PUT /api/product  { name, price, size, description, ingredients, inStock } (admin)
productRouter.put("/", requireAdmin, async (req, res, next) => {
  try {
    const { errors, values } = validateProduct(req.body);
    const firstError = Object.values(errors)[0];
    if (firstError) return res.status(400).json({ error: firstError, fields: errors });
    const updated = await Product.update(values);
    if (!updated) return res.status(404).json({ error: "Product not set up yet. Run npm run db:setup." });
    res.json(toJson(updated));
  } catch (err) {
    next(err);
  }
});
