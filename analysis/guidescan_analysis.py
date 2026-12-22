"""GuideScan discovery study: descriptive analysis of US college LibGuides sites.

Reads data/us-college-libguides.csv (one row per institution) and writes tables
to results/tables/ and charts to results/figures/.

Usage (from the repository root):
    pip install pandas matplotlib
    python analysis/guidescan_analysis.py
"""
from pathlib import Path
import re
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "us-college-libguides.csv"
TABLES = ROOT / "results" / "tables"
FIGS = ROOT / "results" / "figures"
BLUE = "#2a6f97"

# Springshare page types that appear in LibGuides URLs
SYSTEM_PAGES = {
    "c.php": "Guide page (numeric ID)",
    "sb.php": "Browse or search page",
    "az.php": "A-Z database list",
    "az": "A-Z database list",
    "prf.php": "Librarian profile",
    "ld.php": "Linked file or document",
    "index.php": "Site home",
}

# Keyword groups applied to friendly guide URLs (the slug after the domain)
TOPIC_GROUPS = {
    "AI and generative AI": r"(?:^|[^a-z])(?:ai|genai|chatgpt)(?:[^a-z]|$)|artificial",
    "Guide index or directory": r"^(?:research[-_]?guides|guides|guideshome|guidehome|allguides|general-guides|subjectguides|subjects?|libraryguides|courseguides|subject-course-guides|classguides|guidesbylibrarian|research-skills-guides|home|welcome|main|index)$",
    "Faculty and course support": r"faculty|facutly|course|instruct|teach|adjunct",
    "Research skills and how-to": r"research|howto|howdoi|library101|orientation|citation|^find$|toolbox|get-?started|gettingstarted",
    "Open educational resources": r"^oer|^open",
    "Health and nursing": r"nurs|health|medic|^ebp$",
    "Social sciences, business and education": r"socialscience|politicalscience|anthropolog|sociol|psych|educat|business|accounting|^mpa$|communication|geograph|finance",
    "Sciences and computing": r"biolog|^bio|chem|math|engineer|datascience|science_and_tech|^cs$|^gis$",
    "Humanities": r"history|^engl|humanit|^art|music|composition|creative_writing",
    "Archives and special collections": r"archive|special|govdoc|governmentinfo",
}


def load(path=DATA):
    df = pd.read_csv(path, dtype=str).fillna("")
    df["shared_site"] = df["shared_site"].eq("yes")
    return df


def evidence_slug(url):
    path = re.sub(r"^https?://[^/]+", "", url).strip("/")
    return path.split("/")[0].split("?")[0].lower()


def page_type(slug):
    if slug == "":
        return "Site home"
    return SYSTEM_PAGES.get(slug, "Named guide (friendly URL)")


def topic_group(slug):
    for name, pattern in TOPIC_GROUPS.items():
        if re.search(pattern, slug):
            return name
    return "Other or unclear"


def analyse(df):
    out = {}
    df = df.copy()
    df["evidence_slug"] = df["evidence_url"].map(evidence_slug)
    df["evidence_page_type"] = df["evidence_slug"].map(page_type)

    out["overview"] = pd.DataFrame({
        "measure": ["Institutions", "States and territories", "Custom-domain sites",
                    "libguides.com subdomains", "Rows sharing a site with another institution"],
        "value": [len(df), df["state"].nunique(), (df["hosting"] == "custom domain").sum(),
                  (df["hosting"] == "libguides.com subdomain").sum(), df["shared_site"].sum()],
    })
    out["by_state"] = (df.groupby("state").size().rename("sites").sort_values(ascending=False)
                       .reset_index())
    out["control_by_level"] = pd.crosstab(df["control"], df["level"], margins=True, margins_name="Total")
    hosting = pd.crosstab([df["control"], df["level"]], df["hosting"])
    hosting["custom_domain_share"] = (hosting["custom domain"] / hosting.sum(axis=1)).round(3)
    out["hosting_by_type"] = hosting
    out["evidence_page_types"] = (df["evidence_page_type"].value_counts().rename("rows")
                                  .rename_axis("evidence_page_type").reset_index())
    named = df[df["evidence_page_type"] == "Named guide (friendly URL)"].copy()
    named["topic_group"] = named["evidence_slug"].map(topic_group)
    out["named_guide_topics"] = (named["topic_group"].value_counts().rename("rows")
                                 .rename_axis("topic_group").reset_index())
    ai_pattern = TOPIC_GROUPS["AI and generative AI"]
    ai_rows = df[df["evidence_url"].str.lower().str.replace(r"^https?://[^/]+", "", regex=True)
                 .str.contains(ai_pattern, regex=True)]
    out["ai_mentions"] = pd.DataFrame({
        "measure": ["Evidence URLs scanned", "Evidence URLs with an AI term"],
        "value": [len(df), len(ai_rows)],
    })
    return df, out


def save(out):
    TABLES.mkdir(parents=True, exist_ok=True)
    FIGS.mkdir(parents=True, exist_ok=True)
    for name, table in out.items():
        keep_index = name in {"control_by_level", "hosting_by_type"}
        table.to_csv(TABLES / f"{name}.csv", index=keep_index)

    s = out["by_state"]
    fig, ax = plt.subplots(figsize=(8, 11))
    ax.barh(s["state"], s["sites"], color=BLUE, height=0.7)
    ax.invert_yaxis()
    ax.set_xlabel("LibGuides sites in the dataset")
    ax.set_title("LibGuides sites by state (n = %d)" % s["sites"].sum(), loc="left", fontsize=12)
    ax.tick_params(axis="y", labelsize=8)
    ax.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(FIGS / "sites_by_state.png", dpi=150)
    plt.close(fig)

    h = out["hosting_by_type"].drop(columns="custom_domain_share")
    h = h[h.sum(axis=1) >= 10]
    labels = [f"{c}, {l}" for c, l in h.index]
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.barh(labels, h["custom domain"], color=BLUE, label="Custom domain", height=0.6)
    ax.barh(labels, h["libguides.com subdomain"], left=h["custom domain"], color="#a9c6dd",
            label="libguides.com subdomain", height=0.6)
    ax.invert_yaxis()
    ax.set_xlabel("Institutions")
    ax.set_title("Hosting by institution type (groups with 10 or more)", loc="left", fontsize=12)
    ax.spines[["top", "right"]].set_visible(False)
    ax.legend(frameon=False, loc="upper center", bbox_to_anchor=(0.5, -0.22), ncol=2)
    fig.tight_layout()
    fig.savefig(FIGS / "hosting_by_type.png", dpi=150)
    plt.close(fig)


if __name__ == "__main__":
    data, results = analyse(load())
    save(results)
    for name, table in results.items():
        print(f"\n== {name} ==")
        print(table.to_string())
