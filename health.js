const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 1, idleTimeoutMillis: 5000 });
module.exports = async (_req, res) => {
  try {
    const result = await pool.query(`SELECT 1 AS ok,
      to_regclass('public.clientes') IS NOT NULL AS clientes,
      to_regclass('public.agendamentos') IS NOT NULL AS agendamentos,
      to_regclass('public.fila') IS NOT NULL AS fila,
      to_regclass('public.promocoes') IS NOT NULL AS promocoes,
      to_regclass('public.totp_challenges') IS NOT NULL AS totp_challenges,
      to_regclass('public.repasses_pagamentos') IS NOT NULL AS repasses_pagamentos,
      EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='clientes' AND column_name='pin_hash') AS pin_hash`);
    const checks = result.rows[0];
    const healthy = Object.entries(checks).every(([key, value]) => key === 'ok' || value === true);
    res.statusCode = healthy ? 200 : 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ status: healthy ? 'ok' : 'degraded', checks }));
  } catch (error) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ status: 'error', error: 'Database unavailable' }));
  }
};
