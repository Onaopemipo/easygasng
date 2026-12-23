from pathlib import Path
import json,hashlib,gzip,subprocess,re,sys
phase=Path('docs/design-system/browser-commercial-20261223');private=Path('.data/browser-commercial-20261223');release=json.loads((private/'release.json').read_text());source=release['sourceCommit'];deployment=release['candidateDeployment'];mode=sys.argv[1]if len(sys.argv)>1 else'candidate';assert mode in ['candidate','final']
def load(p):return json.loads(Path(p).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
foundation=load(phase/'foundation-efcab74d/identity.json');foundationSource=foundation['sourceCommit'];foundationDeployment=foundation['candidateDeployment'];assert foundationSource=='efcab74d0726f1c9d844a75fa63a65dd839ed7d5'
def clean(c):
 assert c['invalidated'];me=c.get('me',c.get('meAfter'));assert me==401
 assert c.get('logout')==200 or any(a.get('logout')==200 for a in c.get('attempts',[]))
suites=[('navigation',28,7,'navigation.mjs'),('commercial',30,1,'commercial.mjs'),('theme-proof',36,1,'theme-proof.mjs'),('interactions-read',7,2,'interactions-read.mjs'),('responsive',12,2,'responsive.mjs'),('staff',12,3,'staff-widgets.mjs'),('error-states',4,2,'error-states.mjs')];records=[];ids=set();sessions=0
for engine in ['chromium','firefox','webkit']:
 for name,count,actors,harness in suites:
  actualName='responsive-settled'if name=='responsive'and engine=='chromium'else name;actualHarness='responsive-settled.mjs'if actualName=='responsive-settled'else harness;path=phase/'candidate'/('staff/'+engine+'/candidate-date-browser-corrected.json'if name=='staff'else actualName+'-'+engine+'.json');d=load(path);assert d['status']=='PASS'and d['total']==d['passed']==count
  assert d.get('sourceCommit',d.get('webSource'))==foundationSource and d['deployment']==foundationDeployment
  assert len(d['results'])==count and all(r['status']=='PASS'for r in d['results']);assert d['harnessSha256']==sha((phase/actualHarness).read_bytes())
  cleanup=d['cleanup']if isinstance(d['cleanup'],list)else[d['cleanup']];assert len(cleanup)==actors
  for c in cleanup:clean(c)
  sessions+=actors
  for r in d['results']:
   assert r['id']not in ids;ids.add(r['id']);assert not r.get('errors')and not r.get('forbiddenWrites',r.get('forbidden',[]))
   if r.get('axe'):assert not r['axe']['violations']
   if name=='navigation':
    assert len(r['contrast'])==3 and all(x['ratio']>=4.5 and x['opacity']==1 and not x['gradient']for x in r['contrast']);f=r['focus'];assert f['focusVisible']and((f['outlineWidth']>=2 and re.search('solid|dashed|dotted|double',f['outline']))or f['boxShadow']!='none')
    if r['width']==390:assert r['mobileEscapeFocusReturn']
    if r['role']in ['driver','technician']:assert r['candidateRestrictionRealResponseStatus']==200
   if name=='theme-proof':
    assert r['heldScripts']>0 and r['before']['theme']==r['config']['expected']==r['after']['theme'];assert r['before']['scheme']==r['config']['expected']
    if r['before']['state']['paintAPI']:assert any(x['name']=='first-contentful-paint'for x in r['before']['state']['paints'])
   if name=='commercial':assert r['snapshot']['path']==r['route']and r['content']and r['apiResponses']
   if name=='responsive':
    if r['role']=='commercial':assert r['quickActionText']and all(not x['outside']for x in r['quickActionText'])
    if r['role']=='anonymous':assert r['noDocumentReload']
   if name=='interactions-read'and 'MODAL'in r['id']:assert r['authorisedHistoryReadReady']and not r['historyAxe']['violations']and r['readOnlyPosts']and all(x['authorisedExistingOrderRead']and x.get('realResponseStatus')==200 for x in r['readOnlyPosts'])and r['orderReferenceMatches']and r['keyboardFocusContained']and r['focusReturned']and r['sectionsSelected']==3
   if name=='interactions-read'and 'SEARCH'in r['id']:assert r['realResults']>0 and r['controlledReadFailure']and r['retryPassed']and r['escapeFocusReturn']
   if name=='interactions-read'and 'OWNERSHIP'in r['id']:assert r['ownIdMatches']and r['foreignOrderInvisible']and r['foreignRows']==0
   if name=='staff':
    assert not r['dialogAxe']['violations'];assert r['finalFocus']and r['table']['rows']>0 and r['tableKeyboardPan']['left']>0 and r['lastColumnVisible'];assert all(not x['outside']for x in r['visualLayout']['actions']);assert all(x['ratio']>=4.5 and x['opacity']==1 and not x['gradient']for x in r['actionContrast'])
    if r['role']!='finance':assert not r['nestedDialogAxe']['violations']and r['nestedFocus']and len(r['chartValues'])==30
    if r['role']=='owner':assert r['controlledError']and r['retry']and r['loadingAccessibleStatus']>0
    assert all(x['status']<400 or(x.get('injected')and x['status']==500 and x['path']=='/api/orders')for x in r['requests'])
   if name=='error-states':assert r['serverCsrfDenialVerified']and r['negativeOriginRealResponseStatus']==403 and r['contrast']['ratio']>=4.5
   for x in r.get('apiResponses',[]):
    if x['status']<400:continue
    expected=r.get('role')=='anonymous'and x['path']=='/api/me'and x['status']==401
    controlled=name=='interactions-read'and'SEARCH'in r['id']and x['status']==500 and x['path']in r['injectedReadPaths']
    denied=name=='error-states'and x['status']==403 and x['path']=='/api/'+r['role']+'.restrict'
    assert expected or controlled or denied,(r['id'],x)
  records.append(dict(engine=engine,suite=name,cases=count,path=str(path),sha256=sha(path.read_bytes())))
assert len(ids)==387 and sessions==54
# Exact application bridge: only the reviewed, scoped order-controls append follows the foundation.
css='apps/web/app/browser-accessibility.css'
oldCss=subprocess.check_output(['git','show',foundationSource+':'+css]);newCss=Path(css).read_bytes();append=(phase/'foundation-efcab74d/order-controls-append.css').read_bytes();assert newCss==oldCss+append and append
assert subprocess.check_output(['git','diff','--name-only',foundationSource,source,'--','apps','packages','database','.github']).decode().splitlines()==[css]
assert set(subprocess.check_output(['git','diff','--name-only',foundationSource,source,'--','scripts','tests']).decode().splitlines())=={'scripts/lib/reviewed-browser-commercial-20261223-source.mjs','tests/browser-commercial-source.test.ts','tests/public-chrome.test.ts'}
manifest=load(phase/'source-changes.json');assert len(manifest['files'])==7
for f,e in manifest['files'].items():assert sha(Path(f).read_bytes())==e['after']
fci=load(phase/'foundation-efcab74d/release/ci-51301807935.json');assert fci['status']=='REJECTED'and fci['sourceCommit']==foundationSource and fci['totals']==dict(tests=1829,passed=1827,failed=2,skipped=0,cancelled=0);assert not fci['fullCiAccepted']
fremote=load(phase/'foundation-efcab74d/release/deployed-source.json');assert fremote['status']=='PASS'and fremote['sourceCommit']==foundationSource and fremote['deployment']==foundationDeployment and fremote['verifiedFiles']==len(fremote['files'])==582
for f in fremote['files']:assert sha(subprocess.check_output(['git','show',foundationSource+':'+f['path']]))==f['sha256']
finalCases=0
for engine in ['chromium','firefox','webkit']:
 p=phase/'candidate'/('order-controls-'+engine+'.json');d=load(p);assert d['status']=='PASS'and d['total']==d['passed']==len(d['results'])==12 and d['sourceCommit']==source and d['deployment']==deployment;assert d['harnessSha256']==sha((phase/'order-controls.mjs').read_bytes());clean(d['cleanup'])
 assert {(r['width'],r['theme'],r['browserTextScale'])for r in d['results']}=={(w,t,z)for w in [320,390,1440]for t in ['light','dark']for z in [1,2]}
 for r in d['results']:
  assert r['status']=='PASS'and r['realOwnedOrder']and r['overviewWholeWord']and r['keyboardFocusContained']and r['focusReturned']and r['sectionsSelected']==3 and r['authorisedHistoryReadReady'];assert not r['errors']and not r['forbiddenWrites']and all(x['status']<400 for x in r['apiResponses']);assert not r['axe']['violations']and not r['historyAxe']['violations'];assert len(r['filters'])==4 and len(r['tabs'])==3 and all(not x['outside']for x in r['filters']+r['tabs']);assert all(x['selected']and x['contrast']['ratio']>=4.5 for x in r['filterStates']);assert r['opacity']['opacity']==1
  if r.get('screenshot'):assert sha(Path(r['screenshot']['path']).read_bytes())==r['screenshot']['sha256']
 finalCases+=12;sessions+=1;records.append(dict(engine=engine,suite='final-order-controls',cases=12,path=str(p),sha256=sha(p.read_bytes())))
assert finalCases==36 and sessions==57
finalMenuCases=0;menuLinkStates=0
for engine in ['chromium','firefox','webkit']:
 p=phase/'candidate'/('menu-states-final-'+engine+'.json');d=load(p);assert d['status']=='PASS'and d['total']==d['passed']==len(d['results'])==28 and d['sourceCommit']==source and d['deployment']==deployment;assert d['harnessSha256']==sha((phase/'menu-states-final.mjs').read_bytes());assert len(d['cleanup'])==7
 for c in d['cleanup']:clean(c)
 assert {(r['role'],r['width'],r['theme'])for r in d['results']}=={(role,w,t)for role in ['commercial','customer','owner','manager','finance','driver','technician']for w in [390,1440]for t in ['light','dark']}
 for r in d['results']:
  assert r['status']=='PASS'and not r['errors']and not r['forbiddenWrites']and not r['axe']['violations'];assert all(x['status']<400 for x in r['apiResponses']);assert r['menuStates']and r['navigationAuthority']['status']=='PASS'
  if r['role']=='driver':assert r['driverSingleDestinationVerified']and r['navigationAuthority']['allowedIds']==['deliveries']and[r['menuStates'][0]['path']]==['/admin/deliveries']
  else:assert any(not x['active']for x in r['menuStates'])
  if r['width']==390:assert r['mobileEscapeFocusReturn']
  if r['role']in ['driver','technician']:assert r['candidateRestrictionRealResponseStatus']==200
  for link in r['menuStates']:
   assert len(link['contrast'])==3 and {x['state']for x in link['contrast']}=={'rest','hover','focus'};assert all(x['opacity']==1 and not x['gradient']and x['ratio']>=4.5 for x in link['contrast']);assert link['focus']['focusVisible']and(link['focus']['outlineWidth']>0 or link['focus']['boxShadow']!='none');menuLinkStates+=3
 finalMenuCases+=28;sessions+=7;records.append(dict(engine=engine,suite='final-all-menu-states',cases=28,path=str(p),sha256=sha(p.read_bytes())))
assert finalMenuCases==84 and sessions==78
visual=load(phase/'candidate/final-visual.json');assert visual['status']=='PASS'and visual['total']==len(visual['results'])==4 and visual['sourceCommit']==source and visual['deployment']==deployment;assert visual['harnessSha256']==sha((phase/'final-visual.mjs').read_bytes());clean(visual['cleanup']);sessions+=1;assert sessions==79
for r in visual['results']:
 assert r['status']=='PASS'and not r['errors']and not r['forbiddenWrites']and all(x['status']<400 for x in r['apiResponses']);assert sha(Path(r['screenshot']['path']).read_bytes())==r['screenshot']['sha256']
 if r.get('menu'):assert r['hoverContrast']['ratio']>=4.5 and r['hoverContrast']['opacity']==1
 else:assert all(not x['outside']for x in r['filterText'])
imageChecks=0
def verifyImages(value):
 global imageChecks
 if isinstance(value,dict):
  f=value.get('path',value.get('file'))
  if isinstance(f,str)and f.lower().endswith(('.png','.jpg','.jpeg','.webp'))and'sha256'in value:assert sha(Path(f).read_bytes())==value['sha256'];imageChecks+=1
  for child in value.values():verifyImages(child)
 elif isinstance(value,list):
  for child in value:verifyImages(child)
for record in records:verifyImages(load(record['path']))
verifyImages(visual)
ci=load(phase/'release'/('ci-'+str(release['ciRun'])+'.json'));assert ci['status']=='PASS'and ci['sourceCommit']==source and ci['fullCiAccepted']and ci['conclusion']=='success';assert ci['allJobs']==len(ci['jobs'])==17 and all(j['conclusion']=='success'for j in ci['jobs']);assert ci['totals']==dict(tests=1829,passed=1829,failed=0,skipped=0,cancelled=0)and ci['mobileExportSkipped']and not ci['newMobileBuildOrExport'];assert {int(re.search(r'\d+',j['name']).group())for j in ci['jobs']if j['name']!='native'}==set(range(1,17))
for j in ci['jobs']:
 p=Path(j['log']);compressed=p.read_bytes();assert sha(compressed)==j['compressedSha256'];assert sha(gzip.decompress(compressed))==j['rawSha256']
remote=load(phase/'release/deployed-source.json');assert remote['status']=='PASS'and remote['sourceCommit']==source and remote['deployment']==deployment and remote['verifiedFiles']==len(remote['files'])==582
for f in remote['files']:assert sha(Path(f['path']).read_bytes())==f['sha256']
assert not subprocess.check_output(['git','diff','--name-only',source,'--','apps','packages','database','scripts','tests','.github']).strip()
assert not subprocess.check_output(['git','ls-files','--others','--exclude-standard','--','apps','packages','database','scripts','tests','.github']).strip()
for file in ['candidate-hosted.json','candidate-identity.json','dry-upload-proof.json']:
 d=load(phase/'release'/file);assert d['status']=='PASS'and d['sourceCommit']==source
pres=load(phase/'evidence/preservation.json');assert pres['status']=='PASS'and pres['sourceCommit']==source and pres['businessPins']==347 and pres['originalParentAssertionsRetained']==pres['originalParentAssertions']==17 and pres['unchangedOtherRequirementsAndGates']==18
assert not list((private/'owned-sessions').glob('*.json')),'Owned QA cleanup receipts remain active'
stableCases=0
if mode=='final':
 stable=load(phase/'release/stable-deployment.json');assert stable['status']=='PASS'and stable['deployment']==deployment and stable['sourceCommit']==source and stable['readyState']=='READY'
 for e in ['chromium','firefox','webkit']:
  p=phase/'stable'/('stable-smoke-'+e+'.json');d=load(p);assert d['status']=='PASS'and d['total']==d['passed']==len(d['results'])==12 and d['sourceCommit']==source and d['deployment']==deployment and len(d['cleanup'])==3
  for c in d['cleanup']:clean(c)
  for r in d['results']:assert r['status']=='PASS'and not r.get('candidateRestrictionCanonicalOrigin')and not r['errors']and not r['forbiddenWrites']and not r['axe']['violations']
  stableCases+=12
 d=load(phase/'release/stable-hosted.json');assert d['status']=='PASS'and d['sourceCommit']==source
secrets={a['password']for a in load(private/'qa-credentials.json')['accounts']}
for p in private.glob('*candidate-browser-auth.json'):
 secrets.update(c['value']for c in load(p)['cookies'])
for p in phase.rglob('*'):
 if not p.is_file():continue
 data=p.read_bytes()
 if p.suffix=='.gz':data+=gzip.decompress(data)
 for secret in secrets:assert secret.encode()not in data,'Sensitive QA value detected in '+str(p)
summary=dict(status='PASS',mode=mode,sourceCommit=source,ciRun=release['ciRun'],candidateDeployment=deployment,foundationSource=foundationSource,foundationCases=387,foundationFullCi='REJECTED; original two audit failures retained, final source must pass all17 jobs',finalChangedSurfaceCases=finalCases,finalMenuCases=finalMenuCases,menuLinkStateMeasurements=menuLinkStates,candidateCases=507,supplementalVisualViews=4,verifiedReferencedImages=imageChecks,ownedAcceptedCandidateSessions=79,historicalAttemptSessionsCountedSeparately=True,stableCases=stableCases,webTests=1829,ciJobs=17,uploadedFiles=582,businessPins=347,previousAssertionsRetained=17,unchangedOtherRequirementsAndGates=18,newMobileBuildExportOTAInstall=False,knownPrivateValuesScanned=len(secrets),records=records,operationalProductionDecision='NO-GO unchanged; native/physical/provider and database capacity holds retained')
print(json.dumps(summary))
