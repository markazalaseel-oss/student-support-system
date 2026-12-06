# Image for the web interface: plain HTML, CSS and JavaScript need no build
# step, so nginx serves the files as they are.
FROM nginx:1.27-alpine

# Replaces nginx's default site with ours, which also proxies /api.
COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY index.html /usr/share/nginx/html/
COPY css /usr/share/nginx/html/css
COPY js /usr/share/nginx/html/js

EXPOSE 80
