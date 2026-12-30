# The game with its multiplayer server: one small Node program (server.js, no packages) serves the files and the rooms.
# Build and try it:   docker build -t lko-game .   then   docker run --rm -p 8080:8080 lko-game   and open http://localhost:8080
# Put it on Cloud Run (one instance, because the rooms live in its memory; long timeout, because players stay connected):
#   gcloud run deploy lko-game --source . --region asia-south1 --allow-unauthenticated --max-instances 1 --timeout 3600 --concurrency 200
FROM node:22-alpine

WORKDIR /app
ENV PORT=8080 NODE_ENV=production
COPY index.html server.js ./
COPY js/ ./js/
COPY voice/ ./voice/

USER node
EXPOSE 8080
CMD ["node", "server.js"]
