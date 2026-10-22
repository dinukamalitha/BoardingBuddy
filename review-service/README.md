# review-service

Reviews and ratings; accepts reviews instantly (202) as PENDING.

| | |
|---|---|
| **Owns** | Reviews, ratings, moderation status |
| **Database** | PostgreSQL |
| **Sync API** | /reviews/** |
| **Kafka** | Publishes `review.submitted`, `review.rating-updated` via outbox; consumes `review.moderated`, `user.events` |

Placeholder — implementation not started. See the architecture doc and the root README.
