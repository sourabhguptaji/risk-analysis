const velocity = require('./velocity');
const behavior = require('./behavior');
const profile = require('./profile');

const allRules = [
  ...Object.values(velocity),
  ...Object.values(behavior),
  ...Object.values(profile),
];

async function runRules(event, redis) {
  let total = 0;
  const reasons = [];

  for (const rule of allRules) {
    const res = await rule(event, redis);
    if (res) {
      total += res.score;
      reasons.push(res.reason);
    }
  }

  return { totalScore: total, reasons };
}

module.exports = { runRules };
