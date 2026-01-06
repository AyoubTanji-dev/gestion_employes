# Application de Gestion des Employés - Guide de Démarrage

## Architecture Microservices

```
gestion_employes/
├── pom.xml (Parent POM)
├── eureka-server/          → Service de découverte (port 8761)
├── api-gateway/            → Point d'entrée unique (port 8080)
├── auth-service/           → Authentification JWT (port 8084)
├── department-service/     → Gestion départements (port 8082)
├── employee-service/       → Gestion employés (port 8081)
└── salary-service/         → Gestion salaires (port 8083)
```

## Prérequis

- Java 17+
- Maven 3.8+ (ou utiliser le wrapper `mvnw`)
- MySQL (pour auth-service)

## Compilation

```bash
cd c:\Users\pc\Downloads\gestion_employes
.\mvnw.cmd clean compile
```

## Démarrage des Services

**Important : Démarrer les services dans cet ordre !**

### 1. Eureka Server (obligatoire en premier)
```bash
cd eureka-server
..\mvnw.cmd spring-boot:run
```
Vérifier : http://localhost:8761

### 2. API Gateway
```bash
cd api-gateway
..\mvnw.cmd spring-boot:run
```

### 3. Auth Service
```bash
cd auth-service
..\mvnw.cmd spring-boot:run
```
> **Note**: Un utilisateur admin par défaut est créé : `admin` / `admin123`

### 4. Department Service
```bash
cd department-service
..\mvnw.cmd spring-boot:run
```

### 5. Employee Service
```bash
cd employee-service
..\mvnw.cmd spring-boot:run
```

### 6. Salary Service
```bash
cd salary-service
..\mvnw.cmd spring-boot:run
```

## API Endpoints (via Gateway - port 8080)

### Authentification
| Méthode | URL | Description |
|---------|-----|-------------|
| POST | `/auth/register` | Inscription (compte en attente de confirmation) |
| POST | `/auth/login` | Connexion (retourne un token JWT) |
| GET | `/auth/validate?token=...` | Valide un token JWT |

### Administration (Admin uniquement)
| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/auth/admin/pending` | Liste les comptes en attente |
| GET | `/auth/admin/users` | Liste tous les utilisateurs |
| POST | `/auth/admin/confirm/{id}` | Confirme un compte |
| DELETE | `/auth/admin/reject/{id}` | Rejette un compte |

### Départements

| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/api/departments` | Liste tous les départements |
| GET | `/api/departments/{id}` | Récupère un département |
| POST | `/api/departments` | Crée un département |
| PUT | `/api/departments/{id}` | Met à jour un département |
| DELETE | `/api/departments/{id}` | Supprime un département |

### Employés
| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/api/employees` | Liste tous les employés |
| GET | `/api/employees/{id}` | Récupère un employé |
| GET | `/api/employees/department/{deptId}` | Employés par département |
| POST | `/api/employees` | Crée un employé |
| PUT | `/api/employees/{id}` | Met à jour un employé |
| DELETE | `/api/employees/{id}` | Supprime un employé |

### Salaires
| Méthode | URL | Description |
|---------|-----|-------------|
| GET | `/api/salaries` | Liste tous les salaires |
| GET | `/api/salaries/{id}` | Récupère un salaire |
| GET | `/api/salaries/employee/{empId}` | Salaires par employé |
| POST | `/api/salaries` | Crée un salaire |
| PUT | `/api/salaries/{id}` | Met à jour un salaire |
| DELETE | `/api/salaries/{id}` | Supprime un salaire |

## Exemples d'utilisation (curl)

### Créer un département
```bash
curl -X POST http://localhost:8080/api/departments -H "Content-Type: application/json" -d "{\"nom\":\"Informatique\"}"
```

### Créer un employé
```bash
curl -X POST http://localhost:8080/api/employees -H "Content-Type: application/json" -d "{\"nom\":\"Jean Dupont\",\"poste\":\"Développeur\",\"departementId\":1}"
```

### Créer un salaire
```bash
curl -X POST http://localhost:8080/api/salaries -H "Content-Type: application/json" -d "{\"employeId\":1,\"montant\":5000.00,\"dateVersement\":\"2026-01-01\"}"
```

## Consoles H2 (pour debug)

- Department Service: http://localhost:8082/h2-console (JDBC URL: `jdbc:h2:mem:departmentdb`)
- Employee Service: http://localhost:8081/h2-console (JDBC URL: `jdbc:h2:mem:employeedb`)
- Salary Service: http://localhost:8083/h2-console (JDBC URL: `jdbc:h2:mem:salarydb`)
