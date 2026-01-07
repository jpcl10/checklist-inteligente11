FROM node:20-alpine

WORKDIR /app

# Install dependencies first (caching)
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code
COPY . .

# Build frontend
RUN npm run build

# Environment setup
ENV NODE_ENV=production
ENV PORT=4000
ENV STORAGE_DIR=/app/storage

# Create storage directory
RUN mkdir -p /app/storage

# Create volume for persistent data
VOLUME ["/app/storage"]

# Expose port
EXPOSE 4000

# Start server
CMD ["node", "server/server.mjs"]
