from pathlib import Path
import subprocess,json,tempfile,hashlib,shutil
private=Path('.data/no-build-acceptance-20261223');out=Path('docs/design-system/no-build-acceptance-20261223/release-final');source=subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip();old=json.loads((private/'release.json').read_text());files=[x['path'] for x in json.loads((Path('docs/design-system/no-build-acceptance-20261223/release/source-export.json')).read_text())['files']];files.append('apps/web/app/dashboard-acceptance.css');assert len(set(files))==581
root=Path(tempfile.mkdtemp(prefix='easygas-nb23-web-'));records=[]
for f in files:
 assert not any(x in Path(f).parts for x in ['.data','.git','node_modules','prototypes']) and not f.startswith(('apps/mobile/','tests/','docs/','scripts/')) and not any(x.startswith('.env') for x in Path(f).parts)
 data=subprocess.check_output(['git','show',source+':'+f]);p=root/f;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data);records.append(dict(path=f,sha256=hashlib.sha256(data).hexdigest(),sha1=hashlib.sha1(data).hexdigest(),size=len(data)))
(root/'.vercel').mkdir();shutil.copy('.vercel/project.json',root/'.vercel/project.json')
(private/'allowlisted-source.json').write_text(json.dumps(dict(sourceCommit=source,root=str(root),files=records),indent=2)+'\n')
(out/'source-export.json').write_text(json.dumps(dict(status='PASS',sourceCommit=source,verifiedFiles=581,privateEnvMobileFiles=0,newMobileBuildOrExport=False,files=[dict(path=x['path'],sha256=x['sha256'])for x in records]),indent=2)+'\n')
r=subprocess.run(['/opt/homebrew/bin/vercel','deploy','--dry','--json','--scope','onaopemipos-projects'],cwd=root,capture_output=True,text=True);(private/'dry-upload.json').write_text(r.stdout);(private/'dry-upload-stderr.txt').write_text(r.stderr);assert r.returncode==0
print(json.dumps(dict(source=source,root=str(root),dryKeys=list(json.loads(r.stdout).keys()))))
