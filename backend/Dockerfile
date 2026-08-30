FROM node:22-alpine AS base

WORKDIR /app

RUN apk add --no-cache curl

COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src
COPY data ./data

EXPOSE 1949

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:1949/api/health || exit 1

CMD ["node", "src/server.js"]
