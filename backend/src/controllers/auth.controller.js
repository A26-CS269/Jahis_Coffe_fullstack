import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { OAuth2Client } from 'google-auth-library';

const SALT_ROUNDS = 12;
const googleClient = new OAuth2Client(env.googleClientId);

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

// Google OAuth2
export async function googleAuth(req, res) {
  const { idToken } = req.body;

  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: env.googleClientId,
  });
  const payload = ticket.getPayload();

  const { email, name, sub: googleId } = payload;

  const normalizedEmail = email.toLowerCase();

  const result = await query(
    'SELECT id, name, email, role FROM users WHERE email = $1',
    [normalizedEmail]
  );

  let user;
  if (result.rowCount === 0) {
    // Register new user
    const passwordHash = await bcrypt.hash(googleId, SALT_ROUNDS);
    const insertResult = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'customer')
       RETURNING id, name, email, role, created_at`,
      [name, normalizedEmail, passwordHash]
    );
    user = insertResult.rows[0];
  } else {
    user = result.rows[0];
  }

  const token = signToken(user);
  setAuthCookie(res, token);

  return res.json({
    success: true,
    message: 'Berhasil masuk dengan Google',
    data: { user, token },
  });
}

export async function googleLogin(req, res) {
  if (!env.googleClientId) {
    return res.status(503).json({
      success: false,
      message: 'Login Google belum dikonfigurasi di server.',
    });
  }

  try {
    const client = new OAuth2Client(env.googleClientId);
    const ticket = await client.verifyIdToken({
      idToken: req.body.credential,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();

    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({
        success: false,
        message: 'Akun Google tidak memiliki email terverifikasi.',
      });
    }

    const normalizedEmail = payload.email.toLowerCase();
    const existingGoogle = await query(
      'SELECT id, name, email, role, google_subject FROM users WHERE google_subject = $1',
      [payload.sub]
    );

    let user;
    if (existingGoogle.rowCount > 0) {
      user = existingGoogle.rows[0];
    } else {
      const existingEmail = await query(
        'SELECT id, name, email, role, google_subject FROM users WHERE email = $1',
        [normalizedEmail]
      );

      if (existingEmail.rowCount > 0) {
        const linked = await query(
          `UPDATE users
           SET google_subject = $1, name = CASE WHEN name IS NULL OR btrim(name) = '' THEN $2 ELSE name END, updated_at = now()
           WHERE id = $3
           RETURNING id, name, email, role, created_at`,
          [payload.sub, payload.name || existingEmail.rows[0].name, existingEmail.rows[0].id]
        );
        user = linked.rows[0];
      } else {
        const created = await query(
          `INSERT INTO users (name, email, role, google_subject)
           VALUES ($1, $2, 'customer', $3)
           RETURNING id, name, email, role, created_at`,
          [payload.name || normalizedEmail.split('@')[0], normalizedEmail, payload.sub]
        );
        user = created.rows[0];
      }
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      message: 'Berhasil masuk dengan Google',
      data: { user, token },
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Credential Google tidak valid atau sudah kedaluwarsa.',
    });
  }
}
