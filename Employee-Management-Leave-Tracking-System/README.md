# Employee Management & Leave Tracking System

A Java full-stack project built with Spring Boot 3, Spring Security, JWT, React, Axios and MySQL.

## Features

### Admin
- Sign in and receive a signed JWT.
- View dashboard totals and leave-status statistics.
- Add, view, update and delete employee records.
- Review leave requests and approve or reject pending requests.

### Employee
- Sign in using the email and password created by Admin.
- View their own profile and leave history.
- Apply for leave and cancel only their own pending requests.

## Project folders
- `backend/` – Spring Boot REST API, Spring Security JWT filter, JPA entities and repositories.
- `frontend/` – React + Vite user interface and Axios JWT interceptor.
- `database.sql` – optional database creation script.

## Requirements
- Java 17 or later
- Maven (or Eclipse's embedded Maven support)
- MySQL Server
- Node.js LTS and npm

## 1. Configure MySQL

The default backend configuration in `backend/src/main/resources/application.properties` is:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/employee_management_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=root
```

Change the username/password to match your local MySQL installation. Hibernate creates or updates the tables automatically (`spring.jpa.hibernate.ddl-auto=update`).

## 2. Configure the admin and JWT secret

In `backend/src/main/resources/application.properties`:

```properties
app.admin.username=admin
app.admin.password=Admin@123
app.jwt.secret=VGhpc0lzQURlbW9uU2VjcmV0S2V5Rm9yRW1wbG95ZWVNYW5hZ2VtZW50U3lzdGVtIQ==
app.jwt.expiration-ms=28800000
```

The sample admin credentials are for local learning only. Change the admin password and replace `app.jwt.secret` with your own randomly generated Base64-encoded secret of at least 32 bytes before sharing or deploying the app. Keep secrets out of GitHub. `28800000` milliseconds is eight hours.

## 3. Run the backend

### Eclipse
1. Import the `backend` folder using **File → Import → Existing Maven Projects**.
2. Wait for Maven dependencies to download.
3. Run `EmployeeManagementApplication.java` as a Java Application / Spring Boot App.

### Terminal
From the `backend` folder:

```bash
mvn spring-boot:run
```

Backend URL: `http://localhost:8080`

## 4. Run the frontend

Open a terminal in `frontend`:

```bash
npm install
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

If the backend is hosted elsewhere, create `frontend/.env` with:

```properties
VITE_API_URL=http://localhost:8080/api
```

Restart Vite after changing `.env`.

## 5. First-time usage

1. Choose **Admin Login** and sign in using `admin` / `Admin@123` (unless changed in properties).
2. Open **Employees → Add employee**. Enter employee details and set a password of at least six characters.
3. Logout, choose **Employee Login**, and sign in using the employee email and password.
4. Employee users can submit leave requests and view their own profile/history.
5. Sign in as Admin to approve or reject pending leave requests.

Employee passwords are stored as BCrypt hashes. The frontend stores the JWT in browser local storage and sends it in the `Authorization: Bearer <token>` header for protected API requests. Tokens expire after the configured period. Logging out removes the stored token.

## API endpoints and authorization

All endpoints below require a valid JWT except `POST /api/auth/login`.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/login` | Public |
| GET | `/api/employees` | Admin |
| GET | `/api/employees/{id}` | Admin |
| GET | `/api/employees/me` | Employee |
| POST | `/api/employees` | Admin |
| PUT | `/api/employees/{id}` | Admin |
| DELETE | `/api/employees/{id}` | Admin |
| GET | `/api/leaves` | Admin |
| GET | `/api/leaves/me` | Employee |
| POST | `/api/leaves` | Employee (employee identity comes from JWT) |
| PUT | `/api/leaves/{id}/status` | Admin |
| DELETE | `/api/leaves/{id}` | Employee (own pending request only) |
| GET | `/api/dashboard/summary` | Admin |

### Login request example

```json
{
  "role": "employee",
  "username": "employee@example.com",
  "password": "your-password"
}
```

The response includes `token`, `role`, and the employee profile for employee logins. Use the token on protected requests:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

## Security notes

- Spring Security enforces authentication for all API routes other than login.
- JWT roles restrict Admin and Employee endpoints.
- Employee leave submission uses the authenticated employee identity from the JWT; a client cannot submit leave for another employee by changing an employee ID in the request body.
- Employees can retrieve/cancel only their own leave requests.
- Passwords are BCrypt-hashed.
- This is a learning project, not a production HR system. Before production use, add HTTPS, secret management, rate limiting, audit logging, stricter validation, refresh-token/revocation strategy, and operational monitoring. The sample admin password and JWT secret must be changed.
