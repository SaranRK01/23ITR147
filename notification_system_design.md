# Stage 1

This document defines the REST API contract, JSON schemas, headers, and real-time delivery options for a campus notification platform. It is intended for backend implementation and for a front-end developer to integrate with.

---

## Overview
- Purpose: deliver, list, and manage user-specific notifications (placements, events, results).
- Authentication: Bearer token (JWT) in `Authorization` header. All endpoints require authentication unless noted.

## Common headers
- `Authorization: Bearer <token>` (required)
- `Content-Type: application/json`
- `Accept: application/json`

API versioning: prefix paths with `/api/v1` (example paths below omit the prefix for brevity).

## Core actions (user stories)
- Fetch a user's notifications (paginated, filter by unread/type).
- Get a single notification detail.
- Mark notifications as read (single / batch / all).
- Acknowledge or act on a notification (e.g., accept invite, view result).
- Receive real-time pushes when new notifications arrive.
- Register device tokens for push notifications (optional).

## Resources and endpoints

1) POST /auth/login
- Purpose: authenticate (example; actual auth may already exist).
- Request body:
```json
{ "email": "user@example.com", "password": "secret" }
```
- Response:
```json
{ "token": "<jwt>", "expiresIn": 3600 }
```

2) GET /notifications
- Query params: `page` (int, default 1), `limit` (int, default 20), `unread` (boolean), `type` (string or comma list), `since` (ISO timestamp)
- Headers: Auth
- Response (200):
```json
{
  "data": [ { /* Notification */ } ],
  "page": 1,
  "limit": 20,
  "total": 123
}
```

3) GET /notifications/:id
- Response (200): single Notification object.

4) POST /notifications/mark-read
- Body:
```json
{ "ids": ["uuid-1","uuid-2"] }
```
- Response (200): `{ "updated": 2 }`

5) POST /notifications/mark-all-read
- Body (optional): `{ "before": "2026-05-18T00:00:00Z" }` to scope.
- Response: `{ "updated": 42 }`

6) POST /notifications/:id/action
- Purpose: register user action (click, accept, dismiss).
- Body:
```json
{ "action": "click", "metadata": { "route": "/placements/123" } }
```

7) POST /devices (optional, for push)
- Body:
```json
{ "platform": "android|ios|web", "token": "fcm-device-token" }
```

8) Realtime endpoints (see Real-time section)

## Notification JSON schema

Notification object (example):
```json
{
  "id": "b6b7f6a6-...",
  "userId": "user-uuid",
  "title": "Placement Drive: Acme Corp",
  "message": "Acme Corp is visiting campus on 2026-06-01.",
  "type": "placement|event|result|system",
  "data": { "referenceId": "123", "details": {} },
  "url": "/placements/123",
  "isRead": false,
  "priority": "low|normal|high",
  "createdAt": "2026-05-18T08:00:00Z",
  "expiresAt": null
}
```

Fields:
- `id` (string, uuid) required
- `userId` (string) required
- `title` (string) required
- `message` (string) required
- `type` (string enum) required
- `data` (object) optional — arbitrary JSON for action payload
- `url` (string) optional — front-end route to open
- `isRead` (boolean) required
- `priority` (enum) optional
- `createdAt`, `expiresAt` (ISO 8601 timestamps)

Error response schema:
```json
{ "error": { "code": "INVALID_TOKEN", "message": "Auth token is invalid." } }
```

## Real-time delivery options

1) WebSocket (recommended for two-way, low-latency)
- Establish: `ws://<host>/notifications?token=<jwt>` or perform an `Authorization` header during upgrade.
- Messages (server -> client): JSON envelope with `event` and `payload`.
Example new-notification message:
```json
{ "event": "notification:new", "payload": { /* Notification object */ } }
```
- Other events: `notification:update`, `notification:read`, `notification:remove`, `ping`.

2) Server-Sent Events (SSE)
- Endpoint: `GET /notifications/stream` with `Authorization` header.
- Sends lines of text as events: `event: notification:new\ndata: {...}\n\n`

3) Push Notifications (optional)
- Use device token registration (`POST /devices`) and a background job to send FCM/APNs messages when notifications are created.

Message contract for real-time clients: send minimal payload for list performance (id, title, shortMessage, type, createdAt, url, priority) and allow client to fetch full object if needed.

## DB model (relational example)
- Table: `notifications`
  - `id` UUID PK
  - `user_id` UUID (indexed)
  - `title` TEXT
  - `message` TEXT
  - `type` VARCHAR(32)
  - `data` JSONB
  - `url` TEXT
  - `is_read` BOOLEAN DEFAULT false
  - `priority` SMALLINT
  - `created_at` TIMESTAMP
  - `expires_at` TIMESTAMP NULL

Indexes: `(user_id, is_read)`, `(user_id, created_at DESC)` for fast listing and unread counts.

Retention: archive or delete notifications older than configured TTL (e.g., 365 days) depending on policy.

## Security & validation
- Verify `Authorization` token and ensure `userId` from token matches resource access.
- Rate-limit endpoints that mutate data.
- Validate all JSON payloads (size, allowed keys) and sanitize `data` before storing or returning.

## Example flows

- New notification delivery:
  1. Backend creates row in `notifications` for specific user(s).
  2. Enqueue job to deliver real-time message: send via WS/SSE to connected clients.
  3. Enqueue push job if device tokens exist.

- User reads notification:
  1. Frontend calls `POST /notifications/mark-read` with ids.
  2. Server updates DB and broadcasts `notification:read` event via WS/SSE to update other clients.

## Status codes
- 200 OK: successful GET/POST (non-creation)
- 201 Created: resource created (if endpoint creates server-side resource)
- 204 No Content: successful action no body
- 400 Bad Request: validation error
- 401 Unauthorized: auth missing/invalid
- 403 Forbidden: accessing others' notifications
- 404 Not Found: notification not found
- 429 Too Many Requests: rate limiting

## Implementation notes / naming conventions
- Use predictable endpoint names: `/notifications`, `/notifications/:id`, `/devices`.
- Keep payloads small in list endpoints; include full `data` only in detail endpoint.
- Use consistent timestamps in UTC (ISO 8601).

---

If you want, I can now scaffold the Express routes and middleware for these endpoints and a simple WebSocket server (or SSE) in this repo.
