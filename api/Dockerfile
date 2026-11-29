# Builds and runs the PFT API. Used by Render (render.yaml).
# The build image pins the same Maven version as .mvn/wrapper/maven-wrapper.properties.
FROM maven:3.9.11-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY . .
RUN mvn -B -q package -DskipTests

FROM eclipse-temurin:25-jre
RUN useradd --system --uid 10001 pft
USER pft
WORKDIR /app
COPY --from=build /workspace/app/target/pft-api.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
