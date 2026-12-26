# T

## Run on your computer
Needs Node.js 20.9 or newer.

    npm install
    cp .env.example .env.local     # then fill in ADMIN_PASSWORD and ADMIN_SECRET
    npm run dev

Site: http://localhost:3000. Admin: http://localhost:3000/admin

## Add content (in /admin)
- **Video:** paste the YouTube link, add title, description, date and category. Tick "Feature this video" for the large player.
- **Note:** market observations and insights.
- **Contact:** email and profile links. Empty ones stay hidden.
- **Enquiries:** form messages arrive here. No email notification is sent, so check this page. The newest 200 are kept.

## Put it online (Vercel)
1. Push this folder to a GitHub repository and import it in Vercel.
2. Create a free Upstash Redis database and copy its REST URL and token.
3. Add all variables from `.env.example` in Vercel. Set SITE_URL to your live address.
4. Deploy, then add one test video and one test enquiry to confirm storage works.

Without Upstash, content cannot be saved on Vercel.

## Where to edit
- Page text: `src/components/sections.tsx` and `Contact.tsx`
- Colours of the red to green journey: `src/lib/spectrum.ts`
- Logo: `src/components/Mark.tsx` (and `src/app/icon.svg`)

## Security notes
Use a long, unique admin password. Login and enquiry limits are per server instance; add your host's
firewall rate limiting if the site gets attention.
