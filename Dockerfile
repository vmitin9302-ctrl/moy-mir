FROM node:26.15.0-bookworm-slim AS build
WORKDIR /srv
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install --global pnpm@11.25.0 && pnpm install --frozen-lockfile
COPY tsconfig.json playwright.config.ts THIRD_PARTY_NOTICES.md ./
COPY docs/licenses docs/licenses
COPY apps apps
COPY packages packages
COPY content content
COPY art art
COPY tools tools
COPY tests tests
RUN pnpm build && CI=true pnpm prune --prod

FROM node:26.15.0-bookworm-slim AS application
ENV NODE_ENV=production
WORKDIR /srv
COPY --from=build /srv/node_modules node_modules
COPY --from=build /srv/apps/api apps/api
COPY --from=build /srv/apps/web/dist apps/web/dist
COPY --from=build /srv/packages/database packages/database
COPY --from=build /srv/packages/contracts packages/contracts
COPY --from=build /srv/content content
COPY --from=build /srv/tools/ops tools/ops
COPY package.json ./
RUN mkdir -p .local /runtime && chown node:node .local /runtime
USER node
CMD ["node","apps/api/serve-school.mjs"]

FROM postgres:18-bookworm AS maintenance
WORKDIR /srv
COPY --from=application /usr/local/bin/node /usr/local/bin/node
COPY --from=application /srv/node_modules node_modules
COPY --from=application /srv/tools/ops tools/ops
COPY package.json ./
RUN mkdir -p /backups && chown 1000:1000 /backups
USER 1000:1000
ENTRYPOINT ["node","tools/ops/maintenance.mjs"]
CMD ["schedule"]
