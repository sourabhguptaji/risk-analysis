// rules/velocity.js

async function rapidDepositRule(event, redis) {
    if (event.event_type !== 'deposit') return;
  
    const count = Number(await redis.get(`risk:user:${event.user_id}:deposits:60`)) || 0;
  
    if (count >= 5) {
      return { score: 50, reason: 'Rapid deposits' };
    }
  }
  
  async function betVelocityRule(event, redis) {
    if (event.event_type !== 'bet') return;
  
    const count = Number(await redis.get(`risk:user:${event.user_id}:bets:10`)) || 0;
  
    if (count >= 20) {
      return { score: 30, reason: 'High bet velocity' };
    }
  }
  
  async function rapidWithdrawalRule(event, redis) {
    if (event.event_type !== 'withdraw') return;
  
    const count = Number(await redis.get(`risk:user:${event.user_id}:withdraws:120`)) || 0;
  
    if (count >= 3) {
      return { score: 70, reason: 'Rapid withdrawals' };
    }
  }
  
  async function loginBurstRule(event, redis) {
    if (event.event_type !== 'login') return;
  
    const count = Number(await redis.get(`risk:user:${event.user_id}:logins:30`)) || 0;
  
    if (count >= 10) {
      return { score: 40, reason: 'Login burst' };
    }
  }
  
  module.exports = {
    rapidDepositRule,
    betVelocityRule,
    rapidWithdrawalRule,
    loginBurstRule,
  };
  