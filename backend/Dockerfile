# Production Dockerfile for SmartERP Express Backend
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Rebuild the source code only when needed
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Create a non-root system user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 expressjs

# Copy dependency modules and files
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Set proper permissions for the non-root user
RUN chown -R expressjs:nodejs /app

USER expressjs

EXPOSE 5000

CMD ["node", "server.js"]
