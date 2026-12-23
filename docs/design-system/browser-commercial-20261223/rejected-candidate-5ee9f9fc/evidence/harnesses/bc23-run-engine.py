import subprocess,sys,os
engine=sys.argv[1];names=sys.argv[2:]or['navigation','commercial','theme-accepted','interactions','responsive','staff-widgets','error-states'];codes=[]
for name in names:
 path=f'/private/tmp/bc23-final-candidate-{name}-{engine}.txt'
 with open(path,'w')as output:
  code=subprocess.run(['node','--import','tsx',f'docs/design-system/browser-commercial-20261223/{name}.mjs',engine],stdout=output,stderr=subprocess.STDOUT,env={**os.environ,'BC23_TARGET':'candidate','PLAYWRIGHT_BROWSERS_PATH':'/private/tmp/easygas-browser-engines-20261224'}).returncode
 codes.append(code);print(name,engine,code,flush=True)
raise SystemExit(1 if any(codes)else 0)
