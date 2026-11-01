FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY server ./server
COPY dist ./dist
USER node
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server/index.mjs"]
