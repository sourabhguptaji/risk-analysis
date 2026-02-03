const axios = require('axios');

let faker;

(async () => {
  faker = (await import('@faker-js/faker')).faker;
  start();
})();

function randomEvent() {
  const types = ['login', 'deposit', 'withdraw', 'bet', 'win'];

  return {
    tenant_id: 'casino_1',
    player_id: '0e0738d8-ce3e-4ded-941c-e054d1876276',//faker.string.uuid(),
    event_type: 'deposit',//faker.helpers.arrayElement(types),
    amount: faker.number.int({ min: 10, max: 500 }),
    currency: 'USD',
    ip: faker.internet.ip(),
    device_id: faker.string.uuid(),
    timestamp: Date.now(),
  };
}

function start() {
  setInterval(async () => {
    await axios.post('http://localhost:3000/events', randomEvent());
    console.log('sent');
  }, 300);
}
