# AeroInspect

AeroInspect is a multi-domain drone inspection platform for reviewing infrastructure imagery and defect detections.

## Run the complete application

Install Docker Desktop, then from the project root:

```powershell
docker compose up --build
```

Open `http://localhost:5500`. The stack starts the static frontend, Spring Boot API,
PostgreSQL database, and YOLO inference service.

Registration and login use JWT authentication. User accounts and inspections are stored
in PostgreSQL; uploaded images are stored in a persistent Docker volume.

## Configure YOLO

Place a trained Ultralytics YOLO `.pt` model at `models/aeroinspect.pt`, then restart the
services. The model should be trained for the inspection defects and domains you intend to
support. The inference service returns detected class, confidence, and bounding box; severity
is deliberately marked unassessed until a validated severity policy is defined.

The repository does not include trained weights or a domain-specific dataset. Without weights,
the app clearly reports YOLO as unavailable and does not fabricate predictions.

## Development and tests

Backend tests use an in-memory H2 database:

```powershell
$env:JAVA_HOME = "$env:LOCALAPPDATA\jdks\jdk-25.0.2"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
$mvn = "$env:USERPROFILE\.maven\maven-3.9.15\bin\mvn.cmd"
& $mvn -f springboot-backend/pom.xml test
```

Set `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `JWT_SECRET` in a local `.env`
file before deployment. Do not use the development defaults in production.
