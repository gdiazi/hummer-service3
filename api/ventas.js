const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const { rows } = await db.query('SELECT * FROM v_ventas_resumen LIMIT 200');
      return res.json(rows);
    }

    if (req.method === 'POST') {
      const {
        almacen_id, cliente_id, cliente_nombre,
        producto_id, paquetes = 0, unidades_sueltas = 0,
        total_unidades, precio_unitario,
        con_factura = false, forma_pago = 'CONTADO',
        moneda = 'PEN', num_documento, observaciones
      } = req.body;

      const subtotal = total_unidades * precio_unitario;
      const igv      = con_factura ? subtotal * 0.18 : 0;
      const total    = subtotal + igv;

      const { rows } = await db.query(`
        INSERT INTO ventas (
          almacen_id, cliente_id, cliente_nombre,
          producto_id, paquetes, unidades_sueltas,
          total_unidades, precio_unitario, subtotal,
          con_factura, igv, total, forma_pago,
          moneda, num_documento, observaciones
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        RETURNING *
      `, [
        almacen_id, cliente_id || null, cliente_nombre,
        producto_id, paquetes, unidades_sueltas,
        total_unidades, precio_unitario, subtotal.toFixed(2),
        con_factura, igv.toFixed(2), total.toFixed(2),
        forma_pago, moneda, num_documento, observaciones
      ]);

      await db.query(`
        UPDATE productos
        SET stock_unidades = stock_unidades - $1,
            stock_paquetes = GREATEST(FLOOR((stock_unidades - $1) / und_por_paquete), 0)
        WHERE id = $2
      `, [total_unidades, producto_id]);

      return res.status(201).json(rows[0]);
    }

    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};