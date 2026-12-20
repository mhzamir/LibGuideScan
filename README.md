# GuideScan

A searchable directory of the public research guide sites (LibGuides) of 1,083 US colleges and universities in all 50 states, DC and Puerto Rico. Search by name or web address, filter by state, control, level and hosting, see sites by state and by institution type, and export the rows shown to CSV or Excel. Links go to each site's home page only; no guide content is copied.

## Files
- `index.html`: page layout, styles and the About section
- `app.js`: loading, filters, sorting, charts, table and exports
- `data.json`: the directory (institution, state, control, level, guide site, hosting, shared site, source page)
- `netlify.toml`: tells Netlify to publish the folder as is

## Deploy (no build command, no functions)
Option A, GitHub + Netlify: put these files in a GitHub repo, then in Netlify choose Add new site > Import an existing project > pick the repo > Deploy.
Option B, drag and drop: in Netlify choose Add new site > Deploy manually, then drag this folder onto the page.
Then rename the site under Site configuration > Change site name (for example `guidescan-zamir.netlify.app`).

## Update the data
Edit the source CSV, rebuild `data.json` (one row per institution, same field order), and redeploy. Change the `updated` date at the top of `data.json`.

## Limits
Not a full census: some institutions with LibGuides sites are missing and some states are thin. Control and level were assigned from general knowledge and have not all been checked against IPEDS. LibGuides is a Springshare product; GuideScan is not affiliated with Springshare.
