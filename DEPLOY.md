# Deploying ZIDIOTASK (Neon + Render + Vercel)

You need Node 20.6 or newer, Git, and accounts on GitHub, Neon, Render and Vercel.

## 1. Unzip
Windows PowerShell: `Expand-Archive zidiotask-fullstack.zip -DestinationPath .`
Mac/Linux: `unzip zidiotask-fullstack.zip`

Then: `cd saas-dashboard`

## 2. Neon (database)
Create a project and copy the **direct** connection string (connection pooling off).

## 3. Run locally
Terminal 1:

    cd server
    npm install
    cp .env.example .env

Edit `.env`: paste the Neon string into DATABASE_URL and set JWT_SECRET. Generate one with:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Then:

    npm run db:push
    npm run dev

Terminal 2, from `saas-dashboard`:

    cd client
    npm install
    cp .env.example .env
    npm run dev

Open http://localhost:5173 and create an account.

## 4. Push to GitHub
Create an empty repository on GitHub, then from `saas-dashboard`:

    git init
    git add .
    git commit -m "ZIDIOTASK"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/zidiotask.git
    git push -u origin main

`.env` files are ignored by Git. Never commit them.

## 5. Render (backend)
New > Web Service > choose the repository.

- Root Directory: `server`
- Build Command: `npm install && npx prisma db push`
- Start Command: `npm start`
- Health Check Path: `/health`
- Environment: `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL` (use `http://localhost:5173` until step 7)

Deploy and copy the service URL.

## 6. Vercel (frontend)
Add New > Project > same repository.

- Root Directory: `client`
- Framework Preset: Vite
- Environment Variable: `VITE_API_URL` = your Render URL

Deploy and copy the site URL.

## 7. Connect them
In Render, set `CLIENT_URL` to the Vercel URL (no path) and redeploy.

## Problems
- "Failed to fetch": check `CLIENT_URL` and `VITE_API_URL`. After changing `VITE_API_URL`, redeploy on Vercel.
- Login shows only a name field: `VITE_API_URL` was missing at build time.
- First request is slow: a free Render service sleeps when idle.
