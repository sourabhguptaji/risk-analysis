const express = require('express');
const { Kafka } = require('kafkajs');

const app = express();
app.use(express.json());

const kafka = new Kafka({
  clientId: 'event-gateway',
  brokers: ['localhost:9092'],
});

const producer = kafka.producer();

async function start() {
  await producer.connect();

  app.post('/events', async (req, res) => {
    const event = req.body;

    const ip =
    req.headers['x-forwarded-for']?.split(',')[0] ||
    req.socket.remoteAddress;

    const geo = geoip.lookup(ip);

    const enrichedEvent = {
      ...event,
      ip,
      country: geo?.country || null,
      userAgent: req.headers['user-agent'],
      createdAt: new Date().toISOString(),
    };

    await producer.send({
      topic: 'casino.events',
      messages: [
        {
          key: event.player_id,
          value: JSON.stringify(enrichedEvent),
        },
      ],
    });

    res.json({ success: true });
  });

  app.listen(3000, () => console.log('Event Gateway running on 3000'));
}

start();
