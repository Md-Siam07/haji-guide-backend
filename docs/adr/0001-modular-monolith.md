# ADR 0001: Modular monolith (NestJS) instead of microservices

**Status:** accepted

**Context:** One small team, one product, no proven scaling need yet. The domain (agencies, packages, reviews, complaints) is tightly related.

**Decision:** One deployable NestJS app. Each domain is a module (`agencies`, `packages`, `reviews`, `complaints`, `auth`, `admin`, `uploads`) with its own controller, service and DTOs. Modules talk through exported services, never through each other's tables. Controllers stay thin; business rules live in services; pure logic (filter building, score calculation) lives in plain functions with unit tests.

**Consequences:** Simple deploys and transactions. If a module (e.g. search, chatbot) needs to scale alone later, its service boundary is already clean enough to extract.
