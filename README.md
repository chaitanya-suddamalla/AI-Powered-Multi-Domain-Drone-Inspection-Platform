# AeroInspect

AeroInspect is a multi-domain drone inspection platform for reviewing infrastructure imagery and defect detections.

## Current phase

The complete frontend prototype is implemented. The application shell, authentication screens,
dashboard, inspection creation, upload, results, history, details, report and profile pages
are present. Dashboard, history and report examples are explicitly labelled as previews.
No fake AI predictions or saved inspection results are generated.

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
$mvn = "$env:LOCALAPPDATA\AeroInspect-tools\apache-maven-3.9.9\bin\mvn.cmd"
& $mvn -f springboot-backend/pom.xml spring-boot:run
```

The backend uses PostgreSQL by default. Development defaults are:

- Database: `aeroinspect`
- Username: `aeroinspect`
- Password: `aeroinspect`
- Port: `8080`

Use environment variables `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`,
`UPLOAD_DIR`, `AI_BASE_URL` and `SERVER_PORT` for configuration.
