#!/usr/bin/env python3
"""Review every tracked image; safely shrink derivatives, preserve source contracts."""
import argparse, hashlib, io, json, math, os, re, struct, subprocess, zlib
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

BASE = "41bd228884d883e49fa6f41899440822b1147649"
VARIANTS = Path("dm/episode-01/ending/v8/keyframe-test/results/C11-C19-2026-11-21/variants")
REPORT = Path("dm/media-lightweight-20261129.json")
IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".bmp", ".tif", ".tiff", ".avif"}
TEXT_SUFFIXES = {".md", ".json", ".py", ".js", ".mjs", ".cjs", ".html", ".css", ".yml", ".yaml", ".txt", ".sh", ".ps1", ".toml", ".csv"}
def sha(b): return hashlib.sha256(b).hexdigest()
def blob(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def files():
    return [Path(os.fsdecode(s)) for s in subprocess.check_output(["git","ls-files","-z"]).split(b"\0") if s]
def png_chunks(data):
    if data[:8] != b"\x89PNG\r\n\x1a\n": raise ValueError("Not PNG")
    pos=8
    while pos < len(data):
        size=struct.unpack(">I",data[pos:pos+4])[0]
        tag=data[pos+4:pos+8]; content=data[pos+8:pos+8+size]
        if zlib.crc32(tag+content) != struct.unpack(">I",data[pos+8+size:pos+12+size])[0]: raise ValueError("CRC")
        yield tag,content
        pos+=size+12
    if pos!=len(data): raise ValueError("PNG boundary")
def chunk(tag,data):
    return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data))
def optimize_png(data):
    chunks=list(png_chunks(data))
    if any(t in (b"acTL",b"fcTL",b"fdAT") for t,_ in chunks): return data
    idat=b"".join(d for t,d in chunks if t==b"IDAT")
    raw=zlib.decompress(idat)
    best=min([idat]+[zlib.compress(raw,level) for level in (9,)],key=len)
    out=bytearray(data[:8]); emitted=False
    for t,d in chunks:
        if t==b"IDAT":
            if not emitted: out.extend(chunk(t,best)); emitted=True
        else: out.extend(chunk(t,d))
    candidate=bytes(out)
    # For simple PNGs only, also try Pillow's filter optimization. Keep all ancillary chunks otherwise.
    if all(t in (b"IHDR",b"PLTE",b"tRNS",b"IDAT",b"IEND") for t,_ in chunks):
        with Image.open(io.BytesIO(data)) as im:
            im.load()
            if im.mode in ("1","L","LA","P","RGB","RGBA"):
                buf=io.BytesIO()
                kwargs={"optimize":True}
                if "transparency" in im.info: kwargs["transparency"]=im.info["transparency"]
                im.save(buf,format="PNG",**kwargs)
                if len(buf.getvalue())<len(candidate): candidate=buf.getvalue()
    if len(candidate)>=len(data): return data
    with Image.open(io.BytesIO(data)) as old, Image.open(io.BytesIO(candidate)) as new:
        if old.size!=new.size or old.mode!=new.mode or old.tobytes()!=new.tobytes() or old.convert("RGBA").tobytes()!=new.convert("RGBA").tobytes(): return data
        if old.info!=new.info: return data
    return candidate
def webp_preview(data):
    with Image.open(io.BytesIO(data)) as im:
        if getattr(im,"n_frames",1)!=1: return None,None
        rgba=im.convert("RGBA")
        if rgba.getchannel("A").getextrema()!=(255,255): return None,None
        rgb=rgba.convert("RGB")
        for q in (85,90,95,100):
            buf=io.BytesIO()
            kw={"quality":q,"method":6}
            if im.info.get("icc_profile"): kw["icc_profile"]=im.info["icc_profile"]
            rgb.save(buf,format="WEBP",**kw)
            b=buf.getvalue()
            with Image.open(io.BytesIO(b)) as dec:
                if dec.size!=im.size: continue
                diff=ImageChops.difference(rgb,dec.convert("RGB"))
                mse=sum(v*v for v in ImageStat.Stat(diff).rms)/3
                psnr=99.0 if mse==0 else 10*math.log10(255*255/mse)
            if psnr>=35 and len(b)<=len(data)*0.8:
                return b,{"quality":q,"psnr_db":round(psnr,2),"dimensions":list(im.size)}
    return None,None
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--apply",action="store_true")
    a=ap.parse_args()
    tracked=files()
    texts={p:p.read_text("utf-8",errors="replace") for p in tracked if p.suffix.lower() in TEXT_SUFFIXES and p.is_file() and p.stat().st_size<5_000_000}
    hashrefs="\n".join(s for p,s in texts.items() if p!=REPORT)
    records=[]; mapping={}
    for p in tracked:
        if p.suffix.lower() not in IMAGE_SUFFIXES or not p.is_file() or p.is_symlink(): continue
        data=p.read_bytes()
        h=sha(data); g=blob(data)
        rec={"path":p.as_posix(),"original_bytes":len(data),"original_sha256":h,"original_git_blob_sha1":g,"output_path":p.as_posix(),"output_bytes":len(data),"output_sha256":h}
        suff=p.suffix.lower()
        if suff==".svg":
            rec["status"]="vector_unchanged"
        elif p.is_relative_to(VARIANTS) and suff==".png":
            # Only this explicitly historical trial batch may be replaced.
            # Do not change any referenced program/config input.
            blockers=[str(f) for f,s in texts.items() if f.suffix.lower()!=".md" and f!=REPORT and f.name!="manifest.json" and p.name in s]
            if blockers:
                rec.update(status="protected_machine_reference",blockers=blockers)
            else:
                new,qa=webp_preview(data)
                dest=p.with_suffix(".webp")
                if new and not dest.exists():
                    rec.update(status="historical_webp",output_path=dest.as_posix(),output_bytes=len(new),output_sha256=sha(new),**qa)
                    mapping[p]=dest
                    if a.apply: dest.write_bytes(new);p.unlink()
                else: rec["status"]="historical_no_safe_smaller_preview"
        elif h in hashrefs or g in hashrefs or "/keyframe-test/results/" in p.as_posix() or "/ending/images/" in p.as_posix() or "/production/flower/v09/" in p.as_posix() or p.parts[0]=="assets":
            rec["status"]="protected_original_or_public_asset"
        elif suff==".png":
            new=optimize_png(data)
            if len(new)<len(data):
                rec.update(status="lossless_png",output_bytes=len(new),output_sha256=sha(new))
                if a.apply: p.write_bytes(new)
            else: rec["status"]="no_safe_smaller_png"
        elif suff in (".webp",".jpg",".jpeg",".avif"):
            rec["status"]="already_compressed_no_lossy_reencode"
        else: rec["status"]="unmodified_special_format"
        records.append(rec)
    # Rewrite only actual Markdown relative links to moved historical comparisons.
    # Preserve historical original names in prose and existing fixed-commit URLs.
    for f,s in texts.items():
        if f.suffix.lower()!=".md": continue
        def rewrite(m):
            dest=m.group(1)
            if dest.startswith(("https:","http:","#","<")): return m.group(0)
            try:
                target=Path(os.path.normpath(str(f.parent/dest)))
            except ValueError: return m.group(0)
            if target not in mapping: return m.group(0)
            return "]("+os.path.relpath(mapping[target],f.parent).replace(os.sep,"/")+")"
        new=re.sub(r"\]\(([^)\n]+)\)",rewrite,s)
        if a.apply and s!=new: f.write_text(new,encoding="utf-8")
    before=sum(x["original_bytes"] for x in records); after=sum(x["output_bytes"] for x in records)
    report={"schema_version":1,"source_commit":BASE,"policy":"All tracked image formats inspected; old variant originals in pinned source; no current accepted original modified; same-size verified lossless PNG or historical WebP with automated PSNR and dimension check; no subjective visual review.","image_count":len(records),"before_bytes":before,"after_bytes":after,"saved_bytes":before-after,"status_counts":{s:sum(r["status"]==s for r in records) for s in sorted({r["status"] for r in records})},"records":records}
    if a.apply: REPORT.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in report.items() if k!="records"},ensure_ascii=False))
if __name__=="__main__": main()
