"""Regenerate the static dashboard export with a fresh download of historical records.

The dashboard uses the committed JSON. This optional script needs network access,
and a later portal extract can differ from the saved notebook or committed export.
"""
from __future__ import annotations

from datetime import datetime, timezone
from io import StringIO
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
import time

import numpy as np
import pandas as pd
import requests


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "dashboard.json"
START = pd.Timestamp("2019-01-01")
CUTOFF = pd.Timestamp("2026-11-20")
SCORED_RESULTS = ["Pass", "Fail", "Pass w/ Conditions"]
PERIODS = [
    ("2019", [2019]),
    ("2020–21", [2020, 2021]),
    ("2022–23", [2022, 2023]),
    ("2024", [2024]),
    ("2025–26", [2025, 2026]),
]

# Saved outputs from notebooks/chicago_inspections_final.ipynb.
NOTEBOOK_FOLLOW_UP = {
    "pass": 71.2,
    "conditions": 17.0,
    "fail": 11.8,
    "eligible_failures": 24_916,
    "median_days": 7,
}

SESSION = requests.Session()
SESSION.headers.update({
    "User-Agent": "Chicago-food-inspections-dashboard/1.0 (academic data analysis)"
})


def get_chicago():
    url = "https://data.cityofchicago.org/resource/4ijn-s7e5.csv"
    for attempt in range(4):
        try:
            response = SESSION.get(
                url, params={"$limit": 500_000, "$order": "inspection_id"}, timeout=240
            )
            response.raise_for_status()
            raw = pd.read_csv(
                StringIO(response.text), dtype={"zip": str, "license_": str}, low_memory=False
            )
            if not 250_000 <= len(raw) < 500_000:
                raise ValueError(f"Unexpected feed size or download limit reached: {len(raw)} rows")
            return raw
        except (requests.RequestException, ValueError):
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def census_reporter(zips):
    try:
        response = SESSION.get(
            "https://api.censusreporter.org/1.0/data/show/latest",
            params={"table_ids": "B19013", "geo_ids": ",".join("86000US" + z for z in zips)},
            timeout=75,
        )
        response.raise_for_status()
        result = response.json()
        return result if "data" in result else None
    except (ValueError, requests.RequestException):
        return None


def get_acs(zips):
    records = {}
    releases = set()
    for offset in range(0, len(zips), 20):
        chunk = zips[offset:offset + 20]
        block = census_reporter(chunk)
        results = [block] if block else [census_reporter([zip_code]) for zip_code in chunk]
        for result in filter(None, results):
            release = result.get("release") or {}
            for geo, tables in result["data"].items():
                fields = tables.get("B19013", {})
                income = fields.get("estimate", {}).get("B19013001")
                margin = fields.get("error", {}).get("B19013001")
                if income is not None and income > 0:
                    records[geo[-5:]] = {
                        "income": income,
                        "income_moe": margin if margin is not None and margin >= 0 else None,
                    }
                    releases.add(release.get("name") or None)

    if len(releases) > 1:
        raise ValueError("Census Reporter returned mixed ACS releases. Retry after verifying the source.")
    if records:
        return records, next(iter(releases)), "Census Reporter"

    fallback = ROOT / "data" / "acs_zip.csv"
    if not fallback.exists():
        raise RuntimeError("Census Reporter unavailable. Supply data/acs_zip.csv with zip, median_income and income_moe.")
    census = pd.read_csv(fallback, dtype={"zip": str}).set_index("zip")
    if not census.index.is_unique:
        raise ValueError("data/acs_zip.csv must have one row per ZIP.")
    for zip_code, row in census.iterrows():
        if pd.notna(row["median_income"]) and row["median_income"] > 0:
            records[zip_code] = {
                "income": float(row["median_income"]),
                "income_moe": float(row["income_moe"]) if pd.notna(row["income_moe"]) and row["income_moe"] >= 0 else None,
            }
    return records, None, "supplied ACS CSV"


def clean_records(raw):
    df = raw.drop_duplicates().drop_duplicates("inspection_id").copy()
    df["inspection_date"] = pd.to_datetime(df["inspection_date"], errors="coerce")
    df["zip"] = df["zip"].astype("string").str.strip().str[:5]
    city = df["city"].fillna("").str.strip().str.upper()
    inspection_type = df["inspection_type"].fillna("").str.lower()
    keep = (
        df["inspection_date"].between(START, CUTOFF + pd.Timedelta(days=1), inclusive="left")
        & df["results"].isin(SCORED_RESULTS)
        & ~inspection_type.str.contains("non-inspection")
        & df["zip"].str.fullmatch(r"\d{5}", na=False)
        & city.eq("CHICAGO")
    )
    df = df[keep].copy()
    inspection_type = inspection_type[keep]
    df["fail"] = df["results"].eq("Fail").astype(int)
    df["reinspection"] = inspection_type.str.contains("re-inspection|reinspection")
    df["kind"] = np.select(
        [inspection_type.str.contains(token) for token in ["canvass", "complaint", "license", "food poisoning"]],
        ["Routine", "Complaint", "License", "Suspected food poisoning"],
        default="Other",
    )
    df["risk_level"] = df["risk"].fillna("").str.extract(r"\((\w+)\)")[0].fillna("Unknown")
    facility_type = df["facility_type"].fillna("Unknown").str.lower().str.strip()
    facility_patterns = [
        ("restaurant", "Restaurant"),
        ("grocery", "Grocery store"),
        ("school|daycare|day care|children", "School / child care"),
        ("bakery", "Bakery"),
        ("liquor|tavern|bar", "Bar / liquor"),
        ("catering|mobile|truck", "Catering / mobile"),
    ]
    df["facility"] = np.select(
        [facility_type.str.contains(pattern) for pattern, _ in facility_patterns],
        [label for _, label in facility_patterns],
        default="Other",
    )
    df["year"] = df["inspection_date"].dt.year
    return df


def zip_summary(zip_code, records, benchmark, rng):
    licenses = records.groupby("license_", dropna=True)["fail"].agg(["size", "sum"])
    n = len(records)
    failures = int(records["fail"].sum())
    low = high = None
    flag = "low-count" if n < 30 else "unknown"
    if n >= 30 and len(licenses) >= 2:
        indexes = rng.integers(0, len(licenses), (1000, len(licenses)))
        fail_counts = licenses["sum"].to_numpy()[indexes].sum(axis=1)
        visit_counts = licenses["size"].to_numpy()[indexes].sum(axis=1)
        draws = 100 * fail_counts / visit_counts
        low, high = map(float, np.percentile(draws, [2.5, 97.5]))
        flag = "above" if low > benchmark else "below" if high < benchmark else "within"

    return {
        "zip": zip_code,
        "inspections": n,
        "businesses": len(licenses),
        "fails": failures,
        "rate": round(100 * failures / n, 2),
        "low": None if low is None else round(low, 2),
        "high": None if high is None else round(high, 2),
        "flag": flag,
    }


MIN_RATE_N = 30
MIN_YEAR_N = 10
RECENT_YEARS = [2025, 2026]


def rate_or_none(records, minimum=MIN_RATE_N):
    n = len(records)
    return (round(100 * records["fail"].mean(), 2) if n >= minimum else None), n


def add_zip_extras(zips, df, first, routine):
    """Add per-ZIP context fields. Rates are None when fewer than MIN_RATE_N visits."""
    complaints = first[first["kind"].eq("Complaint")].groupby("zip")
    reinspections = df[df["reinspection"]].groupby("zip").size()
    city_by_year = routine.groupby("year")["fail"].mean().mul(100)
    routine_by_zip = routine.groupby("zip")
    for row in zips:
        code = row["zip"]
        complaint = complaints.get_group(code) if code in complaints.groups else first.iloc[0:0]
        row["complaint_rate"], row["complaint_n"] = rate_or_none(complaint)
        row["reinspections"] = int(reinspections.get(code, 0))

        records = routine_by_zip.get_group(code)
        years = []
        above = 0
        for year, group in records.groupby("year"):
            if len(group) < MIN_YEAR_N:
                continue
            rate = 100 * group["fail"].mean()
            years.append({"year": int(year), "inspections": len(group), "rate": round(rate, 2)})
            above += int(rate > city_by_year[year])
        row["years"] = years
        row["years_above"] = above
        row["rate_2019"], row["n_2019"] = rate_or_none(records[records["year"].eq(2019)])
        row["rate_recent"], row["n_recent"] = rate_or_none(records[records["year"].isin(RECENT_YEARS)])


def aggregation(label, key, records):
    return {label: key, "inspections": len(records), "rate": round(100 * records["fail"].mean(), 2)}


def build_export(df, acs, acs_release, acs_source, retrieved_at):
    first = df[~df["reinspection"]]
    routine = first[first["kind"].eq("Routine")]
    if routine.empty:
        raise ValueError("No routine first visits in the requested period.")

    benchmark = 100 * routine["fail"].mean()
    rng = np.random.default_rng(7)
    zips = []
    for code, records in routine.groupby("zip"):
        item = acs.get(code, {})
        zips.append({
            **zip_summary(code, records, benchmark, rng),
            "income": item.get("income"),
            "income_moe": item.get("income_moe"),
        })

    add_zip_extras(zips, df, first, routine)

    facilities = sorted(routine["facility"].unique().tolist())
    risks = sorted(routine["risk_level"].unique().tolist())
    selectors = {"facility": ["All", *facilities], "risk_level": ["All", *risks]}
    slices = {}
    for facility in selectors["facility"]:
        for risk in selectors["risk_level"]:
            if facility == "All" and risk == "All":
                continue
            subset = routine
            if facility != "All":
                subset = subset[subset["facility"].eq(facility)]
            if risk != "All":
                subset = subset[subset["risk_level"].eq(risk)]
            if subset.empty:
                continue

            filtered_benchmark = 100 * subset["fail"].mean()
            slices[f"{facility}|{risk}"] = {
                "city_rate": round(filtered_benchmark, 2),
                "zips": [
                    zip_summary(code, records, filtered_benchmark, np.random.default_rng(7))
                    for code, records in subset.groupby("zip")
                ],
            }

    return {
        "meta": {
            "source": "City of Chicago Food Inspections",
            "frozen_through": CUTOFF.date().isoformat(),
            "retrieved_at": retrieved_at,
            "first_inspection_date": df["inspection_date"].min().date().isoformat(),
            "last_inspection_date": df["inspection_date"].max().date().isoformat(),
            "acs_source": acs_source,
            "acs_release": acs_release,
            "records": len(df),
            "routine": len(routine),
            "city_rate": round(benchmark, 2),
            "zip_count": len(zips),
            "mode": "full",
        },
        "zips": zips,
        "inspection_types": [aggregation("kind", kind, rows) for kind, rows in first.groupby("kind")],
        "years": [aggregation("year", int(year), rows) for year, rows in routine.groupby("year")],
        "periods": [
            aggregation("period", label, rows)
            for label, years in PERIODS
            if not (rows := routine[routine["year"].isin(years)]).empty
        ],
        "reinspection": NOTEBOOK_FOLLOW_UP,
        "facilities": facilities,
        "risks": risks,
        "slices": slices,
    }


def main():
    raw = get_chicago()
    retrieved_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
    cleaned = clean_records(raw)
    acs, release, source = get_acs(sorted(cleaned["zip"].unique()))
    data = build_export(cleaned, acs, release, source, retrieved_at)
    OUT.parent.mkdir(parents=True, exist_ok=True)

    # Complete serialization before replacing the static file.
    payload = json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + "\n"
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=OUT.parent, delete=False) as target:
        temporary = Path(target.name)
        try:
            target.write(payload)
            target.close()
            temporary.replace(OUT)
        finally:
            temporary.unlink(missing_ok=True)
    print(f"Wrote {OUT} with {len(cleaned):,} scored visits across {data['meta']['zip_count']} routine ZIPs.")


if __name__ == "__main__":
    main()
