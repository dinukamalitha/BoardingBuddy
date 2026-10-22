# listing-service

Landlord listing management.

| | |
|---|---|
| **Owns** | Properties, pricing, photos (presigned S3/MinIO uploads), location pin. Rejects listings >2km from every university. |
| **Database** | PostgreSQL + PostGIS |
| **Sync API** | /listings/** (landlord CRUD) |
| **Kafka** | Publishes `listing.events` via transactional outbox; consumes `user.events` |

Placeholder — implementation not started. See the architecture doc and the root README.
