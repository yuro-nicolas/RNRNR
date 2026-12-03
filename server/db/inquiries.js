import { query } from "./pool.js";

const COLUMNS = "id, name, email, phone, bottles, message, is_read, created_at";

export async function create({ name, email, phone, bottles, message }) {
  const { rows } = await query(
    `INSERT INTO inquiries (name, email, phone, bottles, message)
     VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
    [name, email, phone, bottles, message],
  );
  return rows[0];
}

export async function getAll() {
  const { rows } = await query(`SELECT ${COLUMNS} FROM inquiries ORDER BY created_at DESC, id DESC`);
  return rows;
}

export async function setRead(id, isRead) {
  const { rows } = await query(`UPDATE inquiries SET is_read = $2 WHERE id = $1 RETURNING ${COLUMNS}`, [id, isRead]);
  return rows[0] ?? null;
}

export async function remove(id) {
  const { rowCount } = await query("DELETE FROM inquiries WHERE id = $1", [id]);
  return rowCount > 0;
}

export async function removeByReadState(isRead) {
  const { rowCount } = await query("DELETE FROM inquiries WHERE is_read = $1", [isRead]);
  return rowCount;
}
