FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY express.js websocket.js ./

EXPOSE 3001

CMD ["node", "express.js"]
