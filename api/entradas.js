const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const { rows } = await db.query(`
        SELECT e.*, p.codigo, p.descripcion, a.nombre AS almacen
        FROM entradas e
        JOIN productos p ON p.id = e.producto_id
        JOIN almacenes a ON a.id = e.almacen_id
        ORDER BY e.fecha DESC LIMIT 100
      `);
      return res.json(rows);
    }

    if (req.method === 'POST') {
      const {
        almacen_id, producto_id, proveedor_id,
        paquetes, unidades_sueltas = 0,
        precio_unitario, con_factura = false,
        num_documento, observaciones
      } = req.body;

      const { rows: [prod] } = await db.query(
        'SELECT und_por_paquete FROM productos WHERE id = $1', [producto_id]
      );
      if (!prod) throw new Error('Producto no encontrado');

      const total_und = paquetes * prod.und_por_paquete + unidades_sueltas;
      const subtotal  = total_und * precio_unitario;
      const igv       = con_factura ? subtotal * 0.18 : 0;
      const total     = subtotal + igv;

      const { rows } = await db.query(`
        INSERT INTO entradas (
          almacen_id, producto_id, proveedor_id,
          paquetes, unidades_sueltas, total_unidades,
          precio_unitario, subtotal, con_factura,
          igv, total, num_documento, observaciones
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
        RETURNING *
      `, [
        almacen_id, producto_id, proveedor_id || null,
        paquetes, unidades_sueltas, total_und,
        precio_unitario, subtotal.toFixed(2), con_factura,
        igv.toFixed(2), total.toFixed(2), num_documento, observaciones
      ]);

      await db.query(`
        UPDATE productos
        SET stock_unidades = stock_unidades + $1,
            stock_paquetes = FLOOR((stock_unidades + $1) / und_por_paquete)
        WHERE id = $2
      `, [total_und, producto_id]);

      return res.status(201).json(rows[0]);
    }

    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};