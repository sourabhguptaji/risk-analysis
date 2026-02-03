const pool = require('../db');

/*
 All fingerprint/device related fraud checks
 Each function returns:
 { score: number, reason: string } | null
*/


/* ------------------------------------------------
Rule 1 — Multi account same device
Same fingerprint used by many accounts
------------------------------------------------ */
async function multiAccountSameDevice(event) {
  if (!event.fingerprintId) return null;

  const { rows } = await pool.query(
    `
    SELECT COUNT(DISTINCT user_id) AS cnt
    FROM events
    WHERE fingerprint_id = $1
    `,
    [event.fingerprintId]
  );

  const count = Number(rows[0].cnt);

  if (count >= 3) {
    return {
      score: 40,
      reason: 'multi_account_same_device',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 2 — Too many devices for one user
------------------------------------------------ */
async function tooManyDevices(event) {
  const { rows } = await pool.query(
    `
    SELECT COUNT(DISTINCT fingerprint_id) AS cnt
    FROM events
    WHERE user_id = $1
    `,
    [event.userId]
  );

  const count = Number(rows[0].cnt);

  if (count >= 5) {
    return {
      score: 25,
      reason: 'too_many_devices',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 3 — Same IP many accounts (farm/botnet)
------------------------------------------------ */
async function sameIpManyAccounts(event) {
  if (!event.ip) return null;

  const { rows } = await pool.query(
    `
    SELECT COUNT(DISTINCT user_id) AS cnt
    FROM events
    WHERE ip = $1
    `,
    [event.ip]
  );

  const count = Number(rows[0].cnt);

  if (count >= 10) {
    return {
      score: 35,
      reason: 'shared_ip_many_accounts',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 4 — Country mismatch (VPN suspicion)
------------------------------------------------ */
async function countryMismatch(event) {
  // assume event.profileCountry exists later
  if (!event.profileCountry || !event.country) return null;

  if (event.profileCountry !== event.country) {
    return {
      score: 15,
      reason: 'country_mismatch_vpn',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 5 — Device hopping fast
Too many devices within 10 minutes
------------------------------------------------ */
async function fastDeviceSwitch(event) {
  const { rows } = await pool.query(
    `
    SELECT COUNT(DISTINCT fingerprint_id) AS cnt
    FROM events
    WHERE user_id = $1
    AND created_at > NOW() - INTERVAL '10 minutes'
    `,
    [event.userId]
  );

  const count = Number(rows[0].cnt);

  if (count >= 3) {
    return {
      score: 20,
      reason: 'rapid_device_switch',
    };
  }

  return null;
}


/* ------------------------------------------------
Export all rules
------------------------------------------------ */
module.exports = [
  multiAccountSameDevice,
  tooManyDevices,
  sameIpManyAccounts,
  countryMismatch,
  fastDeviceSwitch,
];
