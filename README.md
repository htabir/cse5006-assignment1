# HealthCoverSim

**Live demo:** <https://assignment1.cse5006.htabir.me>
**Repository:** <https://github.com/htabir/cse5006-assignment1>

Abir Hasan — student 22908622.

A private health insurance quote simulator, built for Assignment 1 of CSE3CWA / CSE5006.

You enter a few details about a customer — cover type, applicant ages, whether they've held hospital
cover before, the cover levels they want and how they'd like to pay — and the app works out the
monthly and yearly premium and explains, line by line, where every dollar came from.

It's a learning exercise. The prices are made up and it isn't financial advice.

## What's in it

- Create, view, edit and delete quotes, stored in SQLite
- A running estimate that updates while you fill in the form
- A detail page that breaks the premium down and explains it in plain English
- Validation on both the form and the API

## Running it

You'll need Node 20 or newer. The app is two projects, so it needs two terminals.

**Terminal 1 — the API:**

```bash
cd server
npm install
npm start
```

That starts on <http://localhost:3001>.

**Terminal 2 — the site:**

```bash
cd client
npm install
npm run dev
```

That starts on <http://localhost:5173>, which is the one you open in a browser. The dev server
forwards anything under `/api` to the backend, so you only ever need the one address.

Other commands, if you want them:

| Where | Command | What it does |
| --- | --- | --- |
| `server/` | `npm run dev` | same as `start`, but restarts when a file changes |
| `server/` | `npm run typecheck` | type-checks the backend |
| `client/` | `npm run build` | production build into `client/dist` |
| `client/` | `npm run lint` | lints the frontend |

## The database

SQLite, in a single file at `server/healthcover.db`.

You don't have to create it. `server/init.sql` holds the schema, and `server/src/db.ts` runs that
file every time the server starts. The statement is `CREATE TABLE IF NOT EXISTS`, so the first run
builds the table and later runs leave your data alone. If you want to start over, stop the server,
delete `server/healthcover.db`, and start it again.

The `quotes` table stores only what the user typed:

```
id, customer_name, cover_type,
applicant1_age, applicant1_cover_history,
applicant2_age, applicant2_cover_history,
hospital_cover, extras_cover, payment_frequency,
annual_discount, notes, created_at
```

`applicant2_age` and `applicant2_cover_history` are `NULL` for Single cover, and the schema has
`CHECK` constraints on every option column, the age range and the discount range — so even if
something bypassed the API, the database still won't store a nonsense quote.

Nothing about the premium is stored. It's calculated fresh every time a quote is read, which means
editing a quote automatically re-prices it and a stored total can never go stale.

## How the quote is calculated

All base prices are per adult, per month.

| Hospital | Price | | Extras | Price |
| --- | --- | --- | --- | --- |
| None | $0 | | None | $0 |
| Basic | $90 | | Basic | $25 |
| Bronze | $120 | | Standard | $45 |
| Silver | $160 | | Premium | $70 |
| Gold | $220 | | | |

Hospital and extras are worked out separately, because the Lifetime Health Cover loading applies to
hospital cover only. Keeping them apart is what stops a loading ever reaching extras.

**Lifetime Health Cover loading**, per applicant:

```
loading = (age − 30) × 2%
```

It only applies when the applicant answered **No** to having held hospital cover before, and only
when they're over 30. If they answered **Yes**, if they're 30 or under, or if there's no hospital
cover to load, the loading is 0%. If they answered **Not sure**, no loading is applied and the quote
carries a warning saying so — an unknown history is flagged, not guessed at.

**Putting it together:**

```
hospital (per adult)   = tier price × (1 + that adult's loading)
hospital total         = sum over adults
extras total           = extras tier price × number of adults
family fee             = $30 if Family, otherwise $0

monthly premium        = hospital total + extras total + family fee
yearly before discount = monthly premium × 12
yearly after discount  = yearly before × (1 − discount)     ← yearly payers only
```

The annual discount is the only discount, and monthly payers don't get it. A monthly quote can still
have a discount saved against it; it just isn't applied.

Money is rounded to cents once, at the very end. Rounding at each step would push the totals off by
a cent or two.

**Worked example** — the one from Section 7 of the brief, which is what I used to check the maths:

Family cover, Applicant 1 is 40 with no prior cover, Applicant 2 is 35 who has held cover before,
Silver hospital, Standard extras, paying yearly with a 5% discount.

| Step | Result |
| --- | --- |
| Applicant 1 loading | (40 − 30) × 2% = 20%, so $160 × 1.20 = **$192** |
| Applicant 2 loading | held cover before → 0%, so **$160** |
| Hospital total | $192 + $160 = **$352** |
| Extras total | $45 × 2 adults = **$90** |
| Family upgrade fee | **$30** |
| Monthly premium | $352 + $90 + $30 = **$472** |
| Yearly before discount | $472 × 12 = **$5,664** |
| Yearly after 5% | $5,664 × 0.95 = **$5,380.80** |

You can check this yourself: create that quote in the app and the detail page shows the same
figures.

## How Family cover is calculated

Family cover prices **two adults**, exactly like Couple, and then adds a flat **$30 per month**.

That $30 is the whole of what children cost. Children aren't entered anywhere — there's no field for
how many there are or how old they are — and the fee is the same whether the family has one child or
five. It's added automatically; the user never types it.

## Where the code lives

```
server/
  init.sql              the schema
  src/server.ts         express app and error handling
  src/db.ts             opens SQLite and runs init.sql
  src/types.ts          the domain types
  src/lib/pricing.ts    the calculation
  src/lib/validate.ts   the validation rules
  src/routes/quotes.ts  the endpoints
client/
  src/pages/            list, form and detail pages
  src/components/       the form and the explanation sheet
  src/lib/              api calls, validation, formatting
```

`pricing.ts` is the file to read first. It doesn't import Express or SQLite or React — it takes a
plain object and returns a plain object, so the calculation can be read on its own.

## The API

| Method | Path | Does |
| --- | --- | --- |
| GET | `/api/quotes` | list all quotes with their monthly premium |
| GET | `/api/quotes/:id` | one quote, with its full breakdown |
| POST | `/api/quotes` | create |
| PUT | `/api/quotes/:id` | update |
| DELETE | `/api/quotes/:id` | delete |
| POST | `/api/quotes/preview` | price a quote without saving it |
| GET | `/api/quotes/pricing` | the price tables the form displays |

Invalid input comes back as `400` with a message for each bad field, never a crash. The preview
endpoint is what powers the live estimate on the form — it exists so the estimate and the saved
quote are produced by the same code and can't disagree.

## Deploying it

There's a Dockerfile that builds the React app and then serves it from the same Express process as
the API — one container, one port, and no CORS to configure because everything is on one origin.

On a server with Docker installed:

```bash
git clone https://github.com/htabir/cse5006-assignment1.git
cd cse5006-assignment1
docker compose up -d --build
```

It listens on `127.0.0.1:3001`, so it isn't reachable from outside until you put a proxy in front of
it. The database lives on a Docker volume rather than inside the image, so rebuilding doesn't wipe
the saved quotes.

An nginx server block for it:

```nginx
server {
    server_name your-domain.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then `sudo certbot --nginx -d your-domain.com` to add the certificate.

Useful afterwards:

```bash
docker compose logs -f          # follow the logs
docker compose up -d --build    # redeploy after a git pull
docker compose down             # stop it (the volume, and your data, stays)
```

## AI use

I used Claude Code (Anthropic) while building this. It helped with scaffolding the two projects,
writing the React components and Tailwind classes, wiring up the Express routes, and talking through
edge cases in the validation.

What I did myself: I read the brief and decided how the app should be structured — pricing on the
server only, storing inputs rather than totals so editing re-prices a quote, and the split between
the form's rules and the server's so both report a problem the same way. I checked the calculation by
hand against the Section 7 worked example and confirmed the app produces $472 / $5,664 / $5,380.80,
and I went through the edge cases the brief lists one at a time in the running app — hospital set to
None with an older applicant, extras-only cover, the age 30 boundary, "Not sure" history, and posting
invalid data straight to the API.

One decision I made myself: the brief says to validate "missing cover selections" but doesn't say
what that means. I decided that a quote with hospital **and** extras both set to None should be
rejected, since a policy with no cover at all isn't a quote. Either one alone is fine — you can buy
hospital-only or extras-only cover.

## A limitation

The Lifetime Health Cover loading here has no cap and never goes away. In the real scheme the loading
stops at 70% and is removed after ten years of continuous cover, but the brief says to simplify, so
a 100-year-old who never held cover gets a 140% loading in this app. That's the biggest gap between
this simulator and how the real thing works.
