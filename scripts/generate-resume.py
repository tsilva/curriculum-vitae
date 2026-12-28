"""Generate the public, two-page US Letter résumé after assembling the CV."""
import json
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
cv = json.loads((ROOT / "web/src/data/cv-data.json").read_text())
profile = json.loads((ROOT / "data/resume.json").read_text())
oss = json.loads((ROOT / "data/oss-showcase.json").read_text())
work = json.loads((ROOT / "data/project-showcase.json").read_text())
roles = {item["id"]: item for item in cv["employers"]}
projects = {item["id"]: item for item in cv["projects_db"]}
features = {item["repo"]: item for item in oss["featured"]}
sheet = Canvas(str(ROOT / "web/public/Tiago-Silva-Resume.pdf"), pagesize=letter, invariant=True)
sheet.setTitle(profile["name"] + " | " + profile["headline"])
sheet.setAuthor(profile["name"])
left, right = 46, 566
ink, slate, teal, rule = "#10283F", "#3A5267", "#006B72", "#B6CCD4"
regular, bold = "Helvetica", "Helvetica-Bold"


def line(x, y, value, size=10.5, font=regular, color=ink, url=None):
    width = sheet.stringWidth(value, font, size)
    if x + width > right + 1 or y < 28:
        raise ValueError(f"Outside printable area at {x}, {y}: {value}")
    sheet.setFont(font, size)
    sheet.setFillColor(colors.HexColor(color))
    sheet.drawString(x, y, value)
    if url:
        sheet.linkURL(url, (x, y - 3, x + width, y + size), relative=0)
        sheet.setStrokeColor(colors.HexColor(color))
        sheet.setLineWidth(0.35)
        sheet.line(x, y - 2, x + width, y - 2)
    return x + width


def paragraph(y, text, indent=0):
    for row in simpleSplit(text, regular, 10.8, right - left - indent):
        line(left + indent, y, row, 10.8)
        y -= 14.5
    return y


def section(y, text):
    end = line(left, y, text.upper(), 10, bold, teal)
    sheet.setStrokeColor(colors.HexColor(rule))
    sheet.setLineWidth(0.65)
    sheet.line(end + 10, y + 3, right, y + 3)
    return y - 22


def job(y, key, show_links=False):
    role = roles[key]
    position = role["role"].replace(" (Full-time)", "")
    end = line(left, y, role["name"], 13, bold)
    end = line(end + 9, y, position, 10.7, bold, slate)
    dates = role["duration"].split(" · ")[0]
    start = right - sheet.stringWidth(dates, regular, 10)
    if start <= end + 5:
        raise ValueError("Job title overlaps dates")
    line(start, y, dates, 10, regular, slate)
    line(left, y - 15, role["location"].replace(" 🌍", "").replace(" 🏢", ""), 9.8, regular, teal)
    y -= 35
    for i, point in enumerate(role["highlights"]):
        if i:
            line(left, y, "-", 11, bold, teal)
        y = paragraph(y, point, 11 if i else 0) - 3
    if show_links:
        x = left
        for slug in role["featuredProjects"]:
            name = work["overrides"].get(slug, {}).get("name", projects[slug]["title"])
            x = line(x, y - 1, name, 10, bold, teal, f"https://www.tsilva.eu/projects/{slug}/") + 18
        y -= 17
    return y - 17


def finish(y, page):
    if y < 36:
        raise ValueError(f"Shorten page {page}, cursor at {y}")
    sheet.setStrokeColor(colors.HexColor(rule))
    sheet.line(left, 45, right, 45)
    line(left, 29, profile["name"] + "   /   www.tsilva.eu", 9, regular, slate)
    line(right - 20, 29, f"{page} / 2", 9, bold, teal)
    sheet.showPage()


line(left, 728, profile["name"], 30, bold)
line(left, 703, profile["headline"], 15, bold, teal)
x = line(left, 681, profile["location"], 10, regular, slate) + 17
for label, url in profile["links"].items():
    x = line(x, 681, label, 10, regular, teal, url) + 17
y = paragraph(651, profile["summary"])
y = section(y - 12, "Technical skills")
for row in profile["skills"]:
    y = paragraph(y, row)
y = section(y - 15, "Professional experience")
y = job(y, "vaulthaus")
y = job(y, "tynker", True)
y = job(y, "ripe-productions", True)
finish(y, 1)

line(left, 738, profile["name"], 19, bold)
line(left + 125, 738, profile["headline"], 11, bold, teal)
y = section(705, "Earlier experience")
for key in ("rocksauce-studios", "toptal", "hive-solutions", "microsoft"):
    y = job(y, key)
y = section(y - 1, "Selected open source")
for slug in profile["featured"]:
    item = features[slug]
    line(left, y, item["name"], 11, bold, teal, "https://www.tsilva.eu/oss/" + slug + "/")
    y = paragraph(y - 16, item["summary"]) - 10
y = section(y - 5, "Education")
degree = next(entry for entry in cv["education"] if entry["institution"].endswith("do Porto"))
line(left, y, degree["degree"], 11, bold)
y = paragraph(y - 16, "University of Porto, Portugal  |  2002-2007  |  Grade " + degree["grade"])
y = paragraph(y - 1, "Coordinated the onboard data handling software team for the European Student Moon Orbiter project.")
finish(y, 2)
sheet.save()
