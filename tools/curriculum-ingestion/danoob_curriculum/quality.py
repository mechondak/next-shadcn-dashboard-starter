from __future__ import annotations
from dataclasses import dataclass
from difflib import SequenceMatcher
from typing import Any, Iterable
import re, unicodedata

@dataclass(frozen=True)
class QualityConfig:
    script_ranges: tuple[tuple[int,int], ...] = ()
    min_confidence: float = 0.85
    max_engine_disagreement: float = 0.08
    max_replacement_chars: int = 0
    max_private_use_ratio: float = 0.002
    max_control_ratio: float = 0.001
    high_dpi: int = 450
    source_dpi: int = 300

@dataclass
class LineQuality:
    line_id: str
    damage_score: float
    disagreement: float | None
    flags: list[str]
    priority: int
    needs_high_dpi: bool
    preferred_candidate: str | None
    preferred_reason: str | None

def normalize_for_comparison(value: str | None) -> str:
    value=unicodedata.normalize("NFC",value or "").translate(str.maketrans({"ي":"ی","ى":"ی","ك":"ک"}))
    return "".join(c for c in value if not c.isspace() and unicodedata.category(c) not in {"Mn","Cf","Pc","Pd","Ps","Pe","Po"})

def text_damage_signals(text: str | None, config: QualityConfig=QualityConfig()) -> dict[str,Any]:
    raw=text or ""; n=max(1,len(raw))
    replacement=raw.count("\ufffd")
    private=sum(unicodedata.category(c)=="Co" for c in raw)
    controls=sum(unicodedata.category(c)=="Cc" and c not in "\n\r\t" for c in raw)
    mojibake=len(re.findall(r"(?:[ÃÂØÙÐÞ][\u0080-\u00ff]|[\u0370-\u03ff])",raw))
    letters=[c for c in raw if c.isalpha()]
    outside=sum(not any(lo<=ord(c)<=hi for lo,hi in config.script_ranges) for c in letters) if config.script_ranges else 0
    mismatch=outside/max(1,len(letters)) if config.script_ranges else 0.0
    flags=[]; score=0.0
    if replacement>config.max_replacement_chars: flags.append("replacement_character"); score+=min(1.0,.65+replacement/n*8)
    if private/n>config.max_private_use_ratio: flags.append("private_use_glyphs"); score+=min(.7,private/n*8)
    if controls/n>config.max_control_ratio: flags.append("control_characters"); score+=min(.6,controls/n*20)
    if mojibake: flags.append("suspicious_mojibake_or_glyph_noise"); score+=min(.5,mojibake/n*12)
    if config.script_ranges and mismatch>.25: flags.append("script_mismatch"); score+=min(.7,mismatch*.8)
    return {"score":round(min(1,score),4),"flags":flags,"length":len(raw),"replacement_chars":replacement,"private_use_chars":private,"control_chars":controls,"script_mismatch_ratio":round(mismatch,4)}

def engine_disagreement(a: str|None,b: str|None) -> float|None:
    aa,bb=normalize_for_comparison(a),normalize_for_comparison(b)
    if not aa and not bb:return None
    if not aa or not bb:return 1.0
    return round(1-SequenceMatcher(None,aa,bb,autojunk=False).ratio(),4)

def assess_line(line_id,existing_text,pg_text,ketab_text,pg_confidence=None,ketab_confidence=None,config=QualityConfig()):
    sig=text_damage_signals(existing_text,config); flags=list(sig["flags"]); priority=int(sig["score"]*100)
    disagreement=engine_disagreement(pg_text,ketab_text)
    if not (pg_text or "").strip(): flags.append("pg_empty"); priority+=24
    if not (ketab_text or "").strip(): flags.append("ketab_empty"); priority+=24
    if not (pg_text or "").strip() and not (ketab_text or "").strip(): flags.append("both_ocr_empty"); priority+=30
    if disagreement is not None and disagreement>config.max_engine_disagreement: flags.append("engine_disagreement"); priority+=min(35,int(disagreement*45))
    for name,conf in (("pg",pg_confidence),("ketab",ketab_confidence)):
        if conf is not None and conf<config.min_confidence: flags.append(name+"_low_confidence"); priority+=int((config.min_confidence-conf)*40)+4
    preferred=None; reason="human_choice_required"
    if sig["score"]==0 and disagreement is not None and disagreement<=config.max_engine_disagreement and pg_confidence is not None and ketab_confidence is not None and abs(pg_confidence-ketab_confidence)>=.12:
        preferred="pg" if pg_confidence>ketab_confidence else "ketab"; reason="confidence_gap_only_suggestion"
    return LineQuality(line_id,sig["score"],disagreement,sorted(set(flags)),min(250,priority),bool(flags),preferred,reason)

def poetry_visual_order(lines: Iterable[dict[str,Any]],direction="rtl",row_tolerance=.55):
    rows=[]
    for item in lines:
        box=item.get("bbox") or item.get("bbox_px_300dpi")
        if not box or len(box)!=4: continue
        x0,y0,x1,y1=map(float,box); rec=(item,(x0+x1)/2,(y0+y1)/2,max(1,y1-y0))
        if not rows: rows.append([rec]); continue
        prev=rows[-1]; med=sorted(x[3] for x in prev)[len(prev)//2]
        if abs(rec[2]-sum(x[2] for x in prev)/len(prev))<=med*row_tolerance: prev.append(rec)
        else: rows.append([rec])
    out=[]
    for row in rows:
        row.sort(key=lambda x:x[1],reverse=(direction=="rtl")); out.extend(x[0] for x in row)
    return out

def infer_section_candidates(headings,toc_entries):
    out=[]
    for h in headings:
        raw=h.get("text") or ""; norm=normalize_for_comparison(raw); ranked=[]
        for entry in toc_entries:
            title=normalize_for_comparison(entry.get("title",""))
            if not title: continue
            score=.62*SequenceMatcher(None,norm,title,autojunk=False).ratio()
            if h.get("role") in {"heading","title","decorative_title"}: score+=.18
            if h.get("near_page_top"): score+=.08
            if h.get("same_page_number"): score+=.12
            ranked.append((score,entry))
        ranked.sort(key=lambda x:x[0],reverse=True)
        out.append({"heading":raw,"candidate":ranked[0][1] if ranked else None,"weight":round(ranked[0][0],4) if ranked else 0,"status":"candidate_pending_human_review"})
    return out
