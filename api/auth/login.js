const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

const USUARIOS = [
  { id: 1, nombre: 'Administrador', email: 'admin@grupohummer.com',
    password: bcrypt.hashSync('hummer2024', 10), rol: 'admin' },
  { id: 2, nombre: 'Vendedor', email: 'vendedor@grupohummer.com',
    password: bcrypt.hashSync('hummer2024', 10), rol: 'vendedor' },
];

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

  const { email, password } = req.body;
  const user = USUARIOS.find(u => u.email === email);
  if (!user) return res.status(401).json({ error: 'Usuario no encontrado' });

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ error: 'Contraseña incorrecta' });

  const token = jwt.sign(
    { id: user.id, nombre: user.nombre, rol: user.rol },
    process.env.JWT_SECRET || 'hummer_secret_2024',
    { expiresIn: '8h' }
  );

  res.json({ token, user: { id: user.id, nombre: user.nombre, rol: user.rol } });
};