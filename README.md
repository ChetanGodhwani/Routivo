# Routivo — API Control Plane & Smart Gateway

**One front door for every backend. Manage API routes from a centralized dashboard and update gateway configurations without restarting the gateway.**

---

## What is Routivo?

Routivo is a **multi-tenant API gateway platform** that allows organizations to manage routing rules for their backend services through a centralized dashboard.

The platform consists of three main components:

- **API Management Service:** Manages organizations, users, authentication, and API route configurations.
- **Smart Gateway Service:** Receives incoming requests, matches routes, and forwards requests to the appropriate backend services.
- **Admin Panel:** Provides a web interface to manage organizations and API routes.

### The problem it solves

Without a centralized gateway, backend services often need to handle routing, timeouts, header management, and request tracing independently.

Routivo centralizes these responsibilities and allows administrators to configure routing rules from a dashboard.

### What makes it smart?

Instead of hardcoding routes in configuration files, Routivo uses an event-driven approach:

1. Routes are stored in **MySQL**.
2. When a route is created or updated, the API Management Service publishes a configuration event to **Apache Kafka**.
3. The Smart Gateway Service receives the event and fetches the latest active routes.
4. The gateway refreshes its in-memory route configurations.

**Result:** Route changes take effect without restarting the gateway.

---

## Architecture

```mermaid
flowchart LR
    Panel["React Dashboard (Vite)"] -->|JWT| CP["API Management Service"]
    CP --> DB[("MySQL")]
    CP -->|Configuration Event| K["Apache Kafka"]
    K -->|Event| GW["Smart Gateway Service"]
    GW -->|"Fetch Active Routes"| CP
    Client["Client Application"] -->|API Request| GW
    GW -->|Forward Request| Target["Backend Services"]
```

### How a route change reaches the gateway

```mermaid
sequenceDiagram
    participant T as Tenant Dashboard
    participant C as API Management Service
    participant D as MySQL
    participant K as Kafka
    participant G as Smart Gateway

    T->>C: Create or update route
    C->>D: Save configuration
    C-->>T: Configuration saved
    C->>K: Publish configuration event
    K->>G: Deliver event
    G->>C: Fetch latest active routes
    C-->>G: Return route configurations
    G->>G: Refresh in-memory routes
```

### How a request travels through the gateway

```mermaid
flowchart TD
    A["Incoming Request"] --> B{"Route Matches?"}
    B -- No --> B1["404 - Route Not Found"]
    B -- Yes --> C{"HTTP Method Allowed?"}
    C -- No --> C1["405 - Method Not Allowed"]
    C -- Yes --> D["Apply Header Rules and Rewrite Path"]
    D --> E["Forward Request with Configured Timeout"]
    E --> F{"Target Responded in Time?"}
    F -- No --> F1["504 - Gateway Timeout"]
    F -- Yes --> G["Apply Response Header Rules"]
    G --> H["Return Target Response"]
```

---

## Features

### 1. API Management Service

- **Multi-tenancy:** Each organization manages its own users and API routes.
- **Role-based access control:** Three roles with separate permissions:

  | Role | Responsibility |
  |---|---|
  | `PLATFORM_ADMIN` | Manages organizations and tenant accounts. |
  | `TENANT_ADMIN` | Manages routes belonging to their own organization. |
  | `GATEWAY_SERVICE` | Provides the gateway with read-only access to active routes. |

- **JWT Authentication:** Stateless authentication using signed JWTs containing role and organization information.
- **Organization Management:** Create, update, activate, suspend, and soft-delete organizations.
- **Route Management:** Create, update, activate, deactivate, and delete API routes.
- **Route Configuration:** Configure public paths, target URLs, target path prefixes, HTTP methods, timeouts, and header rules.
- **Route Versioning:** Maintain configuration versions with JSON snapshots.
- **Database Migrations:** Manage database schema changes using Flyway.
- **Centralized Exception Handling:** Maintain consistent API error responses.
- **Kafka Integration:** Publish configuration events whenever route configurations change.

### 2. Smart Gateway Service

- **Dynamic Routing:** Loads route configurations at startup and refreshes them through Kafka events.
- **Path Matching:** Supports Ant-style URL patterns such as `/shop/orders/**`.
- **Path Rewriting:** Maps public API paths to configured target paths.
- **HTTP Method Enforcement:** Rejects HTTP methods that are not allowed by a route.
- **Per-Route Timeouts:** Applies configured timeouts when forwarding requests.
- **Header Management:** Supports adding and removing request and response headers.
- **Correlation IDs:** Uses `X-Correlation-ID` to identify and trace requests.
- **Transparent Proxying:** Preserves the target response's status code, headers, and body.
- **Gateway Authentication:** Uses a dedicated service account to retrieve active route configurations and handles token re-authentication when required.

### 3. Admin Panel

- React-based dashboard built with Vite.
- Role-based navigation and pages.
- Organization management.
- Tenant administrator management.
- API route creation and editing.
- Route activation and deactivation.
- Header rule configuration.
- Route configuration version history.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Backend | Java, Spring Boot |
| Security | Spring Security, OAuth2 Resource Server, JWT |
| Database | MySQL, Spring Data JPA |
| Database Migrations | Flyway |
| Messaging | Apache Kafka, Spring Kafka |
| Gateway HTTP Client | Spring RestClient |
| Frontend | React.js, Vite |
| State Management | Redux Toolkit |
| Routing | React Router |
| HTTP Client | Axios |
| Infrastructure | Docker, Docker Compose |
| Build Tool | Maven |
| API Testing | Postman |

---

## Project Structure

```text
Routivo/
│
├── admin-panel/
│   └── React + Vite Dashboard
│
├── api-management-service/
│   └── Spring Boot Control Plane API
│
├── smart-gateway-service/
│   ├── Spring Boot Gateway
│   └── compose.yaml
│
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Java 21
- Maven
- MySQL
- Docker Desktop
- Node.js and npm
- IntelliJ IDEA (recommended)

### 1. Clone the repository

```bash
git clone https://github.com/ChetanGodhwani/Routivo.git
cd Routivo
```

### 2. Configure environment variables

Create a `.env` file in the root directory of the project.

Add the following configuration and replace the placeholder values with your local credentials:

```properties
DB_USERNAME=your_mysql_username
DB_PASSWORD=your_mysql_password

JWT_SECRET=your_long_random_jwt_secret_at_least_32_characters

GATEKEEPER_GATEWAY_USERNAME=gateway-service
GATEKEEPER_GATEWAY_PASSWORD=your_gateway_password
GATEKEEPER_MANAGEMENT_URL=http://localhost:8081

GATEKEEPER_KAFKA_SERVERS=localhost:9092
GATEKEEPER_CONFIGURATION_TOPIC=gateway-configuration-events
GATEKEEPER_CONFIGURATION_GROUP=smart-gateway-configuration
```

**Important:**
- Keep the `.env` file in the project root.
- Never commit your database password or JWT secret.
- The `.env` file is excluded from Git using `.gitignore`.
- Both backend services load their environment configuration from this file.

### 3. Create the MySQL database

Open MySQL and execute:

```sql
CREATE DATABASE gatekeeper_management;
```

Flyway automatically handles the database schema migrations when the API Management Service starts.

### 4. Start Kafka and Redis

Open a terminal in the `smart-gateway-service` directory:

```bash
docker compose up -d
```

This starts the Kafka and Redis containers.

Kafka is used for route configuration events. Redis is currently included in the infrastructure setup but is not yet integrated into the application logic.

### 5. Run the API Management Service

Open the `api-management-service` project in IntelliJ IDEA and run its Spring Boot application.

Alternatively, use PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

The API Management Service runs on:

```text
http://localhost:8081
```

### 6. Run the Smart Gateway Service

Open the `smart-gateway-service` project in IntelliJ IDEA and run its Spring Boot application.

Alternatively, use PowerShell:

```powershell
.\mvnw.cmd spring-boot:run
```

The Smart Gateway Service runs on:

```text
http://localhost:8080
```

**Note:** Start the API Management Service before the Smart Gateway Service because the gateway fetches active route configurations from the management API.

### 7. Run the Admin Panel

Open another terminal:

```powershell
cd admin-panel
npm install
npm run dev
```

The dashboard runs at:

```text
http://localhost:5173
```

Vite proxies `/api` requests to the API Management Service running on port `8081`.

### Application Startup Order

```text
MySQL
  ↓
Kafka (Docker Compose)
  ↓
API Management Service
  ↓
Smart Gateway Service
  ↓
Admin Panel
```

---

## End-to-End Testing

You can test Routivo by configuring a route that forwards requests to a public test API.

### Example Route Configuration

1. Log in to the dashboard using the seeded platform administrator account.
2. Navigate to **Organizations** and create a new organization.
3. Create a tenant administrator account for that organization.
4. Activate the organization.
5. Log in using the tenant administrator account.
6. Navigate to **Routes** and create the following route:

| Configuration | Value |
|---|---|
| Route ID | `posts` |
| Public Path Pattern | `/fastfood/posts/**` |
| Target Base URL | `https://jsonplaceholder.typicode.com` |
| Target Path Prefix | `/posts` |
| Allowed Methods | `GET` |
| Timeout | `5000 ms` |
| Active | Enabled |

### Send a Request Through the Gateway

Instead of calling the target API directly, send the request through Routivo:

```bash
curl -i http://localhost:8080/fastfood/posts/1
```

The gateway matches the configured route, rewrites the path, forwards the request, and returns the target API response.

### Test Dynamic Route Updates

1. Deactivate the route from the dashboard.
2. Send the same request again.
3. The gateway should return `404 No route found`.
4. Activate the route again and retry.

This demonstrates how route configurations can be updated without restarting the gateway.

---

## API Overview

### Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate and obtain a JWT. |

### Platform Administration

| Method | Endpoint | Purpose |
|---|---|---|
| `GET / POST` | `/api/platform/organizations` | List and create organizations. |
| `PATCH` | `/api/platform/organizations/{id}/status` | Activate or suspend an organization. |
| `GET / POST / PUT / DELETE` | `/api/platform/organizations/{id}/tenant-admin` | Manage tenant administrator accounts. |

### Tenant Management

| Method | Endpoint | Purpose |
|---|---|---|
| `GET / POST / PUT / DELETE` | `/api/tenant/routes` | Manage routes belonging to the tenant's organization. |

### Gateway Communication

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/gateway/routes` | Retrieve active route configurations. |

---

## Design Decisions

| Decision | Reason |
|---|---|
| Separate Control Plane and Gateway | Separates configuration management from live request processing. |
| MySQL for Route Persistence | Stores organizations, users, routes, and configuration versions. |
| Kafka for Configuration Updates | Enables event-driven communication between the control plane and gateway. |
| In-Memory Route Configurations | Avoids fetching route configurations from the management API for every incoming request. |
| Dedicated Gateway Account | Restricts gateway access to the operations it needs. |
| JWT-Based Tenant Isolation | Uses signed token claims to identify the caller's organization. |
| Flyway Migrations | Provides version-controlled and repeatable database schema changes. |
| Transparent Proxying | Preserves the target service's response instead of replacing it with a generic gateway response. |

---

## Roadmap

The following features are planned and have not yet been implemented:

- [ ] Redis-based rate limiting per route.
- [ ] Idempotent POST request handling using `Idempotency-Key`.
- [ ] End-user authentication and authorization at the gateway.
- [ ] Analytics service using Kafka and MongoDB.
- [ ] Audit trail for configuration changes.
- [ ] Unit and integration testing.
- [ ] Swagger / OpenAPI documentation.
- [ ] Dockerfiles for individual application services.

---

## What I Learned Building This

- Designing a multi-tenant backend application.
- Implementing authentication and role-based authorization using Spring Security and JWT.
- Building a custom API gateway and request forwarding flow.
- Implementing dynamic route configuration and path rewriting.
- Using Apache Kafka for event-driven communication.
- Managing relational database schemas with Flyway.
- Integrating a React dashboard with Spring Boot REST APIs.
- Running supporting infrastructure using Docker Compose.

---

## Author

**Chetan Godhwani**

Full-Stack Developer | Java | Spring Boot | React.js | MySQL | Apache Kafka

- GitHub: [@ChetanGodhwani](https://github.com/ChetanGodhwani)
- Project Repository: [Routivo](https://github.com/ChetanGodhwani/Routivo)