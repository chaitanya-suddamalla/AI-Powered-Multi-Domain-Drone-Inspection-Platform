FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --uid 10001 aeroinspect
COPY --from=build /workspace/target/aeroinspect-backend-0.0.1-SNAPSHOT.jar /app/app.jar
RUN mkdir -p /app/uploads && chown -R aeroinspect:aeroinspect /app
USER aeroinspect
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
