# Stage 1: build the static site (HTML/JS/CSS) with Node.
FROM node:24-alpine AS build
WORKDIR /app
# Dependencies first: this layer is cached and only rebuilds when the lock file changes.
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: serve the built files with nginx. Node is not in the final image.
FROM nginx:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY proxy_headers.inc /etc/nginx/conf.d/proxy_headers.inc
COPY --from=build /app/dist /usr/share/nginx/html
