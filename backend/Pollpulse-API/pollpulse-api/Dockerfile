# ---- build stage: compile + package the fat jar ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -q -B clean package -DskipTests

# ---- run stage: slim JRE ----
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
# MaxRAMPercentage keeps the JVM heap inside the Fly machine's memory limit.
ENTRYPOINT ["sh", "-c", "java -XX:MaxRAMPercentage=70.0 -jar /app/app.jar"]
