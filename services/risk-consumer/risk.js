const redis = require('./redis');

async function updateCounters(event) {
  try {
  console.log('Updating counters for event:', event);
  const user = event.player_id;

  if (!user) return;

  const keyBase = `risk:user:${user}`;
  console.log('Updating counters for key base:', keyBase);
  // deposit counter (1 min window)
  if (event.event_type === 'deposit') {
    const key = `${keyBase}:deposits:60`;

    await redis.incr(key);
    await redis.expire(key, 60);
    console.log(`Incremented deposit counter for user ${user}`);
  }

  // bet counter (10 sec window)
  if (event.event_type === 'bet') {
    const key = `${keyBase}:bets:10`;

    await redis.incr(key);
    await redis.expire(key, 10);
  }
} catch (error) {
    console.error('Error updating counters:', error);
}
}

async function getDepositCount(user) {
  return Number(await redis.get(`risk:user:${user}:deposits:60`)) || 0;
}

module.exports = {
  updateCounters,
  getDepositCount,
};
