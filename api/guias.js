const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const { rows } = await db.query(`
        SELECT g.*, a.nombre AS almacen
        FROM guias_remision g
        LEFT JOIN almacenes a ON a.id = g.almacen_id
        WHERE g.anulado = FALSE
        ORDER BY g.fecha_traslado DESC LIMIT 100
      `);
      return res.json(rows);
    }

    if (req.method === 'POST') {
      const {
        fecha_traslado, motivo_codigo = '01', motivo_descripcion = 'Venta',
        destinatario_nombre, destinatario_ruc, dir_destino,
        almacen_id, dir_origen, transportista, transportista_dni,
        placa_vehiculo, peso_bruto, documento_id, items = []
      } = req.body;

      if (!destinatario_nombre) throw new Error('El destinatario es obligatorio');

      const { rows: [{ nextval: numero }] } = await db.query("SELECT nextval('seq_guias') AS nextval");

      const { rows: [guia] } = await db.query(`
        INSERT INTO guias_remision (
          serie, numero, fecha_traslado, motivo_codigo, motivo_descripcion,
          destinatario_nombre, destinatario_ruc, dir_destino,
          almacen_id, dir_origen, transportista, transportista_dni,
          placa_vehiculo, peso_bruto, documento_id
        ) VALUES ('EG07',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        RETURNING *
      `, [
        numero, fecha_traslado || new Date().toISOString().split('T')[0],
        motivo_codigo, motivo_descripcion,
        destinatario_nombre, destinatario_ruc, dir_destino,
        almacen_id, dir_origen, transportista, transportista_dni,
        placa_vehiculo, peso_bruto || null, documento_id || null
      ]);

      for (const item of items) {
        await db.query(`
          INSERT INTO guias_detalle (guia_id, producto_id, descripcion, cantidad, unidad_medida)
          VALUES ($1,$2,$3,$4,$5)
        `, [guia.id, item.producto_id || null, item.descripcion,
            Number(item.cantidad).toFixed(3), item.unidad_medida || 'NIU']);
      }

      return res.status(201).json({
        ...guia,
        serie_completa: `EG07-${String(numero).padStart(5, '0')}`
      });
    }

    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};