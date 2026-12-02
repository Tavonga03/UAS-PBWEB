const bcrypt = require('bcrypt');
const db = require('../config/db');

exports.findByEmail = async (email) => (await db.execute('SELECT * FROM users WHERE email = ?', [email]))[0][0];

// Registration: the plain password is never stored. bcrypt adds a random salt and hashes it (cost factor 10),
// so the same password gives a different hash each time and cannot be reversed.
exports.create = async ({ name, email, password, role }) => {
  const hash = await bcrypt.hash(password, 10);
  const [r] = await db.execute('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, hash, role]);
  return r.insertId;
};

// Login: look up by email, then bcrypt.compare() the typed password with the stored hash.
// Returns null for both 'unknown email' and 'wrong password' so attackers cannot tell which one failed.
exports.authenticate = async (email, password) => {
  const u = await exports.findByEmail(email);
  return u && (await bcrypt.compare(password, u.password)) ? u : null;
};

exports.listMembers = async () => (await db.execute("SELECT id, name FROM users WHERE role = 'member' ORDER BY name"))[0];
