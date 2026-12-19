# SkillBridge – REST API Documentation (v1.0)

Base URL: `/api/v1` (alias `/api` also supported)  
Format: JSON (`Content-Type: application/json`)  
Auth: JWT Bearer token (`Authorization: Bearer <token>`) or HTTP-only cookie (`sb_token`).

## Standard Response Format

Success:
```json
{
  "success": true,
  "message": "Human readable message",
  "data": { ... },
  "meta": { "page": 1, "limit": 12, "total": 24, "totalPages": 2 }
}
```

Error:
```json
{
  "success": false,
  "message": "Safe error description (no stack trace or secrets)",
  "code": "ERROR_CODE",
  "details": [{ "field": "email", "message": "Please enter a valid email address" }]
}
```

---

## Endpoints

### Health
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | Public | Server liveness and version check |

### Authentication (`/auth`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | Public | Register a new member account (`name`, `email`, `password`) |
| POST | `/auth/verify-email` | Public | Verify email using issued token |
| POST | `/auth/login` | Public | Authenticate and issue JWT + HTTP-only cookie |
| POST | `/auth/logout` | Member | Revoke active server session (`tokenVersion` increment) and clear cookie |
| GET | `/auth/me` | Member | Fetch authenticated member record |
| POST | `/auth/forgot-password` | Public | Request time-limited password reset token |
| POST | `/auth/reset-password` | Public | Reset password and invalidate previous sessions |

### Users & Profiles (`/users`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/users` | Member | List active member directory (public fields only) |
| GET | `/users/:id` | Public | View member public profile (respects privacy settings), skills, and reviews |
| PATCH | `/users/me` | Member | Update own profile details and privacy settings |
| POST | `/users/me/avatar` | Member | Upload JPEG/PNG/WebP avatar image (max 2 MB, multipart field `avatar`) |
| POST | `/users/me/deactivate` | Member | Deactivate or permanently anonymize/delete own account |

### Categories (`/categories`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/categories` | Public | List active skill categories |

### Skills (`/skills`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/skills` | Public | Paginated marketplace search (`q`, `category`, `level`, `kind`, `country`, `timeZone`, `sort`, `page`, `limit`) |
| GET | `/skills/facets` | Public | Available public country and time zone filter values |
| GET | `/skills/mine` | Member | List all teach/learn skill records owned by the current member |
| GET | `/skills/:id` | Public | Retrieve single active skill listing |
| POST | `/skills` | Member | Create a teach offer or learning goal |
| PATCH | `/skills/:id` | Member | Update own skill record (ownership enforced) |
| DELETE | `/skills/:id` | Member | Remove own skill record |

### Matching (`/matches`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/matches` | Member | Deterministic reciprocal match suggestions with explanation reasons |

### Exchanges (`/exchanges`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/exchanges` | Member | List exchanges (`role=all|sent|received`, `status`) |
| POST | `/exchanges` | Member | Create exchange request (`skillId`, optional `offeredSkillId`, `message`) |
| GET | `/exchanges/:id` | Member | View exchange details including audit status history |
| PATCH | `/exchanges/:id/accept` | Recipient | Accept pending request (auto-creates private conversation) |
| PATCH | `/exchanges/:id/decline` | Recipient | Decline pending request |
| PATCH | `/exchanges/:id/cancel` | Requester | Cancel pending request |
| PATCH | `/exchanges/:id/complete` | Participant | Mark accepted exchange as completed |
| PATCH | `/exchanges/:id/dispute` | Participant | Flag active exchange for review |

### Messaging (`/conversations`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/conversations` | Member | List user conversations with unread counts |
| GET | `/conversations/:id/messages` | Participant | Read thread messages (marks incoming read; 403 for non-participants) |
| POST | `/conversations/:id/messages` | Participant | Send message (validates length, notifies without leaking body) |

### Projects (`/projects`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/projects` | Member | List projects (`scope=all|mine|invitations`, `status`) |
| POST | `/projects` | Member | Create collaborative project with milestones |
| GET | `/projects/:id` | Member | View project details, milestones, members, and activity log |
| PATCH | `/projects/:id` | Project Member | Update status, progress, or milestones |
| DELETE | `/projects/:id` | Owner/Admin | Delete project |
| POST | `/projects/:id/invite` | Owner | Invite another active member |
| PATCH | `/projects/:id/invitation` | Invitee | Accept or decline project invitation |

### Reviews (`/reviews`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/reviews/user/:userId` | Public | List public reviews and average rating summary for a member |
| POST | `/reviews` | Participant | Submit 1–5 star review for a completed exchange (duplicate prevented) |

### Notifications (`/notifications`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/notifications` | Member | List user notifications and unread count |
| PATCH | `/notifications/:id/read` | Member | Mark single notification as read |
| PATCH | `/notifications/read-all` | Member | Mark all notifications as read |

### Safety Reporting (`/reports`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/reports` | Member | Confidentially report a `user`, `skill`, `message`, `project`, or `review` |

### Administration (`/admin` — RBAC: `admin` only)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/admin/stats` | Admin | Aggregate counts, 6-month trends, and recent audit logs |
| GET | `/admin/users` | Admin | Search and paginate user accounts |
| PATCH | `/admin/users/:id/status` | Admin | Suspend or reactivate user with mandatory audited reason |
| GET | `/admin/categories` | Admin | List all categories (including inactive) |
| POST | `/admin/categories` | Admin | Create category |
| PATCH | `/admin/categories/:id` | Admin | Update or activate/deactivate category |
| GET | `/admin/reports` | Admin | Review moderation queue with target context summaries |
| PATCH | `/admin/reports/:id` | Admin | Update report status and optionally hide/restore content or suspend owner |
| GET | `/admin/audit-logs` | Admin | Retrieve chronological audit trail |
