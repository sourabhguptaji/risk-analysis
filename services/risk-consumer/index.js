const { Kafka } = require('kafkajs');
const redis = require('./redis');
const { insertEvent } = require('./eventRepo');
const repo = require('./eventRepo');
const { updateCounters } = require('./risk');
const { runRules } = require('./rules');
const { addScore } = require('./scoring');

const { buildFeatures } = require('./ml/features');
const { getMLScore } = require('./ml/mlClient');


const kafka = new Kafka({
  clientId: 'risk-consumer',
  brokers: ['localhost:9092'],
  retry: {
    initialRetryTime: 300,
    retries: 8,
  },
});

const consumer = kafka.consumer({ groupId: 'risk-group' });


async function start() {
  try {
    await consumer.connect();
    console.log('✅ Kafka connected');

    await consumer.subscribe({
      topic: 'casino.events',
      fromBeginning: false,
    });

    console.log('✅ Subscribed to casino.events');

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          if (!message.value) return;

          const event = JSON.parse(message.value.toString());

          /* -----------------------------
             Step 1 → store history
          ------------------------------*/
          await insertEvent(event);
          console.log('Event inserted into DB');


          /* -----------------------------
             Step 2 → update redis counters
          ------------------------------*/
          await updateCounters(event);


          /* -----------------------------
             Step 3 → Rule-based risk
          ------------------------------*/
          const { totalScore, reasons } = await runRules(event, redis);


          /* -----------------------------
             Step 4 → ML scoring
          ------------------------------*/
          let mlScore = 0;

          try {
            const features = await buildFeatures(event, repo);
            mlScore = await getMLScore(features);

            if (mlScore > 0) {
              reasons.push('ml_anomaly');
            }

          } catch (mlErr) {
            console.error('ML scoring failed:', mlErr.message);
          }


          /* -----------------------------
             Step 5 → combine scores
          ------------------------------*/
          const combinedScore = totalScore + mlScore;


          /* -----------------------------
             Step 6 → persist player score
          ------------------------------*/
          if (combinedScore > 0) {
            const finalScore = await addScore(
              event.player_id,
              combinedScore
            );

            console.log(
              `⚠️  Risk score +${combinedScore} (rules=${totalScore}, ml=${mlScore}) → total=${finalScore} | ${reasons.join(', ')}`
            );

            /* -----------------------------
               Step 7 → actions
            ------------------------------*/
            if (finalScore >= 80) {
              console.log(`🚨 BLOCK USER ${event.player_id}`);
            } else if (finalScore >= 50) {
              console.log(`🔍 REVIEW USER ${event.player_id}`);
            }
          }

        } catch (err) {
          console.error('❌ Failed to process message:', err);
        }
      },
    });

    console.log('🚀 Risk consumer running...');

  } catch (err) {
    console.error('❌ Consumer startup failed:', err);
    process.exit(1);
  }
}


start();


/* ------------------------------------------------
   Graceful shutdown (production must-have)
------------------------------------------------ */
process.on('SIGINT', async () => {
  console.log('Shutting down consumer...');
  await consumer.disconnect();
  process.exit(0);
});
