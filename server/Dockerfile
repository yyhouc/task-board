FROM node:24-alpine

ENV NODE_ENV=production \
    PORT=19999 \
    DATA_DIR=/data

WORKDIR /app

COPY package.json ./
COPY index.mjs store.mjs operations.mjs board-data.mjs admin.mjs ./
COPY assets ./assets

RUN mkdir -p /data && chown -R node:node /data /app

USER node

EXPOSE 19999
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 19999) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "index.mjs"]
