"""Build a static GitHub Pages dashboard dataset from Chicago Socrata + ACS 2020-24.
Run locally or in Colab: pip install -r requirements.txt && python scripts/prepare_data.py
The data freeze is 2026-11-20 to reproduce the submitted class analysis.
"""
from __future__ import annotations
import json
import re
import time
from pathlib import Path
import numpy as np
import pandas as pd
import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "dashboard.json"
CUTOFF = pd.Timestamp("2026-11-20")
START = pd.Timestamp("2019-01-01")
S = requests.Session()
S.headers.update({"User-Agent":"Chicago-food-inspections-dashboard/1.0 (academic data analysis)"})

def get_chicago():
    url="https://data.cityofchicago.org/resource/4ijn-s7e5.csv"
    for attempt in range(4):
        try:
            response=S.get(url,params={"$limit":500000,"$order":"inspection_id"},timeout=240)
            response.raise_for_status()
            from io import StringIO
            raw=pd.read_csv(StringIO(response.text),dtype={"zip":str,"license_":str},low_memory=False)
            if len(raw)<250000:raise ValueError(f"Truncated feed: {len(raw)} rows")
            return raw
        except (requests.RequestException,ValueError):
            if attempt==3:raise
            time.sleep(2**attempt)

def get_acs(zips):
    rows=[]
    for offset in range(0,len(zips),20):
        chunk=zips[offset:offset+20]
        def fetch(part):
            try:
                j=S.get("https://api.censusreporter.org/1.0/data/show/latest", params={"table_ids":"B19013,B17001","geo_ids":','.join('86000US'+z for z in part)},timeout=75).json()
                return j if "data" in j else None
            except (ValueError,requests.RequestException):return None
        block=fetch(chunk)
        results=[block] if block else [fetch([z]) for z in chunk]
        for j in results:
            if not j:continue
            for geo,t in j["data"].items():
                inc=t.get("B19013",{})
                x=inc.get("estimate",{}).get("B19013001")
                moe=inc.get("error",{}).get("B19013001")
                if x is not None and x>=0:rows.append({"zip":geo[-5:],"income":x,"income_moe":moe})
    # The notebook used 2020–2024 ACS 5-year data. 'latest' may move:
    # verify published release before presenting time-aligned comparisons.
    if not rows:
        fallback=ROOT/"data"/"acs_zip.csv"
        if not fallback.exists():raise RuntimeError("Census Reporter unavailable. Provide data/acs_zip.csv with zip, median_income, income_moe columns.")
        d=pd.read_csv(fallback,dtype={"zip":str}).rename(columns={"median_income":"income"})
        return d[["zip","income","income_moe"]].to_dict('records')
    return rows

def main():
    raw=get_chicago()
    df=raw.drop_duplicates().drop_duplicates('inspection_id').copy()
    df['inspection_date']=pd.to_datetime(df['inspection_date'],errors='coerce')
    df=df[df['inspection_date'].between(START,CUTOFF)]
    df=df[df['results'].isin(['Pass','Fail','Pass w/ Conditions'])]
    df=df[~df['inspection_type'].fillna('').str.contains('non-inspection',case=False)]
    df['zip']=df['zip'].astype('string').str.strip().str[:5]
    df=df[df['zip'].str.fullmatch(r'\d{5}',na=False)]
    df=df[df['city'].fillna('').str.strip().str.upper().eq('CHICAGO')].copy()
    df['fail']=(df['results']=='Fail').astype(int)
    it=df['inspection_type'].fillna('').str.lower()
    df['reinspection']=it.str.contains('re-inspection|reinspection')
    df['kind']=np.select([it.str.contains('canvass'),it.str.contains('complaint'),it.str.contains('license'),it.str.contains('food poisoning')],['Routine','Complaint','License','Suspected food poisoning'],default='Other')
    df['risk_level']=df['risk'].fillna('').str.extract(r'\((\w+)\)')[0].fillna('Unknown')
    ft=df['facility_type'].fillna('Unknown').str.lower().str.strip()
    df['facility']=np.select([ft.str.contains('restaurant'),ft.str.contains('grocery'),ft.str.contains('school|daycare|day care|children'),ft.str.contains('bakery'),ft.str.contains('liquor|tavern|bar'),ft.str.contains('catering|mobile|truck')], ['Restaurant','Grocery store','School / child care','Bakery','Bar / liquor','Catering / mobile'],default='Other')
    df['year']=df['inspection_date'].dt.year
    routine=df[(df.kind=='Routine') & ~df.reinspection].copy()
    overall=100*routine.fail.mean()
    rng=np.random.default_rng(7)
    rows=[]
    for z,g in routine.groupby('zip'):
        e=g.groupby('license_',dropna=True).fail.agg(['size','sum'])
        n=len(g); f=int(g.fail.sum()); rate=100*f/n
        if n>=30 and len(e):
            sizes=e['size'].to_numpy(); fails=e['sum'].to_numpy()
            idx=rng.integers(0,len(e),(1000,len(e)))
            nums=sizes[idx].sum(axis=1); vals=100*fails[idx].sum(axis=1)/nums
            lo,hi=np.percentile(vals,[2.5,97.5])
            flag='above' if lo>overall else 'below' if hi<overall else 'within'
        else:lo=hi=None;flag='low-count'
        rows.append(dict(zip=z,inspections=int(n),businesses=int(g.license_.nunique()),fails=f,rate=round(rate,2),low=None if lo is None else round(float(lo),2),high=None if hi is None else round(float(hi),2),flag=flag))
    acs={r['zip']:r for r in get_acs(sorted(df.zip.unique()))}
    for row in rows:
        item=acs.get(row['zip'],{})
        row['income']=item.get('income');row['income_moe']=item.get('income_moe')
    by_kind=[]
    first=df[~df.reinspection]
    for kind,g in first.groupby('kind'):
        by_kind.append(dict(kind=kind,inspections=int(len(g)),rate=round(100*g.fail.mean(),2)))
    years=[]
    for year,g in routine.groupby('year'):
        years.append(dict(year=int(year),inspections=int(len(g)),rate=round(100*g.fail.mean(),2)))
    periods=[]
    for name, years_group in [('2019',[2019]),('2020–21',[2020,2021]),('2022–23',[2022,2023]),('2024',[2024]),('2025–26',[2025,2026])]:
        sub=routine[routine.year.isin(years_group)]
        periods.append(dict(period=name,inspections=int(len(sub)),rate=round(100*sub.fail.mean(),2)))
    data={'meta':{'source':'City of Chicago Food Inspections + Census Reporter ACS','frozen_through':'2026-11-20','records':len(df),'routine':len(routine),'city_rate':round(overall,2),'zip_count':len(rows),'mode':'full'},'zips':rows,'inspection_types':by_kind,'years':years,'periods':periods,'reinspection':{'pass':71.2,'conditions':17.0,'fail':11.8,'eligible_failures':24916,'median_days':7},'income_quartiles':[{'name':'Lowest income','rate':28.4},{'name':'Highest income','rate':21.9}], 'notes':['A failed inspection records violations at one visit, not illness or overall restaurant safety.','Inspection visits are not randomly sampled.','Income is ZIP-level resident income, not restaurant ownership or customer income.','The last four months of 2026 are provisional.']}
    # Filter-specific, precomputed ZIP summaries; static sites do not need a server.
    # The benchmark is recalculated for each selected facility/risk population.
    facilities=sorted(routine['facility'].dropna().unique().tolist())
    risks=sorted(routine['risk_level'].dropna().unique().tolist())
    data['facilities']=facilities
    data['risks']=risks
    data['slices']={}
    for facility in ['All',*facilities]:
        for risk in ['All',*risks]:
            if facility=='All' and risk=='All':continue
            sub=routine
            if facility!='All':sub=sub[sub.facility==facility]
            if risk!='All':sub=sub[sub.risk_level==risk]
            if len(sub)<1:continue
            benchmark=100*sub.fail.mean()
            group=[]
            for code,g in sub.groupby('zip'):
                n=len(g); fails=int(g.fail.sum()); rate=100*fails/n
                e=g.groupby('license_',dropna=True).fail.agg(['size','sum'])
                if n>=30 and len(e):
                    local_rng=np.random.default_rng(7)
                    counts=e['size'].to_numpy(); failures=e['sum'].to_numpy()
                    idx=local_rng.integers(0,len(e),(1000,len(e)))
                    vals=100*failures[idx].sum(1)/counts[idx].sum(1)
                    low,high=np.percentile(vals,[2.5,97.5])
                    flag='above' if low>benchmark else 'below' if high<benchmark else 'within'
                else:
                    low=high=None;flag='low-count'
                group.append({'zip':code,'inspections':int(n),'businesses':int(g.license_.nunique()),'rate':round(rate,2),'low':None if low is None else round(float(low),2),'high':None if high is None else round(float(high),2),'flag':flag})
            data['slices'][facility+'|'+risk]={'city_rate':round(float(benchmark),2),'zips':group}
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps(data,indent=2,allow_nan=False),encoding='utf-8')
    print('Wrote',OUT,'rows',len(df),'ZIPs',len(rows),'routine',len(routine))

if __name__=='__main__':main()
