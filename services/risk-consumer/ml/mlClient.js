const axios = require('axios');

async function getMLScore(features) {
  try {
    const res = await axios.post(
      'http://localhost:8000/score',
      features,
      { timeout: 200 }
    );

    return res.data.mlScore || 0;
  } catch (err) {
    console.error('ML service failed, fallback score 0');
    return 0;
  }
}

module.exports = { getMLScore };
