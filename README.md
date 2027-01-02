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

## Market Atlas
- Public map: /atlas. Studio: /admin/atlas (same password as /admin).
- A sample map is included. Check every description, then edit or delete as you like.
- **Save draft** keeps changes private. **Preview** shows drafts to you only. **Publish** makes that topic public.
- A topic appears only when its parents are published. Archive hides a topic and everything inside it.
- Reordering with the arrows applies immediately.
- Uploads: PNG, JPG, WEBP or PDF up to 3 MB, kept in the same storage as the rest of the site. Link larger files.
  Upstash free plans have a storage limit, so keep uploads small.
- Back up `data/` (or your Upstash database) now and then.

## Market Journal
- Calendar: homepage, Research section. Studio: /admin/journal (same password).
- Select a date, write, **Preview**, then **Publish**. One entry per date.
- **Save draft** on a published entry keeps the old public version until you publish again.
- Images: PNG, JPG or WEBP. Large screenshots are resized before upload.
- Entries are stored with the rest of the site (`data/` locally, Upstash online).
