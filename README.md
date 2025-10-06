
# Family Appointment Manager (Ready for Netlify/Vercel)

## Deploy on Netlify
1) Create a new site → *Import from Git* → choose this repo.
2) Build command: `npm install && npm run build`
3) Publish directory: `dist`
4) Set env var: `NODE_VERSION = 20` (optional but recommended)
5) Deploy.

## Deploy on Vercel
1) New Project → Import from Git.
2) Framework preset: **Vite**.
3) Build command: `vite build` (Vercel reads from package.json).
4) Output/public: `dist`.
5) Deploy.

Once live, open on Android Chrome → **Add to Home screen** to install as a PWA.
