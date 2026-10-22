# search-service

Highest-traffic read path; scales independently (HPA first).

| | |
|---|---|
| **Owns** | Read-optimised listing copy, university coordinates; 2km PostGIS search returning distance_m |
| **Database** | PostgreSQL + PostGIS |
| **Sync API** | /search?universityId=… |
| **Kafka** | Consumes `listing.events`, `review.rating-updated` |

Placeholder — implementation not started. See the architecture doc and the root README.
