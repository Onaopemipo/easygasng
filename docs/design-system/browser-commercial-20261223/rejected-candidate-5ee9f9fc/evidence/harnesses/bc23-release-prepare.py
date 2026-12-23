from pathlib import Path
import subprocess,json,tempfile,hashlib,shutil
private=Path('.data/browser-commercial-20261223');out=Path('docs/design-system/browser-commercial-20261223/release');out.mkdir(exist_ok=True)
source=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip();prior=json.loads(Path('docs/design-system/no-build-acceptance-20261223/release-final/source-export.json').read_text());files=[x['path']for x in prior['files']]+['apps/web/app/browser-accessibility.css'];assert len(set(files))==582
root=Path(tempfile.mkdtemp(prefix='easygas-bc23-web-'));records=[]
for f in files:
 assert not any(x in Path(f).parts for x in ['.data','.git','node_modules','prototypes'])and not f.startswith(('apps/mobile/','tests/','docs/','scripts/'))and not any(x.startswith('.env')for x in Path(f).parts)
 data=subprocess.check_output(['git','show',source+':'+f]);p=root/f;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);records.append(dict(path=f,sha256=hashlib.sha256(data).hexdigest(),sha1=hashlib.sha1(data).hexdigest(),size=len(data)))
(root/'.vercel').mkdir();shutil.copy('.vercel/project.json',root/'.vercel/project.json');(private/'allowlisted-source.json').write_text(json.dumps(dict(sourceCommit=source,root=str(root),files=records),indent=2)+'\n')
(out/'source-export.json').write_text(json.dumps(dict(status='PASS',sourceCommit=source,verifiedFiles=582,privateEnvMobileFiles=0,newMobileBuildOrExport=False,files=[dict(path=x['path'],sha256=x['sha256'])for x in records]),indent=2)+'\n')
r=subprocess.run(['/opt/homebrew/bin/vercel','deploy','--dry','--json','--scope','onaopemipos-projects'],cwd=root,capture_output=True,text=True);(private/'dry-upload.json').write_text(r.stdout);(private/'dry-upload-stderr.txt').write_text(r.stderr);assert r.returncode==0
raw=json.loads(r.stdout);expected={x['path']:x for x in records};assert raw['fileCount']==582 and set(expected)=={x['path']for x in raw['files']}
for x in raw['files']:assert x['sha']==expected[x['path']]['sha1']and x['size']==expected[x['path']]['size']
(out/'dry-upload-proof.json').write_text(json.dumps(dict(status='PASS',sourceCommit=source,files=582,sha1AndSizeMatch=True,privateEnvMobileFiles=0),indent=2)+'\n')
release=dict(sourceCommit=source,stableUrl='https://easygas-client-demo.vercel.app',rollbackDeployment='dpl_Fz4Tc4RSG2SW3jQhWv3k91tLfsww',status='CANDIDATE_PENDING');(private/'release.json').write_text(json.dumps(release,indent=2)+'\n')
r=subprocess.run(['/opt/homebrew/bin/vercel','deploy','--archive=tgz','--prod','--skip-domain','--yes','--no-wait','--scope','onaopemipos-projects','--meta','browserCommercialSource='+source],cwd=root,capture_output=True,text=True);(private/'candidate-create.txt').write_text(r.stdout+r.stderr);assert r.returncode==0,r.stderr
candidate=json.JSONDecoder().raw_decode(r.stdout[r.stdout.index('{'):])[0]['deployment'];release.update(candidateUrl=candidate['url'],candidateDeployment=candidate['id']);(private/'release.json').write_text(json.dumps(release,indent=2)+'\n');print(json.dumps(release))
