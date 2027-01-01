from __future__ import annotations
from pathlib import Path
from typing import Callable,Any
import json,os,tempfile,hashlib
from .quality import QualityConfig,assess_line,text_damage_signals

def sha256_file(path):
    h=hashlib.sha256()
    with open(path,"rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""): h.update(b)
    return h.hexdigest()

def atomic_json(path,payload):
    target=Path(path); target.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix=target.name+".",suffix=".tmp",dir=target.parent)
    try:
        with os.fdopen(fd,"w",encoding="utf-8") as f:
            json.dump(payload,f,ensure_ascii=False,indent=2); f.flush(); os.fsync(f.fileno())
        os.replace(tmp,target)
    except Exception:
        try: os.unlink(tmp)
        except FileNotFoundError: pass
        raise

def select_ocr_targets(line_blocks,config=QualityConfig()):
    selected=[]
    for block in line_blocks:
        sig=text_damage_signals(block.get("raw_text",""),config); flags=list(sig["flags"])
        conf=block.get("confidence")
        if conf is not None and conf<config.min_confidence: flags.append("low_confidence")
        if not (block.get("raw_text") or "").strip(): flags.append("empty_text_layer")
        if flags: selected.append({**block,"ocr_required":True,"quality_flags":sorted(set(flags)),"quality_score":sig["score"],"review_status":"pending"})
    return selected

def make_review_queue(pages,config=QualityConfig()):
    queue=[]
    for page in pages:
        existing=page.get("existing_neon",{})
        for line in page.get("ocr_candidates",{}).get("lines",[]):
            line_text=line.get("existing_text")
            q=assess_line(f"{page.get('page_number')}:{line.get('line_index')}",line_text if line_text is not None else existing.get("normalized_text",""),line.get("primary_pg"),line.get("comparison_ketab"),config=config)
            queue.append({"page_number":page.get("page_number"),"line_index":line.get("line_index"),"bbox":line.get("bbox_px_300dpi") or line.get("bbox"),"role_candidate":line.get("role_candidate","unknown"),"existing_raw":line.get("existing_raw",existing.get("raw_text","")),"existing_normalized":line_text if line_text is not None else existing.get("normalized_text",""),"quality_scope":"line" if line_text is not None else "page_inherited","pg_raw":line.get("primary_pg"),"ketab_raw":line.get("comparison_ketab"),"quality":q.__dict__,"review_status":"pending"})
    return sorted(queue,key=lambda x:x["quality"]["priority"],reverse=True)

def crop_line_at_dpi(pdf_path,page_number,bbox_300dpi,output_path,dpi=450):
    import fitz
    doc=fitz.open(pdf_path)
    try:
        page=doc[page_number-1]; scale=72/300
        rect=fitz.Rect(*(float(v)*scale for v in bbox_300dpi))
        pix=page.get_pixmap(matrix=fitz.Matrix(dpi/72,dpi/72),clip=rect,alpha=False); pix.save(str(output_path))
    finally: doc.close()
    return str(output_path)

def run_selected_ocr(crop,pg_runner,ketab_runner):
    pg=pg_runner(str(crop)); ketab=ketab_runner(str(crop))
    return {"pg":{"raw":pg.get("text"),"confidence":pg.get("confidence"),"engine":"pg"},"ketab":{"raw":ketab.get("text"),"confidence":ketab.get("confidence"),"engine":"ketab"},"selection":"human_review_required","approved":False}

def process_selected_lines(pdf_path,selected_lines,output_dir,pg_runner,ketab_runner,config=QualityConfig(),checkpoint_path=None):
    output=[]; completed=set()
    if checkpoint_path and Path(checkpoint_path).exists():
        try:
            output=json.loads(Path(checkpoint_path).read_text(encoding="utf-8")).get("results",[])
            completed={x.get("idempotency_key") for x in output}
        except (ValueError,OSError): output=[]
    target=Path(output_dir); target.mkdir(parents=True,exist_ok=True); source_sha=sha256_file(pdf_path)
    for item in selected_lines:
        key=f"{source_sha}:{item.get('page_number')}:{item.get('line_index')}:pg-ketab:{config.high_dpi}"
        if key in completed: continue
        bbox=item.get("bbox")
        if not bbox: result={**item,"idempotency_key":key,"status":"needs_manual_crop","approved":False}
        else:
            crop=target/f"page-{item['page_number']}-line-{item['line_index']}-dpi-{config.high_dpi}.png"
            crop_line_at_dpi(pdf_path,item["page_number"],bbox,crop,config.high_dpi)
            result={**item,"crop_path":str(crop),"candidates":run_selected_ocr(crop,pg_runner,ketab_runner),"idempotency_key":key,"status":"draft_pending_human_review","approved":False}
        output.append(result)
        if checkpoint_path: atomic_json(checkpoint_path,{"source_sha256":source_sha,"status":"draft_pending_human_review","results":output,"database_write":False})
    return output

def save_draft_checkpoint(path,source_sha,pipeline_version,queue):
    atomic_json(path,{"source_sha256":source_sha,"pipeline_version":pipeline_version,"status":"draft_pending_human_review","review_queue":queue,"database_write":False,"approved":False,"published":False})
