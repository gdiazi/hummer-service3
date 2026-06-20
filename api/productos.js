const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const { rows } = await db.query('SELECT * FROM v_stock_actual');
      return res.json(rows);
    }
    if (req.method === 'POST') {
      const { codigo, descripcion, proveedor_id, und_por_paquete, precio_venta } = req.body;
      const { rows } = await db.query(`
        INSERT INTO productos (codigo, descripcion, proveedor_id, und_por_paquete, precio_venta)
        VALUES ($1,$2,$3,$4,$5) RETURNING *
      `, [codigo, descripcion, proveedor_id, und_por_paquete, precio_venta]);
      return res.status(201).json(rows[0]);
    }
    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};