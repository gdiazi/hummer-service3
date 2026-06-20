const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const { rows } = await db.query('SELECT * FROM almacenes ORDER BY nombre');
      return res.json(rows);
    }
    if (req.method === 'POST') {
      const { nombre, direccion, ciudad } = req.body;
      const { rows } = await db.query(`
        INSERT INTO almacenes (nombre, direccion, ciudad)
        VALUES ($1,$2,$3) RETURNING *
      `, [nombre, direccion, ciudad || 'Lima']);
      return res.status(201).json(rows[0]);
    }
    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};