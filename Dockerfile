FROM node:18-alpine AS builder

WORKDIR /app

COPY client/package*.json ./client/
COPY server/package*.json ./server/
COPY package*.json ./

RUN cd client && npm install --registry=https://registry.npmmirror.com
RUN cd server && npm install --registry=https://registry.npmmirror.com
RUN npm install --registry=https://registry.npmmirror.com

COPY . .

RUN cd client && npm run build

FROM node:18-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/server /app/server
COPY --from=builder /app/client/dist /app/client/dist
COPY --from=builder /app/server/data /app/server/data
COPY package*.json ./

RUN cd server && npm install --production --registry=https://registry.npmmirror.com

EXPOSE 3000

CMD ["node", "server/src/index.js"]
