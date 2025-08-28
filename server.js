const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Função para hash de dados sensíveis
const hashData = (data) => {
  if (!data) return undefined;
  return crypto.createHash('sha256').update(data.toLowerCase().trim()).digest('hex');
};

// Rota de teste
app.get('/', (req, res) => {
  res.json({
    status: 'Meta Conversions API is running on Railway',
    timestamp: new Date().toISOString(),
    endpoint: '/api/meta-conversions'
  });
});

// Rota da Meta Conversions API
app.post('/api/meta-conversions', async (req, res) => {
  try {
    const { eventName, eventData, userData } = req.body;

    // Validar dados obrigatórios
    if (!eventName || !eventData) {
      return res.status(400).json({ error: 'eventName and eventData are required' });
    }

    // Obter variáveis de ambiente
    const accessToken = process.env.META_ACCESS_TOKEN;
    const pixelId = process.env.META_PIXEL_ID;
    const datasetId = process.env.META_DATASET_ID;

    if (!accessToken || !pixelId || !datasetId) {
      return res.status(500).json({ error: 'Missing required environment variables' });
    }

    // Preparar dados do usuário com hash
    const hashedUserData = {};
    if (userData) {
      if (userData.email) hashedUserData.em = hashData(userData.email);
      if (userData.phone) hashedUserData.ph = hashData(userData.phone);
      if (userData.firstName) hashedUserData.fn = hashData(userData.firstName);
      if (userData.lastName) hashedUserData.ln = hashData(userData.lastName);
      if (userData.city) hashedUserData.ct = hashData(userData.city);
      if (userData.state) hashedUserData.st = hashData(userData.state);
      if (userData.country) hashedUserData.country = hashData(userData.country);
      if (userData.zipCode) hashedUserData.zp = hashData(userData.zipCode);
    }

    // Preparar payload do evento
    const eventPayload = {
      data: [{
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        action_source: 'website',
        event_source_url: eventData.source_url || 'https://codigodaadvocaciadigital.com.br',
        user_data: hashedUserData,
        custom_data: {
          currency: eventData.currency || 'BRL',
          value: eventData.value || undefined,
          content_name: eventData.content_name || undefined,
          content_category: eventData.content_category || undefined,
          content_ids: eventData.content_ids || undefined,
          contents: eventData.contents || undefined,
          num_items: eventData.num_items || undefined
        }
      }]
    };

    // Enviar evento para Meta Conversions API
    const fetch = (await import('node-fetch')).default;
    const metaResponse = await fetch(
      `https://graph.facebook.com/v18.0/${datasetId}/events?access_token=${accessToken}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(eventPayload)
      }
    );

    const metaResult = await metaResponse.json();

    if (!metaResponse.ok) {
      console.error('Meta API Error:', metaResult);
      return res.status(500).json({
        error: 'Failed to send event to Meta',
        details: metaResult
      });
    }

    // Retornar sucesso
    res.json({
      success: true,
      eventId: eventPayload.data[0].event_id,
      metaResponse: metaResult
    });

  } catch (error) {
    console.error('Error processing request:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Rota de teste GET
app.get('/api/meta-conversions', (req, res) => {
  res.json({
    status: 'Meta Conversions API is running',
    timestamp: new Date().toISOString(),
    method: 'Use POST to send events'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});