const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const { q } = req.query;
      let sql = 'SELECT * FROM clientes WHERE activo = TRUE';
      const params = [];
      if (q) {
        params.push(`%${q}%`);
        sql += ' AND (nombre ILIKE $1 OR ruc_dni ILIKE $1)';
      }
      sql += ' ORDER BY nombre LIMIT 50';
      const { rows } = await db.query(sql, params);
      return res.json(rows);
    }
    if (req.method === 'POST') {
      const { nombre, ruc_dni, direccion, telefono, email } = req.body;
      const { rows } = await db.query(`
        INSERT INTO clientes (nombre, ruc_dni, direccion, telefono, email)
        VALUES ($1,$2,$3,$4,$5) RETURNING *
      `, [nombre, ruc_dni, direccion, telefono, email]);
      return res.status(201).json(rows[0]);
    }
    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};