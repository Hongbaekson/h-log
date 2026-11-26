FROM node:24-alpine@sha256:d32cdf619f63fe0471182d08996dd516c6275bb5fd31ae06e55a570bd9e1ad43 AS deps

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine@sha256:d32cdf619f63fe0471182d08996dd516c6275bb5fd31ae06e55a570bd9e1ad43 AS job-deps

WORKDIR /app

COPY --chown=node:node package.json package-lock.json ./
RUN chown node:node /app
USER node
RUN npm ci --omit=dev

FROM node:24-alpine@sha256:d32cdf619f63fe0471182d08996dd516c6275bb5fd31ae06e55a570bd9e1ad43 AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM job-deps AS migrations

COPY --chown=node:node deploy/database/runtime-grants.sql ./deploy/database/runtime-grants.sql
COPY --chown=node:node lib ./lib
COPY --chown=node:node migrations ./migrations
COPY --chown=node:node scripts ./scripts

CMD ["npm", "run", "db:migrate"]

FROM job-deps AS worker

COPY --chown=node:node lib ./lib
COPY --chown=node:node scripts ./scripts

CMD ["npm", "run", "worker:once"]

FROM job-deps AS metrics-collector

COPY --chown=node:node lib ./lib
COPY --chown=node:node scripts/observability-collector.mjs ./scripts/
CMD ["node", "--no-warnings", "--experimental-strip-types", "scripts/observability-collector.mjs"]

FROM migrations AS dry-run

CMD ["npm", "run", "dry-run:local"]

FROM node:24-alpine@sha256:d32cdf619f63fe0471182d08996dd516c6275bb5fd31ae06e55a570bd9e1ad43 AS pdf-tools

RUN apk add --no-cache qpdf=12.3.2-r0 poppler-utils=25.12.0-r1 util-linux-misc=2.42.3-r1 font-noto-cjk=0_git20220127-r1 font-dejavu=2.37-r6

FROM pdf-tools AS resume-pdf-test
WORKDIR /app
COPY --chown=node:node lib ./lib
COPY --chown=node:node scripts ./scripts
USER node
CMD ["node", "--no-warnings", "--test", "--experimental-strip-types", "scripts/resume-pdf.processor.test.mjs"]

FROM pdf-tools AS runner

WORKDIR /app

ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nextjs -G nodejs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/@img ./node_modules/@img
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
