// rules/profile.js
const pool = require('../db');

async function unusualBetSizeRule(event) {
  if (event.event_type !== 'bet') return;

  const { rows } = await pool.query(
    `SELECT AVG(amount) avg FROM events
     WHERE user_id=$1 AND event_type='bet'`,
    [event.user_id]
  );

  const avg = Number(rows[0].avg || 0);

  if (avg && event.amount > avg * 10) {
    return { score: 50, reason: 'Unusual bet spike' };
  }
}

async function multiAccountDeviceRule(event) {
  const { rows } = await pool.query(
    `SELECT COUNT(DISTINCT user_id) count
     FROM events
     WHERE device_id=$1`,
    [event.device_id]
  );

  if (rows[0].count >= 5) {
    return { score: 100, reason: 'Shared device multiple accounts' };
  }
}

async function bonusAbuseRule(event, redis) {
  if (event.event_type !== 'withdraw') return;

  const deposits = Number(await redis.get(`risk:user:${event.user_id}:deposits:600`)) || 0;
  const withdraws = Number(await redis.get(`risk:user:${event.user_id}:withdraws:600`)) || 0;

  if (deposits >= 3 && withdraws >= 3) {
    return { score: 90, reason: 'Bonus abuse pattern' };
  }
}

async function lossRecoveryRule(event) {
  if (event.event_type !== 'deposit') return;

  const { rows } = await pool.query(
    `SELECT SUM(amount) sum FROM events
     WHERE user_id=$1 AND event_type='bet'`,
    [event.user_id]
  );

  const losses = Number(rows[0].sum || 0);

  if (losses > 1000 && event.amount > losses * 0.5) {
    return { score: 30, reason: 'Loss recovery deposit spike' };
  }
}

module.exports = {
  unusualBetSizeRule,
  multiAccountDeviceRule,
  bonusAbuseRule,
  lossRecoveryRule,
};
