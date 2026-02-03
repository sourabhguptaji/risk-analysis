const redis = require('./redis');

const SCORE_KEY = (user) => `risk:user:${user}:score`;

async function addScore(userId, points) {
  const key = SCORE_KEY(userId);

  const score = await redis.incrBy(key, points);

  // auto expire score after 1 hour (sliding window risk)
  await redis.expire(key, 3600);

  return score;
}

async function getScore(userId) {
  return Number(await redis.get(SCORE_KEY(userId))) || 0;
}

module.exports = {
  addScore,
  getScore,
};
