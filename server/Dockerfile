FROM node:20-alpine AS base

WORKDIR /app/server

COPY server/package.json server/package-lock.json* ./
RUN npm install

COPY server/tsconfig.json ./tsconfig.json
COPY server/src ./src
COPY prisma /app/prisma

RUN npm run build
RUN npx prisma generate --schema /app/prisma/schema.prisma

FROM node:20-alpine

WORKDIR /app/server

ENV NODE_ENV=production

COPY --from=base /app/server/package.json /app/server/package-lock.json* ./
RUN npm install --omit=dev

COPY --from=base /app/server/dist ./dist
COPY --from=base /app/prisma /app/prisma
COPY server/entrypoint.sh /app/server/entrypoint.sh
RUN chmod +x /app/server/entrypoint.sh

EXPOSE 4000

ENTRYPOINT ["/app/server/entrypoint.sh"]
