const redis = require('./redis');

const DEPOSIT_LIMIT = 5;
const BET_LIMIT = 20;

async function depositRule(userId) {
  const count =
    Number(await redis.get(`risk:user:${userId}:deposits:60`)) || 0;

  if (count >= DEPOSIT_LIMIT) {
    return { score: 50, reason: 'Rapid deposits' };
  }

  return null;
}

async function betVelocityRule(userId) {
  const count =
    Number(await redis.get(`risk:user:${userId}:bets:10`)) || 0;

  if (count >= BET_LIMIT) {
    return { score: 30, reason: 'High bet velocity' };
  }

  return null;
}

async function runRules(userId) {
  const rules = [depositRule, betVelocityRule];

  let totalScore = 0;
  const reasons = [];

  for (const rule of rules) {
    const result = await rule(userId);

    if (result) {
      totalScore += result.score;
      reasons.push(result.reason);
    }
  }

  return { totalScore, reasons };
}

module.exports = { runRules };
