require('dotenv').config();

const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const Message = require('./models/Message');

const app = express();

const PORT = Number(process.env.PORT || 3002);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/teccartgpt';
const LAMBDA_URL = process.env.LAMBDA_URL;
const WEBSOCKET_SEND_URL =
  process.env.WEBSOCKET_SEND_URL || 'http://localhost:3001/send';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

app.use(
  cors({
    origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN,
  })
);
app.use(express.json({ limit: '1mb' }));

const extractAssistantResponse = (rawText) => {
  if (!rawText) {
    return '';
  }

  try {
    const parsed = JSON.parse(rawText);

    // Cas où la Lambda retourne { statusCode, body }
    if (parsed && typeof parsed.body === 'string') {
      try {
        const parsedBody = JSON.parse(parsed.body);
        return (
          parsedBody?.choices?.[0]?.message?.content ||
          parsedBody?.message ||
          parsed.body
        );
      } catch {
        return parsed.body;
      }
    }

    // Cas où OpenRouter serait retourné directement.
    return (
      parsed?.choices?.[0]?.message?.content ||
      parsed?.message ||
      (typeof parsed === 'string' ? parsed : rawText)
    );
  } catch {
    // La Function URL peut retourner directement le texte généré.
    return rawText;
  }
};

app.get('/', (req, res) => {
  res.status(200).json({
    service: 'main-microservice',
    status: 'ok',
    port: PORT,
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.get('/messages', async (req, res) => {
  try {
    const messages = await Message.find({})
      .sort({ createdAt: 1 })
      .select('role content createdAt updatedAt');

    res.status(200).json({ messages });
  } catch (error) {
    console.error('GET /messages:', error.message);
    res.status(500).json({ error: 'Impossible de charger les messages.' });
  }
});

app.post('/generate', async (req, res) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';

  if (!prompt) {
    return res.status(400).json({ error: 'Le prompt est obligatoire.' });
  }

  if (!LAMBDA_URL) {
    return res.status(500).json({ error: 'LAMBDA_URL n est pas configuree.' });
  }

  try {
    // 1) Sauvegarde le message utilisateur dans MongoDB.
    await Message.create({
      role: 'user',
      content: prompt,
    });

    // 2) Appelle AWS Lambda avec le prompt.
    const lambdaResponse = await fetch(LAMBDA_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt }),
    });

    const lambdaRawBody = await lambdaResponse.text();

    if (!lambdaResponse.ok) {
      console.error('Erreur Lambda:', lambdaResponse.status, lambdaRawBody);
      return res.status(502).json({ error: 'La fonction Lambda a retourne une erreur.' });
    }

    const assistantResponse = extractAssistantResponse(lambdaRawBody).trim();

    if (!assistantResponse) {
      return res.status(502).json({ error: 'Aucune reponse IA recue.' });
    }

    // 3) Sauvegarde la reponse assistant dans MongoDB.
    await Message.create({
      role: 'assistant',
      content: assistantResponse,
    });

    // 4) Envoie la reponse complete au websocket-microservice.
    const websocketResponse = await fetch(WEBSOCKET_SEND_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: assistantResponse }),
    });

    if (!websocketResponse.ok) {
      const websocketError = await websocketResponse.text();
      console.error('Erreur websocket-microservice:', websocketResponse.status, websocketError);
      return res.status(502).json({
        error: 'La reponse IA a ete generee, mais le streaming WebSocket a echoue.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Reponse generee, sauvegardee et envoyee au service WebSocket.',
    });
  } catch (error) {
    console.error('POST /generate:', error);
    return res.status(500).json({ error: 'Erreur interne pendant la generation.' });
  }
});

const start = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB connecte');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`main-microservice ecoute sur le port ${PORT}`);
    });
  } catch (error) {
    console.error('Impossible de demarrer le main-microservice:', error.message);
    process.exit(1);
  }
};

start();
