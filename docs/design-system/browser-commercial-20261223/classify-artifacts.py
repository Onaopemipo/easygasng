from pathlib import Path
import json,hashlib
phase=Path('docs/design-system/browser-commercial-20261223');target=phase/'evidence/record-classification.json';records=[]
for file in sorted(phase.rglob('*.json')):
 if file in [target,phase/'artifact-index.json']or file.name.endswith('-progress.json'):continue
 d=json.loads(file.read_text());status=d.get('status','UNCLASSIFIED')if isinstance(d,dict)else'RECORD_LIST'
 if file.parts[-2]=='candidate'and file.name.startswith('interactions-')and not file.name.startswith('interactions-read-'):classification='SUPERSEDED_QA_ORACLE_NOT_ACCEPTED'
 elif file.name in ['theme-accepted-chromium.json','theme-accepted-firefox.json','theme-accepted-webkit.json','theme-chromium.json','theme-firefox.json','theme-webkit.json','responsive-chromium.json']:classification='SUPERSEDED_QA_ORACLE_NOT_ACCEPTED'
 elif 'rejected'in str(file)or status in ['FAIL','REJECTED']:classification='RETAINED_FAILURE_OR_SUPERSEDED'
 elif file.name=='visual-controls-preview.json':classification='LOCAL_PREVIEW_NO_DEPLOYMENT_CREDIT'
 elif file.name=='visual-review.json':classification='VISUAL_FINDING_FILTER_TAB_DEFECTS_FIXED_LATER'
 elif file.name=='pending-release.json':classification='HISTORICAL_PRE_PROMOTION_CHECKPOINT'
 else:classification='RECORD_ONLY_USE_STRICT_VERIFIER_FOR_ACCEPTANCE'
 records.append(dict(path=str(file),status=status,classification=classification,sha256=hashlib.sha256(file.read_bytes()).hexdigest()))
target.write_text(json.dumps(dict(status='CLASSIFIED',records=records,acceptanceAuthority='fresh-3f42529f/verify-fresh.py candidate/final validates only the registered final-source run. The original verify-evidence.py is retained byte-identical for provenance. Historical PASS records and previews are not final release acceptance.',transientModalCaptures=['candidate/commercial-modal-'+e+'.png'for e in ['chromium','firefox','webkit']],transientModalVisualCredit=0),indent=2)+'\n');print('Classified',len(records),'records; failed/superseded attempts retained.')
