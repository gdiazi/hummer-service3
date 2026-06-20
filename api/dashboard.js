const db = require('../lib/db');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const [prod, ventas, stock, neg, bajo] = await Promise.all([
      db.query('SELECT COUNT(*) FROM productos WHERE activo = TRUE'),
      db.query('SELECT COUNT(*) FROM ventas'),
      db.query('SELECT COALESCE(SUM(stock_unidades * precio_venta),0) AS total FROM productos WHERE activo = TRUE'),
      db.query('SELECT COUNT(*) FROM productos WHERE stock_unidades < 0'),
      db.query('SELECT COUNT(*) FROM productos WHERE stock_paquetes <= 2 AND stock_unidades >= 0'),
    ]);
    res.json({
      total_productos: parseInt(prod.rows[0].count),
      total_ventas:    parseInt(ventas.rows[0].count),
      valor_stock:     parseFloat(stock.rows[0].total).toFixed(2),
      stock_negativo:  parseInt(neg.rows[0].count),
      stock_bajo:      parseInt(bajo.rows[0].count),
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};