# AI Career Coach API - Endpoints Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication Endpoints

### POST `/auth/login`
- **Description**: User login
- **Body**: `{ email, password }`
- **Response**: `{ token, user }`

### POST `/auth/register`
- **Description**: User registration
- **Body**: `{ email, password, firstName, lastName }`
- **Response**: `{ token, user }`

### POST `/auth/logout`
- **Description**: User logout
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Logged out successfully" }`

### POST `/auth/refresh`
- **Description**: Refresh JWT token
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ token }`

### POST `/auth/forgot-password`
- **Description**: Send password reset email
- **Body**: `{ email }`
- **Response**: `{ message: "Reset email sent" }`

### POST `/auth/reset-password`
- **Description**: Reset password with token
- **Body**: `{ token, password }`
- **Response**: `{ message: "Password reset successfully" }`

### POST `/auth/verify-email`
- **Description**: Verify email address
- **Body**: `{ token }`
- **Response**: `{ message: "Email verified" }`

### POST `/auth/resend-verification`
- **Description**: Resend verification email
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Verification email sent" }`

### POST `/auth/google`
- **Description**: Google OAuth authentication
- **Body**: `{ token }`
- **Response**: `{ token, user }`

### POST `/auth/linkedin`
- **Description**: LinkedIn OAuth authentication
- **Body**: `{ code }`
- **Response**: `{ token, user }`

## User Endpoints

### GET `/users/profile`
- **Description**: Get user profile
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ user }`

### PUT `/users/profile`
- **Description**: Update user profile
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ firstName, lastName, phone, location, summary }`
- **Response**: `{ user }`

### PUT `/users/avatar`
- **Description**: Update user avatar
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `FormData with avatar file`
- **Response**: `{ user }`

### PUT `/users/password`
- **Description**: Update password
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ currentPassword, newPassword }`
- **Response**: `{ message: "Password updated" }`

### DELETE `/users/account`
- **Description**: Delete user account
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Account deleted" }`

### GET `/users/dashboard`
- **Description**: Get user dashboard data
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats, recentActivity, achievements }`

### GET `/users/stats`
- **Description**: Get user statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats }`

### PUT `/users/preferences`
- **Description**: Update user preferences
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ preferences }`
- **Response**: `{ user }`

### POST `/users/2fa/enable`
- **Description**: Enable 2FA
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ qrCode, secret }`

### POST `/users/2fa/disable`
- **Description**: Disable 2FA
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ code }`
- **Response**: `{ message: "2FA disabled" }`

### POST `/users/2fa/verify`
- **Description**: Verify 2FA code
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ code }`
- **Response**: `{ message: "2FA verified" }`

## Resume Endpoints

### GET `/resumes`
- **Description**: Get user resumes
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit, status, primary }`
- **Response**: `{ resumes, pagination }`

### GET `/resumes/:id`
- **Description**: Get specific resume
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ resume }`

### POST `/resumes/upload`
- **Description**: Upload new resume
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `FormData with resume file`
- **Response**: `{ resume }`

### PUT `/resumes/:id`
- **Description**: Update resume
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ fileName, isPrimary, notes }`
- **Response**: `{ resume }`

### DELETE `/resumes/:id`
- **Description**: Delete resume
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Resume deleted" }`

### POST `/resumes/:id/analyze`
- **Description**: Analyze resume with AI
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ analysis }`

### POST `/resumes/:id/optimize`
- **Description**: Optimize resume for job
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ jobDescription, focus }`
- **Response**: `{ optimizedResume }`

### PUT `/resumes/:id/primary`
- **Description**: Set resume as primary
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ resume }`

### GET `/resumes/:id/download`
- **Description**: Download resume
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ format }`
- **Response**: `File download`

### GET `/resumes/stats`
- **Description**: Get resume statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats }`

### GET `/resumes/templates`
- **Description**: Get resume templates
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ templates }`

### POST `/resumes/:id/template`
- **Description**: Apply template to resume
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ templateId }`
- **Response**: `{ resume }`

## Job Endpoints

### GET `/jobs/search`
- **Description**: Search jobs
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ q, location, industry, experience, salary, page, limit }`
- **Response**: `{ jobs, pagination }`

### GET `/jobs/:id`
- **Description**: Get specific job
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ job }`

### GET `/jobs/recommended`
- **Description**: Get recommended jobs
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ limit }`
- **Response**: `{ jobs }`

### POST `/jobs/:id/save`
- **Description**: Save job
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Job saved" }`

### DELETE `/jobs/:id/save`
- **Description**: Unsave job
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Job unsaved" }`

### POST `/jobs/:id/apply`
- **Description**: Apply to job
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ resumeId, coverLetterId }`
- **Response**: `{ application }`

### GET `/jobs/saved`
- **Description**: Get saved jobs
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit }`
- **Response**: `{ jobs, pagination }`

### GET `/jobs/applied`
- **Description**: Get applied jobs
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit }`
- **Response**: `{ applications, pagination }`

### GET `/jobs/stats`
- **Description**: Get job statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats }`

### GET `/jobs/filters`
- **Description**: Get job filters
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ filters }`

### GET `/jobs/trends`
- **Description**: Get job market trends
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ trends }`

## Match Endpoints

### GET `/matches`
- **Description**: Get job matches
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit, score, status }`
- **Response**: `{ matches, pagination }`

### GET `/matches/:id`
- **Description**: Get specific match
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ match }`

### GET `/matches/job/:jobId`
- **Description**: Get matches for specific job
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ matches }`

### GET `/matches/resume/:resumeId`
- **Description**: Get matches for specific resume
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ matches }`

### PUT `/matches/:id/status`
- **Description**: Update match status
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ status }`
- **Response**: `{ match }`

### POST `/matches/:id/apply`
- **Description**: Apply to matched job
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ application }`

### POST `/matches/:id/save`
- **Description**: Save match
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Match saved" }`

### DELETE `/matches/:id/save`
- **Description**: Unsave match
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Match unsaved" }`

### GET `/matches/stats`
- **Description**: Get match statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats }`

### GET `/matches/insights`
- **Description**: Get match insights
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ insights }`

## Interview Endpoints

### GET `/interviews`
- **Description**: Get user interviews
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit, status }`
- **Response**: `{ interviews, pagination }`

### GET `/interviews/:id`
- **Description**: Get specific interview
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ interview }`

### POST `/interviews`
- **Description**: Create new interview
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ jobId, resumeId, mode, style, duration, difficulty }`
- **Response**: `{ interview }`

### POST `/interviews/:id/start`
- **Description**: Start interview
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ interview }`

### POST `/interviews/:id/answer`
- **Description**: Submit answer
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ questionIndex, answer }`
- **Response**: `{ feedback }`

### POST `/interviews/:id/complete`
- **Description**: Complete interview
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ assessment }`

### POST `/interviews/:id/pause`
- **Description**: Pause interview
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ interview }`

### POST `/interviews/:id/resume`
- **Description**: Resume interview
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ interview }`

### GET `/interviews/:id/feedback`
- **Description**: Get interview feedback
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ feedback }`

### GET `/interviews/stats`
- **Description**: Get interview statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats }`

### GET `/interviews/templates`
- **Description**: Get interview templates
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ templates }`

### GET `/interviews/history`
- **Description**: Get interview history
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit }`
- **Response**: `{ interviews, pagination }`

## Roadmap Endpoints

### GET `/roadmaps`
- **Description**: Get user roadmaps
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit, status }`
- **Response**: `{ roadmaps, pagination }`

### GET `/roadmaps/:id`
- **Description**: Get specific roadmap
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ roadmap }`

### POST `/roadmaps`
- **Description**: Create new roadmap
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ targetRole, targetCompany, timeline, goals }`
- **Response**: `{ roadmap }`

### PUT `/roadmaps/:id`
- **Description**: Update roadmap
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ goals, milestones, timeline }`
- **Response**: `{ roadmap }`

### DELETE `/roadmaps/:id`
- **Description**: Delete roadmap
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Roadmap deleted" }`

### POST `/roadmaps/generate`
- **Description**: Generate AI roadmap
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ targetRole, currentSkills, timeline }`
- **Response**: `{ roadmap }`

### PUT `/roadmaps/:id/progress`
- **Description**: Update milestone progress
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ milestoneId, progress }`
- **Response**: `{ milestone }`

### POST `/roadmaps/:id/milestones/:milestoneId/complete`
- **Description**: Complete milestone
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ milestone }`

### GET `/roadmaps/recommended-courses`
- **Description**: Get recommended courses
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ skills, industry }`
- **Response**: `{ courses }`

### GET `/roadmaps/stats`
- **Description**: Get roadmap statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats }`

### GET `/roadmaps/insights`
- **Description**: Get roadmap insights
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ insights }`

## Cover Letter Endpoints

### GET `/cover-letters`
- **Description**: Get user cover letters
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit, status, used, minScore, sortBy }`
- **Response**: `{ coverLetters, pagination }`

### GET `/cover-letters/:id`
- **Description**: Get specific cover letter
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ coverLetter }`

### POST `/cover-letters`
- **Description**: Generate new cover letter
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ jobId, resumeId, style, personalization, generationSettings }`
- **Response**: `{ coverLetter }`

### PUT `/cover-letters/:id`
- **Description**: Update cover letter
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ content, style, status, notes, tags }`
- **Response**: `{ coverLetter }`

### DELETE `/cover-letters/:id`
- **Description**: Delete cover letter
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Cover letter deleted" }`

### POST `/cover-letters/:id/improve`
- **Description**: Improve cover letter with AI
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ improvements }`
- **Response**: `{ coverLetter }`

### POST `/cover-letters/:id/analyze`
- **Description**: Analyze cover letter
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ analysis }`

### POST `/cover-letters/:id/feedback`
- **Description**: Add user feedback
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ rating, helpfulness, accuracy, comments, used, appliedWith, applicationResult }`
- **Response**: `{ feedback }`

### PUT `/cover-letters/:id/used`
- **Description**: Mark as used
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ coverLetter }`

### PUT `/cover-letters/:id/application-result`
- **Description**: Update application result
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ result }`
- **Response**: `{ coverLetter }`

### GET `/cover-letters/stats/overview`
- **Description**: Get cover letter statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ stats, topPerformances, improvementSuggestions }`

### GET `/cover-letters/templates`
- **Description**: Get cover letter templates
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ templates }`

### GET `/cover-letters/top-performances`
- **Description**: Get top performing cover letters
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ coverLetters }`

### GET `/cover-letters/improvement-suggestions`
- **Description**: Get improvement suggestions
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ suggestions }`

## Billing Endpoints

### GET `/billing/subscription`
- **Description**: Get user subscription
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ subscription }`

### POST `/billing/subscription`
- **Description**: Create subscription
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ planId, paymentMethod }`
- **Response**: `{ subscription }`

### PUT `/billing/subscription`
- **Description**: Update subscription
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ planId }`
- **Response**: `{ subscription }`

### DELETE `/billing/subscription`
- **Description**: Cancel subscription
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ reason }`
- **Response**: `{ message: "Subscription cancelled" }`

### POST `/billing/subscription/reactivate`
- **Description**: Reactivate subscription
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ subscription }`

### GET `/billing/invoices`
- **Description**: Get invoices
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit }`
- **Response**: `{ invoices, pagination }`

### GET `/billing/invoices/:id`
- **Description**: Get specific invoice
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ invoice }`

### GET `/billing/invoices/:id/download`
- **Description**: Download invoice
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `File download`

### PUT `/billing/payment-method`
- **Description**: Update payment method
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ paymentMethod }`
- **Response**: `{ paymentMethod }`

### GET `/billing/payment-methods`
- **Description**: Get payment methods
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ paymentMethods }`

### DELETE `/billing/payment-methods/:id`
- **Description**: Delete payment method
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ message: "Payment method deleted" }`

### GET `/billing/usage`
- **Description**: Get usage statistics
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ usage }`

### GET `/billing/plans`
- **Description**: Get available plans
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ plans }`

### GET `/billing/current-plan`
- **Description**: Get current plan
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `{ plan }`

### POST `/billing/upgrade`
- **Description**: Upgrade plan
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ planId }`
- **Response**: `{ subscription }`

### POST `/billing/downgrade`
- **Description**: Downgrade plan
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ planId }`
- **Response**: `{ subscription }`

### POST `/billing/promo-code`
- **Description**: Apply promo code
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ code }`
- **Response**: `{ discount }`

### GET `/billing/history`
- **Description**: Get billing history
- **Headers**: `Authorization: Bearer <token>`
- **Query**: `{ page, limit }`
- **Response**: `{ history, pagination }`

## Health Check

### GET `/health`
- **Description**: API health check
- **Response**: `{ status, timestamp, uptime, environment, database, version }`

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "message": "Validation error",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "message": "Access denied. Please log in."
}
```

### 403 Forbidden
```json
{
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "message": "Resource not found"
}
```

### 429 Too Many Requests
```json
{
  "message": "Too many requests from this IP, please try again later."
}
```

### 500 Internal Server Error
```json
{
  "message": "Internal server error"
}
```

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Rate Limiting

The API implements rate limiting:
- 100 requests per 15 minutes per IP
- After 50 requests, additional requests are slowed down by 500ms each

## File Uploads

For file uploads (resumes, avatars), use `multipart/form-data` with the appropriate field name.

## Pagination

List endpoints support pagination with the following query parameters:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)

Response includes pagination metadata:
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```
