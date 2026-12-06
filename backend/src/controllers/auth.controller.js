import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';

const SALT_ROUNDS = 12;

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function setAuthCookie(res, token) {
  res.cookie('kopikita_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();

  const existing = await query('SELECT id FROM users WHERE email = $1', [
    normalizedEmail,
  ]);
  if (existing.rowCount > 0) {
    return res.status(409).json({
      success: false,
      message: 'Email sudah terdaftar. Silakan masuk.',
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, 'customer')
     RETURNING id, name, email, role, created_at`,
    [name, normalizedEmail, passwordHash]
  );

  const user = result.rows[0];
  const token = signToken(user);
  setAuthCookie(res, token);

  return res.status(201).json({
    success: true,
    message: 'Registrasi berhasil',
    data: { user, token },
  });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase();

  const result = await query(
    'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
    [normalizedEmail]
  );

  if (result.rowCount === 0) {
    return res.status(401).json({
      success: false,
      message: 'Email atau kata sandi salah',
    });
  }

  const userRecord = result.rows[0];
  const isMatch = await bcrypt.compare(password, userRecord.password_hash);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Email atau kata sandi salah',
    });
  }

  const user = {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    role: userRecord.role,
  };
  const token = signToken(user);
  setAuthCookie(res, token);

  return res.json({
    success: true,
    message: 'Berhasil masuk',
    data: { user, token },
  });
}

export async function me(req, res) {
  const result = await query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
    [req.user.id]
  );

  if (result.rowCount === 0) {
    return res.status(401).json({
      success: false,
      message: 'Pengguna tidak ditemukan',
    });
  }

  return res.json({
    success: true,
    data: { user: result.rows[0] },
  });
}

export async function logout(_req, res) {
  res.clearCookie('kopikita_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
  });
  return res.json({
    success: true,
    message: 'Berhasil keluar',
  });
}
