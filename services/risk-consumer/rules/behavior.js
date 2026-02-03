// rules/behavior.js

async function depositWithdrawRule(event, redis) {
    if (event.event_type !== 'withdraw') return;
  
    const lastDeposit = await redis.get(`risk:user:${event.user_id}:lastDeposit`);
  
    if (!lastDeposit) return;
  
    const diff = Date.now() - Number(lastDeposit);
  
    if (diff < 30000) {
      return { score: 80, reason: 'Deposit → Withdraw immediately' };
    }
  }
  
  async function noGameplayWithdrawRule(event, redis) {
    if (event.event_type !== 'withdraw') return;
  
    const bets = Number(await redis.get(`risk:user:${event.user_id}:bets:300`)) || 0;
  
    if (bets === 0) {
      return { score: 90, reason: 'Withdraw without gameplay' };
    }
  }
  
  async function multiIpRule(event, redis) {
    const key = `risk:user:${event.user_id}:ips`;
  
    await redis.sAdd(key, event.ip);
    await redis.expire(key, 120);
  
    const count = await redis.sCard(key);
  
    if (count >= 3) {
      return { score: 60, reason: 'Multiple IPs quickly' };
    }
  }
  
  async function deviceSwitchRule(event, redis) {
    const key = `risk:user:${event.user_id}:devices`;
  
    await redis.sAdd(key, event.device_id);
    await redis.expire(key, 300);
  
    const count = await redis.sCard(key);
  
    if (count >= 3) {
      return { score: 40, reason: 'Device switching' };
    }
  }
  
  module.exports = {
    depositWithdrawRule,
    noGameplayWithdrawRule,
    multiIpRule,
    deviceSwitchRule,
  };
  