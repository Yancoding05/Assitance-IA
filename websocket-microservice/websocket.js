const { WebSocket } = require('ws');

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const splitIntoChunks = (text, chunkSize = 18) => {
  const chunks = [];

  for (let index = 0; index < text.length; index += chunkSize) {
    chunks.push(text.slice(index, index + chunkSize));
  }

  return chunks;
};

const getConnectedClients = (wss) =>
  [...wss.clients].filter((client) => client.readyState === WebSocket.OPEN);

const broadcastInChunks = async (wss, message, options = {}) => {
  const chunkSize = Number(options.chunkSize || 18);
  const delayMs = Number(options.delayMs || 45);
  const chunks = splitIntoChunks(message, chunkSize);

  for (const chunk of chunks) {
    const clients = getConnectedClients(wss);

    for (const client of clients) {
      client.send(chunk);
    }

    await sleep(delayMs);
  }

  return chunks.length;
};

module.exports = {
  broadcastInChunks,
  getConnectedClients,
  splitIntoChunks,
};
