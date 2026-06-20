const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    if (req.method === 'GET') {
      const { rows } = await db.query(`
        SELECT *, serie || '-' || LPAD(numero::TEXT,4,'0') AS serie_completa
        FROM documentos WHERE anulado = FALSE
        ORDER BY fecha_emision DESC, numero DESC LIMIT 100
      `);
      return res.json(rows);
    }

    if (req.method === 'POST') {
      const {
        tipo = 'FACTURA', moneda = 'PEN', forma_pago = 'Contado',
        emisor_dir, cliente_nombre, cliente_ruc_dni, cliente_dir,
        guia_remision, orden_compra, observaciones,
        det_porcentaje = 4, det_cta_bn = '00016104414',
        lineas = []
      } = req.body;

      if (!cliente_nombre) throw new Error('El cliente es obligatorio');
      if (!lineas.length)  throw new Error('Debe incluir al menos una línea');

      let subtotal = 0;
      lineas.forEach(l => { subtotal += Number(l.cantidad) * Number(l.precio_unitario); });
      const igv       = tipo === 'FACTURA' ? subtotal * 0.18 : 0;
      const total     = subtotal + igv;
      const det_monto = tipo === 'FACTURA' ? total * det_porcentaje / 100 : 0;

      const seq   = tipo === 'FACTURA' ? 'seq_facturas' : 'seq_boletas';
      const serie = tipo === 'FACTURA' ? 'E001' : 'B001';
      const { rows: [{ nextval: numero }] } = await db.query(`SELECT nextval('${seq}') AS nextval`);

      const { rows: [doc] } = await db.query(`
        INSERT INTO documentos (
          serie, numero, tipo, moneda, forma_pago,
          emisor_dir, cliente_nombre, cliente_ruc_dni, cliente_dir,
          guia_remision, orden_compra, observaciones,
          subtotal, igv, total, det_porcentaje, det_monto, det_cta_bn
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
        RETURNING *
      `, [
        serie, numero, tipo, moneda, forma_pago,
        emisor_dir, cliente_nombre, cliente_ruc_dni, cliente_dir,
        guia_remision, orden_compra, observaciones,
        subtotal.toFixed(2), igv.toFixed(2), total.toFixed(2),
        det_porcentaje, det_monto.toFixed(2), det_cta_bn
      ]);

      for (let i = 0; i < lineas.length; i++) {
        const l      = lineas[i];
        const linSub = Number(l.cantidad) * Number(l.precio_unitario);
        const linIgv = tipo === 'FACTURA' ? linSub * 0.18 : 0;
        await db.query(`
          INSERT INTO documentos_detalle (
            documento_id, linea, producto_id, descripcion,
            unidad_medida, cantidad, precio_unitario,
            subtotal, igv_linea, total_linea
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        `, [
          doc.id, i + 1, l.producto_id || null, l.descripcion,
          l.unidad_medida || 'NIU',
          Number(l.cantidad).toFixed(3),
          Number(l.precio_unitario).toFixed(6),
          linSub.toFixed(2), linIgv.toFixed(2), (linSub + linIgv).toFixed(2)
        ]);
      }

      return res.status(201).json({
        ...doc,
        serie_completa: `${serie}-${String(numero).padStart(4, '0')}`
      });
    }

    res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
};