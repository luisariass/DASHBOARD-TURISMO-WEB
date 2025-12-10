# --- Etapa de Construcción (Build Stage) ---
FROM node:20-alpine as build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
# La variable VITE_API_BASE_URL se pasará durante la construcción de Docker Compose
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# --- Etapa de Producción (Production Stage) ---
FROM nginx:1.25-alpine
# Copiar los archivos estáticos construidos a la carpeta que sirve Nginx
COPY --from=build /app/dist /usr/share/nginx/html
# Copiar una configuración personalizada de Nginx (la crearemos a continuación)
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]