from pathlib import Path
import subprocess,json,hashlib,gzip,shutil,datetime
phase=Path('docs/design-system/browser-commercial-20261223');run=phase/'fresh-3f42529f';private=Path('.data/browser-commercial-20261223');source='3f42529faf05f87b286f7d86fbadedc945a9e139';r=json.loads((private/'release.json').read_text());assert r['sourceCommit']==source
helpers=['bc23-release-prepare.py','bc23-candidate-gate.py','bc23-provenance.py','bc23-ci-record.py','bc23-watch-3f-ci.py','bc23-run-fresh-engine.py','bc23-run-fresh-webkit-keyboard.py','bc23-run-fresh-chromium-ready.py','bc23-queue-fresh-visual.py','bc23-fulltext-after-visual.py','bc23-run-live-engine.py']
for name in helpers:
 dest=run/'evidence/harnesses'/name;dest.parent.mkdir(exist_ok=True);shutil.copy(Path('/private/tmp')/name,dest)
for directory in phase.rglob('__pycache__'):
 for file in directory.glob('*.pyc'):file.unlink()
 if not list(directory.iterdir()):directory.rmdir()
subprocess.run(['python3',str(phase/'classify-artifacts.py')],check=True)
paths=['apps','packages','database','scripts','tests','.github','package.json','package-lock.json','tsconfig.json','vercel.json'];assert not subprocess.check_output(['git','diff','--name-only',source,'--',*paths]).strip();registration=json.loads((run/'run-registration.json').read_text());assert hashlib.sha256(Path(registration['oldVerifier']).read_bytes()).hexdigest()==registration['oldVerifierSha256']
(run/'evidence/publication-source-equivalence.json').write_text(json.dumps(dict(status='PASS',greenCiSource=source,sourceInputsUnchanged=paths,originalProvenanceVerifierUnchanged=True,originalVerifierSha256=registration['oldVerifierSha256'],publicationScope='Documentation and executed QA evidence only',newMobileBuildExportOTAInstall=False),indent=2)+'\n')
index=phase/'artifact-index.json';files=[]
for file in sorted(phase.rglob('*')):
 if not file.is_file()or file==index:continue
 assert '__pycache__'not in file.parts and file.suffix!='.pyc';data=file.read_bytes();files.append(dict(path=str(file),bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),category='historical_not_final_acceptance'if any('rejected'in part or'foundation-'in part for part in file.parts)else'progress_not_acceptance'if file.name.endswith('-progress.json')or file.name=='final-ci-progress.json'else'fresh_final_source'if file.is_relative_to(run)else'phase_record_use_strict_verifier_for_acceptance'))
index.write_text(json.dumps(dict(status='INDEXED',sourceCommit=source,ciRun=r['ciRun'],indexedFiles=len(files),totalBytes=sum(f['bytes']for f in files),selfExcluded=True,records=files,acceptanceAuthority=str(run/'verify-fresh.py'),olderEvidenceReusedOrRelabelled=False),indent=2)+'\n')
secrets={a['password']for a in json.loads((private/'qa-credentials.json').read_text())['accounts']}
for file in private.glob('*candidate-browser-auth.json'):secrets.update(c['value']for c in json.loads(file.read_text())['cookies'])
for record in files:
 data=Path(record['path']).read_bytes();assert hashlib.sha256(data).hexdigest()==record['sha256']
 if record['path'].endswith('.gz'):data+=gzip.decompress(data)
 for secret in secrets:assert secret.encode()not in data,'Known private value found in '+record['path']
print(json.dumps(dict(status='PASS',indexedFiles=len(files),bytes=sum(f['bytes']for f in files),knownPrivateValuesScanned=len(secrets),sourceCommit=source,newMobileBuildExportOTAInstall=False)))
