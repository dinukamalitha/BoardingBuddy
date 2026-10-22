# deploy

- `docker-compose.yml` — local dev: PostGIS, Kafka (KRaft), Keycloak, MinIO and all services.
- `k8s/` — production manifests, one Deployment per service (Search gets an HPA first).
- `keycloak/` — realm export with roles STUDENT, LANDLORD, ADMIN and Google sign-in.
