from pathlib import Path
import json,hashlib,shutil
phase=Path('docs/design-system/no-build-acceptance-20261223');e=phase/'evidence'
for name,target in [('nb23-final-stable-dashboard.txt','final-stable-dashboard.txt'),('nb23-final-stable-hosted.txt','final-stable-hosted.txt'),('nb23-final-candidate-dashboard-targeted.txt','final-candidate-dashboard.txt'),('nb23-final-candidate-hosted.txt','final-candidate-hosted.txt')]:
 p=Path('/private/tmp')/name
 if p.exists():shutil.copy(p,e/target)
for name in ['nb23-finalize.py','nb23-final-preservation.mjs','nb23-final-promote.py','nb23-final-harnesses.py','nb23-final-candidate-dashboard.mjs','nb23-final-stable-dashboard.mjs','nb23-final-candidate-paint.mjs','nb23-final-paint-analysis.mjs','nb23-final-ci-record.py','nb23-final-provenance.py','nb23-final-verify-hosted.mjs','nb23-index-artifacts.py']:
 shutil.copy(Path('/private/tmp')/name,e/'harnesses'/name)
for p in phase.rglob('*-progress.json'):p.unlink()
files=[]
for p in sorted(phase.rglob('*')):
 if not p.is_file():continue
 assert not p.is_symlink()
 if p.name in ['artifact-index.json','final-verification.json','final-verification.txt']:continue
 assert p.suffix not in ['.apk','.ipa','.aab','.xcarchive'],p
 b=p.read_bytes();files.append(dict(path=str(p),size=len(b),sha256=hashlib.sha256(b).hexdigest()))
(e/'artifact-index.json').write_text(json.dumps(dict(status='PASS',sourceCommit=json.loads((phase/'plan.json').read_text())['ciSourceCommit'],files=files,totalFiles=len(files),bytes=sum(f['size']for f in files),excludedSelfAndVerificationOutput=True,newMobileBuildOrExport=False),indent=2)+'\n');print('Indexed',len(files),'executed/report/source-proof artifacts.')
