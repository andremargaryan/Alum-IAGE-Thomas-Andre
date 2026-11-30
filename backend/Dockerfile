# Étape 1 : Build du JAR avec Maven
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

# Étape 2 : Exécution de l'application Java
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
# Fuseau de Paris : sinon la JVM du conteneur tourne en UTC, les dates (@CreationTimestamp,
# LocalDateTime.now()) sont décalées d'une heure et le front affiche « Il y a 1 h » pour une notif reçue à l'instant.
ENV TZ=Europe/Paris
ENTRYPOINT ["java", "-Duser.timezone=Europe/Paris", "-jar", "app.jar"]