# events

Shared Kafka event records **only** — no domain entities. Every service depends on this module.

Topics: `listing.events`, `review.submitted`, `review.moderated`, `review.rating-updated`, `user.events`.
Every message is keyed by its entity id. Move to Avro/Protobuf with a schema registry once schemas change often.

Placeholder — implementation not started.
