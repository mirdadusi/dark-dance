FROM node:24-alpine
WORKDIR /app
COPY package.json server.js ./
COPY src/ ./src/
COPY dist/ ./dist/
COPY node_modules/ws/ ./node_modules/ws/
RUN mkdir -p /worlds && chown node:node /worlds
USER node
ENV HOST=0.0.0.0 PORT=4177 DARK_DANCE_DATA_DIR=/worlds
VOLUME /worlds
EXPOSE 4177
HEALTHCHECK --interval=30s --timeout=5s --start-period=4s CMD node -e "fetch('http://127.0.0.1:4177/').then(res=>process.exit(res.ok?0:1))"
CMD ["node", "server.js"]
