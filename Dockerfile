# The game is plain files (index.html, the .js files and the voice clips), so the container is just nginx serving them.
# Build and try it:   docker build -t lko-game .   then   docker run --rm -p 8080:8080 lko-game   and open http://localhost:8080
# Put it on Cloud Run: gcloud run deploy lko-game --source . --region asia-south1 --allow-unauthenticated
FROM nginx:1.27-alpine

ENV PORT=8080
COPY tools/cloudrun/default.conf.template /etc/nginx/templates/default.conf.template
COPY index.html *.js /usr/share/nginx/html/
COPY voice/ /usr/share/nginx/html/voice/

EXPOSE 8080
