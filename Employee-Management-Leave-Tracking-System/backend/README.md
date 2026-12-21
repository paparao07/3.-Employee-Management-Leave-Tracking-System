# Backend – Employee Management & Leave Tracking System

## Requirements
- JDK 17+
- Maven (or Eclipse Maven integration)
- MySQL 8+

## Configure
Edit `src/main/resources/application.properties` to set your MySQL username/password, admin credentials, JWT secret and token expiry. The database `employee_management_db` is created automatically.

The sample admin account is `admin` / `Admin@123`. Change it before sharing or deploying. Replace the sample Base64 JWT secret with a random Base64-encoded key of at least 32 bytes. Do not commit real credentials or secrets to GitHub.

## Run
Import the `backend` folder into Eclipse as an Existing Maven Project, wait for dependencies, then run `EmployeeManagementApplication.java` as a Spring Boot App.

Backend URL: http://localhost:8080

## Authentication and authorization
- `POST /api/auth/login` is public and returns a signed JWT.
- Send the token with protected requests using `Authorization: Bearer <token>`.
- Spring Security uses stateless sessions and the JWT filter.
- Admin-only endpoints manage employee records, view all leave requests, approve/reject leave, and view dashboard totals.
- Employee-only endpoints return the signed-in employee's own profile/leave requests, submit leave, and cancel their own pending request.
- Employee passwords are stored as BCrypt hashes.

See the root `README.md` for the endpoint table and complete run instructions.
