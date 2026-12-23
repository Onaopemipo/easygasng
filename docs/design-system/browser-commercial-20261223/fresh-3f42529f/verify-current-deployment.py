from pathlib import Path
import subprocess,json,datetime
phase=Path('docs/design-system/browser-commercial-20261223');run=phase/'fresh-3f42529f';r=json.loads(Path('.data/browser-commercial-20261223/release.json').read_text());source='3f42529faf05f87b286f7d86fbadedc945a9e139';assert r['sourceCommit']==source
p=subprocess.run(['/opt/homebrew/bin/vercel','inspect',r['stableUrl'],'--scope','onaopemipos-projects','--format','json'],capture_output=True,text=True,check=True);d=json.loads(p.stdout[p.stdout.index('{'):]);assert d['id']==r['candidateDeployment'] and d['readyState']=='READY'
p=subprocess.run(['/opt/homebrew/bin/vercel','api','/v13/deployments/'+d['id'],'--scope','onaopemipos-projects'],capture_output=True,text=True,check=True);meta=json.loads(p.stdout);assert meta['meta']['browserCommercialSource']==source
result=dict(status='PASS',url=r['stableUrl'],deployment=d['id'],readyState=d['readyState'],sourceCommit=source,ciRun=r['ciRun'],verifiedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),readOnly=True,newMobileBuildExportOTAInstall=False)
(run/'evidence/current-deployment.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
