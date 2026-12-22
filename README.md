# LibGuideScan

A searchable directory of the public research guide sites (LibGuides) of 1,083 US colleges and universities in all 50 states, DC and Puerto Rico, and a small descriptive study of how those sites are run and found.

Live app: https://guidescan-zamir.netlify.app

## The app

Search by name or web address, filter by state, control, level and hosting, see sites by state and by institution type, and export the rows shown to CSV or Excel. Links go to each site's home page only; no guide content is copied.

### App files
- `index.html`: page layout, styles and the About section
- `app.js`: loading, filters, sorting, charts, table and exports
- `data.json`: the directory (institution, state, control, level, guide site, hosting, shared site, source page)
- `netlify.toml`: tells Netlify to publish the folder as is

### Deploy (no build command, no functions)
Option A, GitHub + Netlify: put these files in a GitHub repo, then in Netlify choose Add new site > Import an existing project > pick the repo > Deploy.
Option B, drag and drop: in Netlify choose Add new site > Deploy manually, then drag this folder onto the page.

### Update the data
Edit the source CSV, rebuild `data.json` (one row per institution, same field order), and redeploy. Change the `updated` date at the top of `data.json`.

## Research use: a library discovery study

Research guides are one of the main ways academic libraries help students find sources, alongside FAQs and discovery search. Studies of AI in libraries increasingly look at these discovery layers: for example, a 2026 case study reports that Goldey-Beacom College Library used generative AI with staff review to restructure its LibAnswers FAQ taxonomy (Michalak & Ellixson, 2026). GuideScan provides the sampling frame for that kind of work at national scale: a list of where US college guide sites live, who runs them and how they are hosted.

### Questions this release answers

1. Where are the sites in the dataset, by state?
2. What kinds of institutions run them?
3. How are they hosted: custom domain or a `libguides.com` subdomain?
4. What kinds of pages surface in search for these sites, and do any point to AI guides?

### Findings (data as of December 20, 2026)

| Measure | Value |
|---|---:|
| Institutions | 1,083 |
| States and territories | 52 (50 states, DC, PR) |
| Public / private nonprofit / private for-profit | 707 / 371 / 3 (2 unknown) |
| 4-year / 2-year | 817 / 264 (2 unknown) |
| Custom-domain sites | 727 (67%) |
| `libguides.com` subdomains | 356 (33%) |
| Rows sharing one site with another institution | 10 |

- **By state:** California (92), New York (63), Massachusetts (55), Pennsylvania (52), Illinois (48) and Texas (48) lead. These counts reflect how the list was collected, not true prevalence.
- **Hosting:** public 4-year institutions use a custom domain most often (74%), then private nonprofit 4-year (67%) and public 2-year (57%).
- **Evidence pages:** for each site the directory keeps one page found by search. 465 were friendly guide URLs (such as `/nursing`), 424 were the site's home page, 108 were numeric guide pages (`c.php`) and 56 were browse or search pages. Among the friendly URLs, the largest recognizable groups were guide indexes (73), research skills and how-to guides (45) and faculty and course support (34).
- **AI guides:** none of the 1,083 evidence URLs mention AI, generative AI or ChatGPT. Because only one page per site is stored, this does not show that these libraries lack AI guides; it shows that the question needs guide-level data.

![LibGuides sites by state](results/figures/sites_by_state.png)

![Hosting by institution type](results/figures/hosting_by_type.png)

### Reproduce

```bash
pip install pandas matplotlib
python analysis/guidescan_analysis.py
```

The script reads `data/us-college-libguides.csv` and writes tables to `results/tables/` and charts to `results/figures/`. The notebook `analysis/guidescan_study.ipynb` walks through the same steps with outputs.

| File | Contents |
|---|---|
| `data/us-college-libguides.csv` | The directory as CSV (same rows as `data.json`) |
| `analysis/guidescan_analysis.py` | Analysis script |
| `analysis/guidescan_study.ipynb` | Notebook version with outputs |
| `results/tables/*.csv` | Overview, sites by state, control by level, hosting by type, evidence page types, keyword groups, AI mentions |
| `results/figures/*.png` | Charts |

### Next phase

Guide-level questions need guide titles for each site, collected within each site's terms of use:

- What share of college guide sites have a guide on AI or generative AI, and how does that differ by institution type?
- Which topics do AI guides cover (citation, academic integrity, tool lists, evaluation)?
- How findable are those guides from each site's home page and search?

### Method and limits

Built from web searches state by state (site:libguides.com plus institution and state names), keeping only URLs seen in search results, then merged and cleaned (trailing slashes removed, duplicate names labeled, shared sites marked). A spot check confirmed 8 of 11 sampled new sites as Springshare LibGuides; 3 blocked automated reading. Not a full census: some institutions are missing and some states are thin. Control and level were assigned from general knowledge and have not all been checked against IPEDS. Keyword groups use simple rules on URL slugs and are a rough reading only. LibGuides is a Springshare product; GuideScan is not affiliated with Springshare.

### How to cite

Zamir, H. (2026). *GuideScan: a directory of US college LibGuides sites* (Version 1.0) [Data set and software]. GitHub. https://github.com/mhzamir/guidescan

### Reference

Michalak, R., & Ellixson, D. (2026). Reimagining library FAQs with generative AI: A case study in metadata optimization and user-centered design. SAGE. https://journals.sagepub.com/doi/full/10.1177/18758789261435320
