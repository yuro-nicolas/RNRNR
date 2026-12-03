import { query } from "./pool.js";

const COLUMNS = "name, price_centavos, size, description, ingredients, in_stock";

export async function get() {
  const { rows } = await query(`SELECT ${COLUMNS} FROM product WHERE id = 1`);
  return rows[0] ?? null;
}

export async function update(v) {
  const { rows } = await query(
    `UPDATE product SET name = $1, price_centavos = $2, size = $3, description = $4,
       ingredients = $5, in_stock = $6 WHERE id = 1 RETURNING ${COLUMNS}`,
    [v.name, v.priceCentavos, v.size, v.description, v.ingredients, v.inStock],
  );
  return rows[0] ?? null;
}
