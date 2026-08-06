FROM nginx:1.27-alpine
COPY index.html styles.css app.js content.js vocabulary-extra.js vocabulary-more.js vocabulary-medical.js /usr/share/nginx/html/
COPY README.md RESEARCH.md DEPLOYMENT.md /usr/share/nginx/html/docs/
EXPOSE 80
