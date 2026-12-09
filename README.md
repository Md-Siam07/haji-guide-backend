# Haji Guide API

NestJS 10 + Prisma 5 + PostgreSQL. Email OTP login, agencies, packages with filters, reviews with proof, complaints, admin tools.
Swagger docs: `/docs`. Health check: `/api/health`.

## Local development
```bash
cp .env.example .env            # for a local DB: DATABASE_URL = DIRECT_URL = postgresql://hajj:hajj@localhost:5432/hajj
docker compose up -d
npm install
npx prisma migrate dev --name init     # FIRST TIME ONLY, then commit prisma/migrations
npm run prisma:seed                    # demo data (admin = ADMIN_EMAIL)
npm run start:dev                      # http://localhost:3001
```
Uploads go to `./uploads` when `CLOUDINARY_URL` is empty.

## Email login codes
The default sender is Brevo. In Brevo: verify the sender address, create an API key, and put it in `BREVO_API_KEY` (your `.env` locally, Render's environment tab in production). Never commit the key.

Users sign in with a 6-digit code sent to their email. Choose the sender with `MAIL_DRIVER`:

| Driver | Use it for | Needs |
|---|---|---|
| `console` | quick local tests: the code is printed in the API log | nothing |
| `smtp` | local development, or a host that allows SMTP (nodemailer, Gmail by default) | `SMTP_USER`, `SMTP_PASS` |
| `brevo` | **default**: local and Render free plan (HTTPS API) | `BREVO_API_KEY`, `MAIL_FROM_EMAIL` |

**Gmail setup (for `smtp`):** turn on 2-Step Verification for the Gmail account, create an *App Password* (Google Account > Security > App passwords), and paste the 16 characters into `SMTP_PASS` in your `.env`. Gmail allows roughly 500 emails a day for a normal account.

**Why not Gmail SMTP on Render?** Render's free web services block outbound SMTP ports 25, 465 and 587 (since 26 Sep 2025), so the connection just times out. Options: use `brevo` (free, HTTPS), or move to a paid Render instance where 465/587 work.
Brevo needs the sender address verified in its dashboard. Sending from a Gmail address through a third-party service can land in spam; a domain you own works much better when you can.

## Production setup (free tiers)
**1. Neon (database).** Two connection strings from the Neon dashboard:
- *Pooled* (host has `-pooler`) is `DATABASE_URL` in Render. Add `&pgbouncer=true`, and remove `channel_binding=require` if it is there.
- *Direct* (no `-pooler`) is `DIRECT_URL`, used only for migrations (GitHub secret).

**2. Cloudinary (files).** Use the `CLOUDINARY_URL` from the dashboard. Files are uploaded as *authenticated* assets (not public). If PDFs do not open, enable PDF delivery in Cloudinary Settings > Security.

**3. Brevo (email).** Create a free account, verify your sender address, create an API key (SMTP & API > API Keys).

**4. Render (API).** New > Blueprint > select this repo (`render.yaml`). Fill `DATABASE_URL`, `CLOUDINARY_URL`, `BREVO_API_KEY`, `MAIL_FROM_EMAIL`. Copy the service's **Deploy Hook URL**.

**5. GitHub secrets** (Settings > Secrets and variables > Actions):
| Name | Type | Value |
|---|---|---|
| `DIRECT_URL` | secret | Neon direct string |
| `RENDER_DEPLOY_HOOK_URL` | secret | Render deploy hook |
| `API_URL` | variable (optional) | `https://<your-service>.onrender.com` |

Create an Environment named `production` (Settings > Environments). You can require a reviewer there for manual approval.

**6. First deploy.** Commit `prisma/migrations`, push to `main`. The pipeline runs tests, applies migrations to Neon, and triggers the Render deploy.

**7. First admin.** From your computer, with `DATABASE_URL` and `DIRECT_URL` in `.env` set to the Neon direct string:
```bash
npm run admin:create -- you@example.com
```
Then sign in on the website with that email.

## CI/CD flow
- Pull request: typecheck, unit tests, build, migration-drift check, and a smoke test against a real Postgres container.
- Push to `main`: the same checks, then `prisma migrate deploy` on Neon, then the Render deploy hook, then a health check.
- Protect `main` (Settings > Branches) and require the `CI/CD / Typecheck, test, build, smoke test` check.

## Notes
- Render free services sleep when idle; the first request can take about a minute.
- Never commit `.env`. If a secret was ever pasted in a chat or committed, rotate it.
- Phone verification (SMS) can be added later as a second login method: add a `phone` column to `User` and an `SmsProvider` next to `MailProvider`.
