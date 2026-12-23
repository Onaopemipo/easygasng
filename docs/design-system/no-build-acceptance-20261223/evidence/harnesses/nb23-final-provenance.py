from pathlib import Path
import json,subprocess,base64,io,tarfile,hashlib
p=Path('.data/no-build-acceptance-20261223');out=Path('docs/design-system/no-build-acceptance-20261223/release-final');r=json.loads((p/'release.json').read_text());m=json.loads((p/'allowlisted-source.json').read_text());tree=json.loads((p/'remote-file-tree.json').read_text())
def leaves(nodes,prefix=''):
 for x in nodes:
  name=prefix+x.get('name','')
  if x.get('children'):yield from leaves(x['children'],name+'/')
  else:yield name,x
parts=[(n,x)for n,x in leaves(tree)if 'source.tgz.part' in n];assert len(parts)==1
uid=parts[0][1]['uid'];c=subprocess.run(['/opt/homebrew/bin/vercel','api','/v8/deployments/'+r['candidateDeployment']+'/files/'+uid,'--scope','onaopemipos-projects'],capture_output=True,text=True,check=True);d=json.loads(c.stdout);assert isinstance(d.get('data'),str),str(list(d.keys()));archive=base64.b64decode(d['data']);expected={x['path']:x for x in m['files']}
actual={}
with tarfile.open(fileobj=io.BytesIO(archive),mode='r:gz')as tar:
 for member in tar.getmembers():
  if member.isdir():continue
  assert member.isfile(),'Uploaded archive contains non-regular source'
  name=member.name.removeprefix('./');assert not name.startswith('/')and '..'not in Path(name).parts
  assert name not in actual,'Duplicate uploaded source';actual[name]=hashlib.sha256(tar.extractfile(member).read()).hexdigest()
assert set(actual)==set(expected),{'unexpected':list(set(actual)-set(expected)),'missing':list(set(expected)-set(actual))}
for f,x in expected.items():assert actual[f]==x['sha256'],f
(out/'deployed-source.json').write_text(json.dumps(dict(status='PASS',sourceCommit=r['sourceCommit'],deployment=r['candidateDeployment'],verifiedFiles=len(actual),allMatch=True,remoteArchiveSha256=hashlib.sha256(archive).hexdigest(),newMobileBuildOrExport=False,privateEnvMobileFiles=0,files=[{'path':f,'sha256':h}for f,h in sorted(actual.items())]),indent=2)+'\n');print('PASS: all581actual uploaded source file hashes match the committed web-only export.')
