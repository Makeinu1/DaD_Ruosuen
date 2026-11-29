#!/usr/bin/env python3
"""Verify the recorded output snapshot and the preserved original bytes."""
import hashlib, json, subprocess
from pathlib import Path, PurePosixPath

REPORT=Path("dm/media-lightweight-20261129.json")
def require(ok,msg):
    if not ok: raise ValueError(msg)
def hash_bytes(data): return hashlib.sha256(data).hexdigest()
def safe(rel):
    p=PurePosixPath(rel)
    require(not p.is_absolute() and ".." not in p.parts and "\\" not in rel,rel)
    return Path(rel)
def main():
    r=json.loads(REPORT.read_text(encoding="utf-8"))
    src=r["source_commit"]
    require(src=="41bd228884d883e49fa6f41899440822b1147649","source snapshot")
    records=r["records"]
    require(len(records)==r["image_count"]==521,"image count")
    seen=set()
    for x in records:
        p=safe(x["output_path"]); o=safe(x["path"])
        require(p not in seen and p.is_file() and not p.is_symlink(),str(p))
        seen.add(p)
        b=p.read_bytes()
        require(len(b)==x["output_bytes"] and hash_bytes(b)==x["output_sha256"],str(p))
        if x["original_sha256"]!=x["output_sha256"]:
            old=subprocess.check_output(["git","show",src+":"+o.as_posix()])
            require(len(old)==x["original_bytes"] and hash_bytes(old)==x["original_sha256"],str(o)+" source")
        if p!=o: require(not o.exists(),str(o)+" duplicate")
    before=sum(x["original_bytes"] for x in records)
    after=sum(x["output_bytes"] for x in records)
    require((before,after,before-after)==(r["before_bytes"],r["after_bytes"],r["saved_bytes"]),"totals")
    print(json.dumps({"result":"PASS","count":len(records),"before_bytes":before,"after_bytes":after,"saved_bytes":before-after}))
if __name__=="__main__": main()
