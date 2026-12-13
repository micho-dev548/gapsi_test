# Build multi-stage: Node 26 fijo (engines >= 26).
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# Solo dependencias de producción, reproducibles desde el lockfile.
RUN npm ci --omit=dev

FROM node:26-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
# Usuario sin privilegios que trae la imagen oficial.
USER node
# Cloud Run inyecta PORT; 8080 es el valor local por defecto.
EXPOSE 8080
CMD ["node", "src/server.js"]
