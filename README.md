# AeroInspect

AeroInspect is a multi-domain drone inspection platform for reviewing infrastructure imagery and defect detections.

## Current phase

The frontend application shell and user workflows are implemented. Spring Boot now provides
JWT authentication, user-owned inspection CRUD, dashboard data, image uploads and detection
status APIs. The frontend remains connected to live backend data where available. AI and report
content is not fabricated: no detection model is configured yet.

## Run the frontend

Open `frontend/index.html` directly in a browser, or serve the frontend directory:

```powershell
cd frontend
python -m http.server 5500
```

Then open `http://localhost:5500`.

When Spring Boot is available, the frontend API client sends requests to
`http://localhost:8080/api`.

## Run Spring Boot locally

From the project root:

```powershell
$env:JAVA_HOME = "$env:LOCALAPPDATA\jdks\jdk-25.0.2"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
$mvn = "$env:USERPROFILE\.maven\maven-3.9.15\bin\mvn.cmd"
& $mvn -f springboot-backend/pom.xml test
& $mvn -f springboot-backend/pom.xml spring-boot:run
```

The backend uses PostgreSQL by default. Development defaults are:

- Database: `aeroinspect`
- Username: `aeroinspect`
- Password: `aeroinspect`
- Port: `8080`

Use environment variables `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`,
`UPLOAD_DIR`, `AI_BASE_URL` and `SERVER_PORT` for configuration.
