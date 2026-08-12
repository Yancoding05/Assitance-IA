require('dotenv').config();

const cors = require('cors');
const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const {
  broadcastInChunks,
  getConnectedClients,
} = require('./websocket');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = Number(process.env.PORT || 3001);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';
const CHUNK_SIZE = Number(process.env.CHUNK_SIZE || 18);
const CHUNK_DELAY_MS = Number(process.env.CHUNK_DELAY_MS || 45);

app.use(
  cors({
    origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.status(200).json({
    service: 'websocket-microservice',
    status: 'ok',
    port: PORT,
    connectedClients: getConnectedClients(wss).length,
  });
});

app.post('/send', async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message : '';

  if (!message.trim()) {
    return res.status(400).json({ error: 'Le champ message est obligatoire.' });
  }

  if (getConnectedClients(wss).length === 0) {
    return res.status(503).json({ error: 'Aucun client WebSocket connecte.' });
  }

  try {
    const chunksSent = await broadcastInChunks(wss, message, {
      chunkSize: CHUNK_SIZE,
      delayMs: CHUNK_DELAY_MS,
    });

    return res.status(200).json({
      success: true,
      chunksSent,
      connectedClients: getConnectedClients(wss).length,
    });
  } catch (error) {
    console.error('POST /send:', error);
    return res.status(500).json({ error: 'Erreur pendant le streaming.' });
  }
});

wss.on('connection', (socket, request) => {
  console.log(`Client WebSocket connecte: ${request.socket.remoteAddress}`);

  socket.on('close', () => {
    console.log('Client WebSocket deconnecte');
  });

  socket.on('error', (error) => {
    console.error('Erreur WebSocket:', error.message);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`websocket-microservice ecoute sur le port ${PORT}`);
});
