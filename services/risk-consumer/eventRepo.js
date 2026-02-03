const pool = require('./db');
const crypto = require('crypto');

async function insertEvent(event) {
  await pool.query(
    `INSERT INTO events
     (id, user_id, event_type, amount, currency, ip_address, device_id, raw_payload)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      crypto.randomUUID(),
      event.user_id,
      event.event_type,
      event.amount,
      event.currency,
      event.ip,
      event.device_id,
      event
    ]
  );
}

module.exports = { insertEvent };
