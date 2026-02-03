const pool = require('../db');

/*
 Stake / betting behavior fraud rules
 Only triggered for bet events
*/


/* ------------------------------------------------
Rule 1 — Very large bet spike
Sudden unusually high bet
------------------------------------------------ */
async function largeBetSpike(event) {
  if (event.type !== 'bet') return null;

  const { rows } = await pool.query(
    `
    SELECT AVG(amount) AS avg
    FROM events
    WHERE user_id = $1
    AND type = 'bet'
    AND created_at > NOW() - INTERVAL '24 hours'
    `,
    [event.userId]
  );

  const avg = Number(rows[0].avg || 0);

  if (avg > 0 && event.amount > avg * 5) {
    return {
      score: 25,
      reason: 'large_bet_spike',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 2 — Rapid bet spam (bot clicking)
Too many bets in short time
------------------------------------------------ */
async function rapidBetSpam(event) {
  if (event.type !== 'bet') return null;

  const { rows } = await pool.query(
    `
    SELECT COUNT(*) AS cnt
    FROM events
    WHERE user_id = $1
    AND type = 'bet'
    AND created_at > NOW() - INTERVAL '10 seconds'
    `,
    [event.userId]
  );

  const count = Number(rows[0].cnt);

  if (count >= 15) {
    return {
      score: 40,
      reason: 'rapid_bet_spam_bot',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 3 — Exact repeated bet amount (script/bot)
Same bet amount repeated many times
------------------------------------------------ */
async function repeatedExactBets(event) {
  if (event.type !== 'bet') return null;

  const { rows } = await pool.query(
    `
    SELECT COUNT(*) AS cnt
    FROM events
    WHERE user_id = $1
    AND type = 'bet'
    AND amount = $2
    AND created_at > NOW() - INTERVAL '5 minutes'
    `,
    [event.userId, event.amount]
  );

  const count = Number(rows[0].cnt);

  if (count >= 25) {
    return {
      score: 30,
      reason: 'repeated_exact_bets_bot_pattern',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 4 — Martingale doubling pattern
100 → 200 → 400 → 800 style
------------------------------------------------ */
async function martingalePattern(event) {
  if (event.type !== 'bet') return null;

  const { rows } = await pool.query(
    `
    SELECT amount
    FROM events
    WHERE user_id = $1
    AND type = 'bet'
    ORDER BY created_at DESC
    LIMIT 4
    `,
    [event.userId]
  );

  if (rows.length < 4) return null;

  const [a, b, c, d] = rows.map(r => Number(r.amount));

  if (a === b * 2 && b === c * 2 && c === d * 2) {
    return {
      score: 35,
      reason: 'martingale_doubling_pattern',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 5 — All-in betting (balance dumping / abuse)
------------------------------------------------ */
async function allInBehavior(event) {
  if (event.type !== 'bet') return null;
  if (!event.balanceBefore) return null;

  const ratio = event.amount / event.balanceBefore;

  if (ratio >= 0.9) {
    return {
      score: 20,
      reason: 'all_in_bet_behavior',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 6 — Too many losses quickly (bonus abuse)
------------------------------------------------ */
async function consecutiveLosses(event) {
  if (event.type !== 'bet') return null;

  const { rows } = await pool.query(
    `
    SELECT result
    FROM events
    WHERE user_id = $1
    AND type = 'bet'
    ORDER BY created_at DESC
    LIMIT 10
    `,
    [event.userId]
  );

  if (rows.length < 10) return null;

  const allLoss = rows.every(r => r.result === 'lose');

  if (allLoss) {
    return {
      score: 30,
      reason: 'consecutive_losses_bonus_abuse',
    };
  }

  return null;
}


/* ------------------------------------------------
Rule 7 — High frequency wagering (bonus clear bot)
------------------------------------------------ */
async function highWagerVelocity(event) {
  if (event.type !== 'bet') return null;

  const { rows } = await pool.query(
    `
    SELECT SUM(amount) AS total
    FROM events
    WHERE user_id = $1
    AND type = 'bet'
    AND created_at > NOW() - INTERVAL '2 minutes'
    `,
    [event.userId]
  );

  const total = Number(rows[0].total || 0);

  if (total > 50000) {
    return {
      score: 35,
      reason: 'high_wager_velocity',
    };
  }

  return null;
}


/* ------------------------------------------------
Export all stake rules
------------------------------------------------ */
module.exports = [
  largeBetSpike,
  rapidBetSpam,
  repeatedExactBets,
  martingalePattern,
  allInBehavior,
  consecutiveLosses,
  highWagerVelocity,
];
