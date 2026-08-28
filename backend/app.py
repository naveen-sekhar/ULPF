import hashlib, re, json, csv, io, random, time, uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="ULPF API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

SOURCES = [
    {"id":"FW-01","name":"FW-01","type":"Firewall","format":"Syslog","ip":"10.10.1.1","port":514,"status":"Connected","events":124842},
    {"id":"IDS-01","name":"IDS-01","type":"IDS/IPS","format":"CEF","ip":"10.10.1.12","port":514,"status":"Connected","events":87321},
    {"id":"VPN-01","name":"VPN-01","type":"VPN","format":"JSON","ip":"10.10.2.5","port":443,"status":"Connected","events":31245},
    {"id":"PRX-01","name":"PRX-01","type":"Proxy","format":"Syslog","ip":"10.10.3.10","port":8080,"status":"Connected","events":54210},
    {"id":"SRV-DB01","name":"SRV-DB01","type":"Server","format":"JSON","ip":"10.10.4.20","port":514,"status":"Connected","events":18934},
    {"id":"WAF-01","name":"WAF-01","type":"Application","format":"CEF","ip":"10.10.5.8","port":514,"status":"Degraded","events":41203},
]

TEMPLATES = [
    {"id":"TPL-0042","name":"Firewall Connection Denied","source":"Firewall","pattern":"<timestamp> <action> from <src_ip>:<src_port> to <dst_ip>:<dst_port>","regex":r"(?P<timestamp>\w+\s+\d+ \d+:\d+:\d+).*?(?P<action>DENY|DROP|ALLOW).*?SRC=(?P<src_ip>[\d\.]+).*?DST=(?P<dst_ip>[\d\.]+).*?DPT=(?P<dst_port>\d+)(?:.*?SPT=(?P<src_port>\d+))?","occurrences":12842,"params":["src_ip","src_port","dst_ip","dst_port","action"],"first_seen":"2026-02-14T08:12:00Z","last_seen":"2026-08-27T21:40:00Z","status":"Active","example":"Aug 27 21:44:31 FW-01 DENY SRC=10.24.5.18 DST=172.16.10.5 DPT=443 SPT=52341"},
    {"id":"TPL-0017","name":"VPN Authentication Failed","source":"VPN","pattern":"<timestamp> <host> vpn[auth]: FAILED login for <username> from <src_ip>","regex":r"vpn.*FAILED login for (?P<username>\S+) from (?P<src_ip>[\d\.]+)","occurrences":8421,"params":["username","src_ip","action"],"first_seen":"2026-03-01T09:00:00Z","last_seen":"2026-08-27T20:10:00Z","status":"Active","example":"Aug 27 20:11:02 VPN-01 vpn[auth]: FAILED login for j.martin from 203.0.113.44"},
    {"id":"TPL-0029","name":"IDS Signature Alert","source":"IDS/IPS","pattern":"CEF:0|<vendor>|<product>|<sig_id>|<name>|<severity>| src=<src_ip> dst=<dst_ip>","regex":r"CEF:0\|[^|]*\|[^|]*\|(?P<sig_id>[^|]+)\|(?P<sig_name>[^|]+)\|(?P<severity>\d+).*?src=(?P<src_ip>[\d\.]+).*?dst=(?P<dst_ip>[\d\.]+)","occurrences":15230,"params":["sig_id","sig_name","severity","src_ip","dst_ip"],"first_seen":"2026-01-20T11:00:00Z","last_seen":"2026-08-27T21:30:00Z","status":"Active","example":"CEF:0|PaloAlto|Threat|40027|ET EXPLOIT CVE-2024-3400|8| src=198.51.100.23 dst=10.10.1.12"},
    {"id":"TPL-0008","name":"Proxy HTTP Denied","source":"Proxy","pattern":"<timestamp> <host> squid: <action> <method> <url> <src_ip>","regex":r"squid:\s+(?P<action>TCP_DENIED|TCP_MISS).*?(?P<method>GET|POST)\s+(?P<url>\S+).*?(?P<src_ip>[\d\.]+)","occurrences":22103,"params":["action","method","url","src_ip"],"first_seen":"2026-02-10T07:00:00Z","last_seen":"2026-08-27T21:00:00Z","status":"Active","example":"Aug 27 21:02:11 PRX-01 squid: TCP_DENIED GET http://malicious.example.net/payload 10.24.8.92"},
    {"id":"TPL-0033","name":"Server SSH Bruteforce","source":"Server","pattern":"Failed password for <username> from <src_ip> port <src_port>","regex":r"Failed password for (?:invalid user )?(?P<username>\S+) from (?P<src_ip>[\d\.]+) port (?P<src_port>\d+)","occurrences":6320,"params":["username","src_ip","src_port"],"first_seen":"2026-04-05T14:00:00Z","last_seen":"2026-08-27T19:45:00Z","status":"Active","example":"Aug 27 19:45:22 SRV-DB01 sshd[1842]: Failed password for invalid user admin from 45.33.32.156 port 48231"},
    {"id":"TPL-0051","name":"NetFlow Traffic Record","source":"Router","pattern":"<timestamp> NetFlow src=<src_ip>:<src_port> dst=<dst_ip>:<dst_port> proto=<proto> bytes=<bytes>","regex":r"NetFlow src=(?P<src_ip>[\d\.]+):(?P<src_port>\d+) dst=(?P<dst_ip>[\d\.]+):(?P<dst_port>\d+) proto=(?P<proto>\w+) bytes=(?P<bytes>\d+)","occurrences":4120,"params":["src_ip","src_port","dst_ip","dst_port","proto","bytes"],"first_seen":"2026-05-01T10:00:00Z","last_seen":"2026-08-27T21:20:00Z","status":"Active","example":"Aug 27 21:20:15 RT-01 NetFlow src=10.24.5.18:52341 dst=8.8.8.8:53 proto=UDP bytes=128"},
    {"id":"TPL-0003","name":"WAF Block XSS","source":"Application","pattern":"WAF BLOCK id=<rule_id> src=<src_ip> uri=<uri>","regex":r"WAF BLOCK id=(?P<rule_id>\d+) src=(?P<src_ip>[\d\.]+) uri=(?P<uri>\S+)","occurrences":2980,"params":["rule_id","src_ip","uri"],"first_seen":"2026-06-10T12:00:00Z","last_seen":"2026-08-27T18:30:00Z","status":"Active","example":"Aug 27 18:30:44 WAF-01 WAF BLOCK id=941100 src=203.0.113.88 uri=/search?q=<script>"},
]

MAPPINGS = [
    {"extracted":"src_ip","ocsf":"src_endpoint.ip","confidence":98,"status":"Accepted","desc":"Source IPv4 address"},
    {"extracted":"dst_ip","ocsf":"dst_endpoint.ip","confidence":97,"status":"Accepted","desc":"Destination IPv4"},
    {"extracted":"src_port","ocsf":"src_endpoint.port","confidence":99,"status":"Accepted","desc":"Source port"},
    {"extracted":"dst_port","ocsf":"dst_endpoint.port","confidence":99,"status":"Accepted","desc":"Destination port"},
    {"extracted":"action","ocsf":"activity_id","confidence":96,"status":"Pending","desc":"ALLOW/DENY/DROP"},
    {"extracted":"username","ocsf":"actor.user.name","confidence":91,"status":"Pending","desc":"Authenticated principal"},
    {"extracted":"sig_id","ocsf":"finding.uid","confidence":88,"status":"Pending","desc":"Signature ID"},
    {"extracted":"sig_name","ocsf":"finding.title","confidence":85,"status":"Pending","desc":"Signature name"},
    {"extracted":"proto","ocsf":"connection_info.protocol","confidence":94,"status":"Accepted","desc":"L4 protocol"},
    {"extracted":"bytes","ocsf":"traffic.bytes","confidence":92,"status":"Accepted","desc":"Bytes transferred"},
    {"extracted":"url","ocsf":"http_request.url","confidence":87,"status":"Pending","desc":"Requested URL"},
    {"extracted":"rule_id","ocsf":"finding.uid","confidence":90,"status":"Pending","desc":"WAF rule ID"},
]

EVENTS: List[dict] = []
EVENT_COUNTER = 50000

def sha256(s: str) -> str:
    return hashlib.sha256(s.encode()).hexdigest()

def gen_id(n: int) -> str:
    return f"EVT-2026-{n:06d}"

def anomaly_score(event: dict) -> float:
    h = int(hashlib.md5(event["raw"].encode()).hexdigest()[:8],16)
    r = (h % 1000)/1000
    if "DENY" in event["raw"] or "DROP" in event["raw"] or "BLOCK" in event["raw"] or "FAILED" in event["raw"] or "Failed" in event["raw"]:
        r = min(0.99, r*0.35+0.35)
    if event.get("src_ip","").startswith("203.") or event.get("src_ip","").startswith("45.") or event.get("src_ip","").startswith("198."):
        r = min(0.99, r+0.10)
    if r>0.92: r=0.92
    return round(r,2)

def severity_from_score(s: float, action: str) -> str:
    if s >= 0.85: return "Critical" if action in ("DENY","DROP","BLOCK") else "High"
    if s >= 0.65: return "High"
    if s >= 0.40: return "Medium"
    return "Low"

def parse_log_line(line: str, source_hint: str="FW-01"):
    line=line.strip()
    if not line: return None
    extracted={}
    tpl_id="TPL-0042"
    src_ip = dst_ip = src_port = dst_port = username = action = ""
    m=None
    for t in TEMPLATES:
        try:
            mm=re.search(t["regex"], line)
            if mm:
                m=mm; tpl_id=t["id"]; extracted=mm.groupdict(); break
        except: pass
    if extracted:
        src_ip=extracted.get("src_ip","") or ""
        dst_ip=extracted.get("dst_ip","") or ""
        src_port=str(extracted.get("src_port","") or "")
        dst_port=str(extracted.get("dst_port","") or "")
        username=extracted.get("username","") or ""
        action=extracted.get("action","") or extracted.get("sig_name","") or ""
        if not action:
            if "DENY" in line: action="DENY"
            elif "ALLOW" in line: action="ALLOW"
            elif "DROP" in line: action="DROP"
            elif "FAILED" in line or "Failed" in line: action="FAILED"
            else: action="INFO"
    else:
        # fallback JSON
        try:
            j=json.loads(line)
            src_ip=j.get("src_ip",j.get("src",""))
            dst_ip=j.get("dst_ip",j.get("dst",""))
            src_port=str(j.get("src_port",""))
            dst_port=str(j.get("dst_port",""))
            username=j.get("username",j.get("user",""))
            action=j.get("action",j.get("event_type","INFO"))
            tpl_id="TPL-0017" if "vpn" in line.lower() else "TPL-0042"
        except: pass
        if not src_ip:
            ips=re.findall(r"\d+\.\d+\.\d+\.\d+",line)
            if len(ips)>=1: src_ip=ips[0]
            if len(ips)>=2: dst_ip=ips[1]
    return {"tpl_id":tpl_id,"extracted":extracted,"src_ip":src_ip,"dst_ip":dst_ip,"src_port":src_port,"dst_port":dst_port,"username":username,"action":action or "INFO"}

SAMPLE_RAW = [
    "Aug 27 21:44:31 FW-01 DENY SRC=10.24.5.18 DST=172.16.10.5 DPT=443 SPT=52341 PROTO=TCP",
    "Aug 27 21:42:10 FW-01 ALLOW SRC=10.24.5.22 DST=8.8.8.8 DPT=53 SPT=41231 PROTO=UDP",
    "Aug 27 20:11:02 VPN-01 vpn[auth]: FAILED login for j.martin from 203.0.113.44",
    "CEF:0|PaloAlto|Threat|40027|ET EXPLOIT CVE-2024-3400 Attempt|8| src=198.51.100.23 dst=10.10.1.12 spt=4444 dpt=80",
    "Aug 27 19:45:22 SRV-DB01 sshd[1842]: Failed password for invalid user admin from 45.33.32.156 port 48231 ssh2",
    "Aug 27 21:02:11 PRX-01 squid: TCP_DENIED GET http://malicious.example.net/payload 10.24.8.92 -",
    "Aug 27 21:20:15 RT-01 NetFlow src=10.24.5.18:52341 dst=8.8.8.8:53 proto=UDP bytes=128",
    "Aug 27 18:30:44 WAF-01 WAF BLOCK id=941100 src=203.0.113.88 uri=/search?q=%3Cscript%3Ealert(1)%3C/script%3E",
    '{"timestamp":"2026-08-27T21:40:00Z","source":"VPN-01","action":"CONNECT","username":"a.sharma","src_ip":"10.24.6.11","dst_ip":"10.10.2.5","result":"SUCCESS"}',
    "Aug 27 21:12:05 FW-01 DROP SRC=192.168.14.7 DST=172.16.10.5 DPT=22 SPT=38192 PROTO=TCP",
]

def make_event(raw: str, idx: int, ts: datetime, source: str="FW-01"):
    parsed=parse_log_line(raw, source)
    if not parsed: return None
    h=sha256(raw)
    score=anomaly_score({"raw":raw,"src_ip":parsed["src_ip"]})
    sev=severity_from_score(score, parsed["action"])
    cat = "Network Activity" if source.startswith("FW") or source.startswith("RT") else "Identity & Access" if "VPN" in source or "sshd" in raw else "Findings" if "CEF" in raw or "WAF" in raw else "Network Activity"
    cls = "Network Activity" if cat=="Network Activity" else "Authentication" if cat=="Identity & Access" else "Security Finding"
    activity = parsed["action"] if parsed["action"] in ("ALLOW","DENY","DROP","BLOCK","FAILED") else "Unknown"
    ocsf={"time":ts.isoformat()+"Z","category":cat,"class":cls,"activity":activity,"severity":sev,"src_endpoint":{"ip":parsed["src_ip"],"port":parsed["src_port"]},"dst_endpoint":{"ip":parsed["dst_ip"],"port":parsed["dst_port"]},"actor":{"user":{"name":parsed["username"]}} if parsed["username"] else None,"finding":{"uid":parsed["extracted"].get("sig_id","") } if parsed["extracted"].get("sig_id") else None}
    return {
        "id": gen_id(idx),
        "timestamp": ts.isoformat()+"Z",
        "source": source,
        "raw": raw,
        "hash": h,
        "integrity":"Verified",
        "template_id": parsed["tpl_id"],
        "extracted": parsed["extracted"],
        "src_ip": parsed["src_ip"] or "10.24.5.18",
        "dst_ip": parsed["dst_ip"] or "172.16.10.5",
        "src_port": parsed["src_port"] or "52341",
        "dst_port": parsed["dst_port"] or "443",
        "username": parsed["username"] or "-",
        "action": parsed["action"],
        "category": cat,
        "class": cls,
        "activity": activity,
        "severity": sev,
        "status": "Anomalous" if score>=0.65 else "Normal",
        "anomaly_score": score,
        "risk": "High" if score>=0.75 else "Medium" if score>=0.45 else "Low",
        "ocsf": ocsf,
        "pipeline":["Received","Ingested","Raw Event Stored","Integrity Hash Generated","Template Identified","Fields Extracted","Semantic Mapping","OCSF Normalization","Anomaly Analysis","Processing Complete"],
        "storage":"Immutable Raw Store"
    }

def seed_events():
    global EVENT_COUNTER, EVENTS
    if EVENTS: return
    random.seed(42)
    base = datetime(2026,8,27,18,0,0,tzinfo=timezone.utc)
    sources_list=["FW-01","IDS-01","VPN-01","PRX-01","SRV-DB01","WAF-01"]
    for i in range(50842):
        raw=random.choice(SAMPLE_RAW)
        # mutate IPs/ports slightly for variety
        if random.random()<0.3:
            raw=re.sub(r"\d+\.\d+\.\d+\.\d+", lambda m: f"{random.randint(10,203)}.{random.randint(0,255)}.{random.randint(0,255)}.{random.randint(1,254)}", raw, count=1)
        ts=base+timedelta(seconds=random.randint(0,14400), milliseconds=random.randint(0,999))
        src=random.choice(sources_list)
        # ensure source matches raw hint
        if "FW-01" in raw: src="FW-01"
        elif "VPN" in raw: src="VPN-01"
        elif "CEF" in raw: src="IDS-01"
        elif "squid" in raw: src="PRX-01"
        elif "sshd" in raw: src="SRV-DB01"
        elif "WAF" in raw: src="WAF-01"
        elif "NetFlow" in raw: src="RT-01"
        ev=make_event(raw, 100000+i+1, ts, src)
        if ev: EVENTS.append(ev)
    EVENTS.sort(key=lambda x: x["timestamp"], reverse=True)
    EVENT_COUNTER = 100000+50842

seed_events()

@app.get("/api/overview")
def overview():
    total=len(EVENTS)
    anomalous=sum(1 for e in EVENTS if e["anomaly_score"]>=0.65)
    high=sum(1 for e in EVENTS if e["severity"] in ("High","Critical"))
    normal=total-anomalous
    # events per sec approx
    eps= round(total/14400,1) if total else 0
    by_source={}
    for e in EVENTS: by_source[e["source"]]=by_source.get(e["source"],0)+1
    by_sev={}
    for e in EVENTS: by_sev[e["severity"]]=by_sev.get(e["severity"],0)+1
    return {"total":total,"normal":normal,"anomalous":anomalous,"high":high,"eps":eps,"templates":len(TEMPLATES),"sources":len(SOURCES),"by_source":by_source,"by_severity":by_sev,"integrity_verified":total}

@app.get("/api/events")
def list_events(q: str="", source: str="", severity: str="", status: str="", page: int=1, pageSize: int=25, sort: str="time_desc"):
    filtered=EVENTS
    if q:
        ql=q.lower()
        filtered=[e for e in filtered if ql in e["raw"].lower() or ql in e["id"].lower() or ql in e["src_ip"] or ql in e["dst_ip"] or ql in e["username"].lower()]
    if source: filtered=[e for e in filtered if e["source"]==source]
    if severity: filtered=[e for e in filtered if e["severity"]==severity]
    if status: filtered=[e for e in filtered if e["status"]==status]
    total=len(filtered)
    start=(page-1)*pageSize
    return {"total":total,"page":page,"pageSize":pageSize,"items":filtered[start:start+pageSize]}

@app.get("/api/events/{eid}")
def get_event(eid: str):
    for e in EVENTS:
        if e["id"]==eid: return e
    return {"error":"not found"}

@app.get("/api/templates")
def get_templates():
    return TEMPLATES

@app.get("/api/mappings")
def get_mappings():
    return MAPPINGS

@app.post("/api/mappings/{field}/status")
def update_mapping(field: str, status: str):
    for m in MAPPINGS:
        if m["extracted"]==field:
            m["status"]=status
            return m
    return {"error":"not found"}

@app.get("/api/sources")
def get_sources():
    return SOURCES

@app.post("/api/sources")
def add_source(payload: dict):
    nid=payload.get("name","SRC-XX")
    SOURCES.append({"id":nid,"name":nid,"type":payload.get("type","Firewall"),"format":payload.get("format","Syslog"),"ip":payload.get("ip","10.10.9.9"),"port":int(payload.get("port",514)),"status":"Connected","events":0})
    return SOURCES[-1]

@app.get("/api/analytics")
def analytics():
    total=len(EVENTS)
    anomalous=sum(1 for e in EVENTS if e["anomaly_score"]>=0.65)
    normal=total-anomalous
    high=sum(1 for e in EVENTS if e["severity"] in ("High","Critical"))
    uniq_src=len(set(e["src_ip"] for e in EVENTS))
    uniq_dst=len(set(e["dst_ip"] for e in EVENTS))
    failed=sum(1 for e in EVENTS if e["action"] in ("DENY","DROP","FAILED","BLOCK"))
    # time buckets last 6h
    buckets=[]
    base=datetime(2026,8,27,18,0,0,tzinfo=timezone.utc)
    for h in range(6):
        t=base+timedelta(hours=h)
        cnt=sum(1 for e in EVENTS if e["timestamp"]>=t.isoformat()+"Z" and e["timestamp"]< (t+timedelta(hours=1)).isoformat()+"Z")
        buckets.append({"time":t.strftime("%H:%M"),"events":cnt,"anomalous": int(cnt*0.08)})
    # anomaly distribution
    dist=[{"bucket":"0.0-0.2","count":0},{"bucket":"0.2-0.4","count":0},{"bucket":"0.4-0.6","count":0},{"bucket":"0.6-0.8","count":0},{"bucket":"0.8-1.0","count":0}]
    for e in EVENTS:
        s=e["anomaly_score"]
        if s<0.2: dist[0]["count"]+=1
        elif s<0.4: dist[1]["count"]+=1
        elif s<0.6: dist[2]["count"]+=1
        elif s<0.8: dist[3]["count"]+=1
        else: dist[4]["count"]+=1
    by_src={}
    for e in EVENTS: by_src[e["source"]]=by_src.get(e["source"],0)+1
    by_sev={}
    for e in EVENTS: by_sev[e["severity"]]=by_sev.get(e["severity"],0)+1
    top_dst={}
    for e in EVENTS: top_dst[e["dst_ip"]]=top_dst.get(e["dst_ip"],0)+1
    top_dst_sorted=sorted(top_dst.items(), key=lambda x: -x[1])[:5]
    return {"total":total,"normal":normal,"anomalous":anomalous,"high":high,"uniq_src":uniq_src,"uniq_dst":uniq_dst,"failed":failed,"buckets":buckets,"dist":dist,"by_source":by_src,"by_severity":by_sev,"top_dst":top_dst_sorted}

@app.post("/api/ingest")
async def ingest(file: UploadFile = File(None), raw_text: str = Form(None), source: str = Form("FW-01"), format: str = Form("Syslog")):
    global EVENT_COUNTER, EVENTS
    lines=[]
    if file is not None:
        content=(await file.read()).decode(errors="ignore")
        if file.filename.endswith(".json"):
            try:
                j=json.loads(content)
                if isinstance(j,list):
                    lines=[json.dumps(x) for x in j]
                else: lines=[content]
            except: lines=content.splitlines()
        elif file.filename.endswith(".csv"):
            reader=csv.DictReader(io.StringIO(content))
            for r in reader: lines.append(json.dumps(r))
        else: lines=content.splitlines()
    elif raw_text:
        if raw_text.strip().startswith("[") or raw_text.strip().startswith("{"):
            try:
                j=json.loads(raw_text)
                if isinstance(j,list): lines=[json.dumps(x) for x in j]
                else: lines=[raw_text]
            except: lines=raw_text.splitlines()
        else: lines=raw_text.splitlines()
    else: return {"error":"no input"}
    created=[]
    now=datetime.now(timezone.utc)
    for ln in lines:
        if not ln.strip(): continue
        EVENT_COUNTER+=1
        ev=make_event(ln.strip(), EVENT_COUNTER, now, source)
        if ev:
            EVENTS.insert(0, ev)
            created.append(ev)
        now+=timedelta(milliseconds=120)
    # update source count
    for s in SOURCES:
        if s["id"]==source: s["events"]+=len(created)
    return {"ingested":len(created),"events":created[:10]}

@app.post("/api/reset")
def reset():
    global EVENTS, EVENT_COUNTER
    EVENTS.clear()
    EVENT_COUNTER=50000
    seed_events()
    return {"ok":True,"total":len(EVENTS)}

@app.get("/api/trace/{eid}")
def trace(eid: str):
    ev=next((e for e in EVENTS if e["id"]==eid), None)
    if not ev: return {"error":"not found"}
    tpl=next((t for t in TEMPLATES if t["id"]==ev["template_id"]), TEMPLATES[0])
    return {"event":ev,"template":tpl,"mappings":MAPPINGS}

@app.get("/health")
def health(): return {"ok":True}
