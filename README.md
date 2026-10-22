# BoardingBuddy

Spring Boot microservices monorepo (Java 21, Spring Boot 3.x, Gradle multi-module).
The frontend talks only to the gateway; services communicate through Kafka.

```
boarding-buddy/
├── gateway/               # Spring Cloud Gateway: routing, JWT check, rate limiting
├── user-service/          # profiles & roles            -> user.events
├── listing-service/       # properties, photos, PostGIS -> listing.events
├── search-service/        # 2km PostGIS read model      <- listing.events, review.rating-updated
├── review-service/        # reviews & ratings           -> review.submitted, review.rating-updated
├── moderation-service/    # AI trust gate               <- review.submitted -> review.moderated
├── notification-service/  # email & push                <- review.moderated, listing.events
├── events/                # shared event records only, no domain entities
├── frontend/              # existing Next.js app
├── deploy/
│   ├── docker-compose.yml
│   ├── k8s/
│   └── keycloak/
└── Jenkinsfile
```

Identity: Keycloak (STUDENT, LANDLORD, ADMIN). Each service owns its own database and Flyway migrations.

## Build roadmap
1. Foundation — Keycloak, gateway, user-service
2. Listings & search — listing-service, search-service, PostGIS, outbox
3. Reviews & moderation — review-service, moderation-service
4. Operations — notification-service, observability, Jenkins, Kubernetes
