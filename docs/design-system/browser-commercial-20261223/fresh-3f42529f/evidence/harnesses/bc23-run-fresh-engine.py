from pathlib import Path
import subprocess,sys,os,json,datetime,hashlib
engine=sys.argv[1];assert engine in ['chromium','firefox','webkit'];phase=Path('docs/design-system/browser-commercial-20261223/fresh-3f42529f');journal=[];source='3f42529faf05f87b286f7d86fbadedc945a9e139'
for name in ['order-controls','navigation','commercial','theme-proof','interactions-read','responsive-settled','staff-widgets','error-states','menu-states-final']:
 script=phase/(name+'.mjs');log=phase/'evidence'/('raw-'+name+'-'+engine+'.txt');assert not log.exists(),'Fresh run must not overwrite a previous attempt';entry=dict(suite=name,engine=engine,sourceCommit=source,startedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),harnessSha256=hashlib.sha256(script.read_bytes()).hexdigest(),commonHarnessSha256=hashlib.sha256((phase/'browser-common.mjs').read_bytes()).hexdigest(),rawLog=str(log),status='RUNNING');journal.append(entry);path=phase/'evidence'/('execution-journal-'+engine+'.json');path.write_text(json.dumps(journal,indent=2)+'\n');env={**os.environ,'BC23_TARGET':'candidate','PLAYWRIGHT_BROWSERS_PATH':'/private/tmp/easygas-browser-engines-20261224'}
 if engine=='webkit'and name=='theme-proof':env['PW_TEST_SCREENSHOT_NO_FONTS_READY']='1'
 with log.open('w')as output:r=subprocess.run(['node','--import','tsx',str(script),engine],stdout=output,stderr=subprocess.STDOUT,env=env)
 entry.update(exitCode=r.returncode,status='PASS_PROCESS'if r.returncode==0 else'FAIL_PROCESS',finishedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),rawLogSha256=hashlib.sha256(log.read_bytes()).hexdigest());path.write_text(json.dumps(journal,indent=2)+'\n');print(json.dumps({k:entry[k]for k in ['suite','engine','status','exitCode']}),flush=True)
 if r.returncode:raise SystemExit(r.returncode)
