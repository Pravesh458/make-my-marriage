FROM node:24-bookworm-slim AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/index.html frontend/vite.config.js ./
COPY frontend/src/ ./src/
RUN npm run build

FROM eclipse-temurin:21-jdk-noble AS backend-build
WORKDIR /build/backend
COPY backend/pom.xml backend/mvnw ./
COPY backend/.mvn/wrapper/maven-wrapper.properties ./.mvn/wrapper/
COPY backend/src/ ./src/
COPY --from=frontend-build /build/frontend/dist/ ./src/main/resources/static/
RUN sh ./mvnw -B -ntp verify

FROM eclipse-temurin:21-jre-noble AS runtime
WORKDIR /app
COPY --from=backend-build /build/backend/target/make-my-marriage-0.0.1-SNAPSHOT.jar ./app.jar
# Set PORT=8080 in the Vercel test environment to match Spring Boot.
EXPOSE 8080
USER 10001:10001
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
