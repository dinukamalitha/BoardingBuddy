# moderation-service

Background AI trust gate for reviews.

| | |
|---|---|
| **Owns** | AI verdicts (APPROVED / FLAGGED / REJECTED), audit trail. Spring AI + Resilience4j circuit breaker. |
| **Database** | PostgreSQL (small) |
| **Sync API** | Admin only |
| **Kafka** | Consumes `review.submitted`; publishes `review.moderated` |

Placeholder — implementation not started. See the architecture doc and the root README.
