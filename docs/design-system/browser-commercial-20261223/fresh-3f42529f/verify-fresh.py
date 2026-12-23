"""Accept only newly executed3f42529f records. Older verifiers/results are never rewritten or credited."""
from pathlib import Path
import json,hashlib,gzip,subprocess,re,sys,datetime,ast
phase=Path('docs/design-system/browser-commercial-20261223');run=phase/'fresh-3f42529f';private=Path('.data/browser-commercial-20261223');SOURCE='3f42529faf05f87b286f7d86fbadedc945a9e139';RUN_ID='BC23-FRESH-3F42529F';CI=51316515194;mode=sys.argv[1]if len(sys.argv)>1 else'candidate';assert mode in ['candidate','final']
def load(p):return json.loads(Path(p).read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def moment(t):return datetime.datetime.fromisoformat(t.replace('Z','+00:00'))
registration=load(run/'run-registration.json');assert registration['sourceCommit']==SOURCE and registration['runId']==RUN_ID and registration['olderResultsReusedOrRelabelled']is False;assert sha(Path(registration['oldVerifier']).read_bytes())==registration['oldVerifierSha256'],'Original provenance verifier must remain intact';since=moment(registration['createdAt']);release=load(private/'release.json');assert release['sourceCommit']==SOURCE and release['ciRun']==CI;deployment=release['candidateDeployment'];common=sha((run/'browser-common.mjs').read_bytes())
def clean(c):
 assert c['invalidated']and c.get('me',c.get('meAfter'))==401;assert c.get('logout')==200 or any(x.get('logout')==200 for x in c.get('attempts',[]))
def fresh(d,harness,expected,total=True):
 assert d.get('sourceCommit',d.get('webSource'))==SOURCE and d['deployment']==deployment and d['base']==release['candidateUrl'];assert d['runId']==RUN_ID and moment(d['runStartedAt'])>=since and d['commonHarnessSha256']==common;assert d['harnessSha256']==sha((run/harness).read_bytes());assert d['status']=='PASS'and d['total']==expected and len(d['results'])==expected
 if total:assert d['passed']==expected
 assert all(r['status']=='PASS'and not r.get('localPreview')for r in d['results'])
records=[];caseIds=set();sessions=0;menuStates=0;images=0
spec=[('order-controls',12,1),('navigation',28,7),('commercial',30,1),('theme-proof',36,1),('interactions-read',7,2),('responsive-settled',12,2),('staff-widgets',12,3),('error-states',4,2),('menu-states-final',28,7)]
for engine in ['chromium','firefox','webkit']:
 journalFile=run/'evidence'/('execution-journal-'+engine+('-keyboard'if engine=='webkit'else'')+'.json');journal=load(journalFile)
 if engine=='chromium':
  retryJournal=load(run/'evidence/execution-journal-chromium-ready.json');assert len(journal)==2 and len(retryJournal)==8;receipt=load(run/'evidence/chromium-landing-retry.json');prior=load(run/receipt['previousAttempt']);assert sha((run/receipt['previousAttempt']).read_bytes())==receipt['previousResultSha256']and prior['status']=='FAIL'and prior['passed']==27 and prior['total']==28 and not receipt['applicationChangedForRetry']
 else:assert len(journal)==9
 for name,count,actors in spec:
  effective='order-controls-keyboard'if name=='order-controls'and engine=='webkit'else'navigation-ready'if name=='navigation'and engine=='chromium'else name;harness=effective+'.mjs';selectedJournal=retryJournal if engine=='chromium'and name!='order-controls'else journal;path=run/'candidate'/('staff/'+engine+'/candidate-date-browser-corrected.json'if name=='staff-widgets'else effective+'-'+engine+'.json');d=load(path);fresh(d,harness,count);entry=next(x for x in selectedJournal if x['suite']==effective);assert entry['sourceCommit']==SOURCE and entry['engine']==engine and entry['status']=='PASS_PROCESS'and entry['exitCode']==0 and moment(entry['startedAt'])>=since and moment(entry['finishedAt'])>=moment(entry['startedAt']);assert moment(entry['startedAt'])<=moment(d['runStartedAt'])<=moment(entry['finishedAt']);assert entry['harnessSha256']==d['harnessSha256']and entry['commonHarnessSha256']==common and sha(Path(entry['rawLog']).read_bytes())==entry['rawLogSha256'];assert Path(entry['rawLog']).is_relative_to(run)
  cleanup=d['cleanup']if isinstance(d['cleanup'],list)else[d['cleanup']];assert len(cleanup)==actors
  for c in cleanup:clean(c)
  sessions+=actors
  for r in d['results']:
   assert r['id']not in caseIds;caseIds.add(r['id']);assert not r.get('errors')and not r.get('forbiddenWrites',r.get('forbidden',[]))
   if r.get('axe'):assert not r['axe']['violations']
   if name=='navigation':
    if engine=='chromium':assert r['landingCanonicalReady']
    assert len(r['contrast'])==3 and all(x['ratio']>=4.5 and x['opacity']==1 and not x['gradient']for x in r['contrast']);assert r['focus']['focusVisible']and(r['focus']['outlineWidth']>0 or r['focus']['boxShadow']!='none')
    if r['width']==390:assert r['mobileEscapeFocusReturn']
    if r['role']in ['driver','technician']:assert r['candidateRestrictionRealResponseStatus']==200
   if name=='commercial':assert r['snapshot']['path']==r['route']and r['content']and r['apiResponses']
   if name=='theme-proof':
    assert r['heldScripts']>0 and r['before']['theme']==r['before']['scheme']==r['config']['expected']==r['after']['theme']
    if r['before']['state']['paintAPI']:assert any(x['name']=='first-contentful-paint'for x in r['before']['state']['paints'])
   if name=='responsive-settled':
    if r['role']=='commercial':assert r['quickActionText']and all(not x['outside']for x in r['quickActionText'])
    if r['role']=='anonymous':assert r['noDocumentReload']
   if name=='interactions-read':
    if'MODAL'in r['id']:assert r['authorisedHistoryReadReady']and not r['historyAxe']['violations']and r['readOnlyPosts']and all(x['authorisedExistingOrderRead']and x.get('realResponseStatus')==200 for x in r['readOnlyPosts'])and r['orderReferenceMatches']and r['keyboardFocusContained']and r['focusReturned']and r['sectionsSelected']==3
    if'SEARCH'in r['id']:assert r['realResults']>0 and r['controlledReadFailure']and r['retryPassed']and r['escapeFocusReturn']
    if'OWNERSHIP'in r['id']:assert r['ownIdMatches']and r['foreignOrderInvisible']and r['foreignRows']==0
   if name=='staff-widgets':
    assert not r['dialogAxe']['violations']and r['finalFocus']and r['table']['rows']>0 and r['tableKeyboardPan']['left']>0 and r['lastColumnVisible'];assert all(not x['outside']for x in r['visualLayout']['actions']);assert all(x['ratio']>=4.5 and x['opacity']==1 and not x['gradient']for x in r['actionContrast'])
    if r['role']!='finance':assert not r['nestedDialogAxe']['violations']and r['nestedFocus']and len(r['chartValues'])==30
    if r['role']=='owner':assert r['controlledError']and r['retry']and r['loadingAccessibleStatus']>0
    assert all(x['status']<400 or(x.get('injected')and x['status']==500 and x['path']=='/api/orders')for x in r['requests'])
   if name=='error-states':assert r['serverCsrfDenialVerified']and r['negativeOriginRealResponseStatus']==403 and r['contrast']['ratio']>=4.5
   if name=='order-controls':
    assert r['realOwnedOrder']and r['overviewWholeWord']and r['keyboardFocusContained']and r['focusReturned']and r['sectionsSelected']==3 and r['authorisedHistoryReadReady'];assert not r['historyAxe']['violations'];assert len(r['filters'])==4 and len(r['tabs'])==3 and all(not x['outside']for x in r['filters']+r['tabs']);assert all(x['selected']and x['contrast']['ratio']>=4.5 for x in r['filterStates']);a=r['focusedAction'];assert a['top']>=0 and a['bottom']<=a['viewport']+1 and a['modalZ']>a['noticeZ']and not a['visuallyObscured']and a['noticeContentPreserved']and r['focusedActionOutline']['focusVisible']
    if engine=='webkit':assert r['finalActionKeyboardSequence']==['Alt+Shift+Tab','Alt+Tab']
   if name=='menu-states-final':
    assert r['menuStates']and r['navigationAuthority']['status']=='PASS';assert sorted(x['path']for x in r['menuStates'])==r['navigationAuthority']['expectedPaths']
    if r['role']=='driver':assert r['driverSingleDestinationVerified']and r['navigationAuthority']['allowedIds']==['deliveries']and[r['menuStates'][0]['path']]==['/admin/deliveries']
    else:assert any(not x['active']for x in r['menuStates'])
    if r['width']==390:assert r['mobileEscapeFocusReturn']
    if r['role']in ['driver','technician']:assert r['candidateRestrictionRealResponseStatus']==200
    for link in r['menuStates']:
     assert len(link['contrast'])==3 and {x['state']for x in link['contrast']}=={'rest','hover','focus'}and all(x['ratio']>=4.5 and x['opacity']==1 and not x['gradient']for x in link['contrast']);assert link['focus']['focusVisible']and(link['focus']['outlineWidth']>0 or link['focus']['boxShadow']!='none');menuStates+=3
   for x in r.get('apiResponses',[]):
    if x['status']<400:continue
    anonymous=r.get('role')=='anonymous'and x['path']=='/api/me'and x['status']==401;controlled=name=='interactions-read'and'SEARCH'in r['id']and x['status']==500 and x['path']in r['injectedReadPaths'];denial=name=='error-states'and x['status']==403 and x['path']=='/api/'+r['role']+'.restrict';assert anonymous or controlled or denial,(r['id'],x)
  records.append(dict(engine=engine,suite=effective,cases=count,path=str(path),sha256=sha(path.read_bytes())))
assert len(caseIds)==507 and sessions==78
textRegistration=load(run/'additional-text-focus-registration.json');assert textRegistration['sourceCommit']==SOURCE and textRegistration['requiredCases']==18 and textRegistration['originalFreshMainCases']==507 and textRegistration['totalCandidateFunctionalCases']==525;assert sha((run/'full-text-focus.mjs').read_bytes())==textRegistration['harnessSha256'];fullTextCases=0
for engine in ['chromium','firefox','webkit']:
 path=run/'candidate'/('full-text-focus-'+engine+'.json');d=load(path);fresh(d,'full-text-focus.mjs',6);clean(d['cleanup']);entry=load(run/'evidence'/('full-text-focus-execution-'+engine+'.json'));assert entry['status']=='PASS_PROCESS'and entry['exitCode']==0 and entry['sourceCommit']==SOURCE and entry['harnessSha256']==d['harnessSha256']and entry['commonHarnessSha256']==common;assert moment(textRegistration['createdAt'])<=moment(entry['startedAt'])<=moment(d['runStartedAt'])<=moment(entry['finishedAt']);assert sha(Path(entry['rawLog']).read_bytes())==entry['rawLogSha256']
 assert {(r['width'],r['theme'])for r in d['results']}=={(w,t)for w in [320,390,1440]for t in ['light','dark']}
 for r in d['results']:
  assert r['id']not in caseIds;caseIds.add(r['id']);assert not r['errors']and not r['forbiddenWrites']and all(x['status']<400 for x in r['apiResponses'])and not r['axe']['violations']and r['focusReturned'];assert set(r['fonts'])=={'title','reference','address','finalAction','notice'}and all(x['before']>0 and abs(x['after']-2*x['before'])<.1 for x in r['fonts'].values());a=r['focus'];assert a['directBodySiblings']and a['modalZ']>a['noticeZ']and not a['visuallyObscured']and a['noticeContentPreserved']and a['top']>=0 and a['bottom']<=a['viewport']+1 and a['left']>=0 and a['right']<=r['width']+1;assert r['focusStyle']['focusVisible']and r['focusStyle']['ratio']>=4.5 and r['focusStyle']['opacity']==1 and not r['focusStyle']['gradient']
 fullTextCases+=6;sessions+=1;records.append(dict(engine=engine,suite='full-text-focus',cases=6,path=str(path),sha256=sha(path.read_bytes())))
assert fullTextCases==18 and len(caseIds)==525 and sessions==81
visual=load(run/'candidate/final-visual.json');fresh(visual,'final-visual.mjs',4,total=False);clean(visual['cleanup']);sessions+=1;assert sessions==82
for r in visual['results']:
 assert not r['errors']and not r['forbiddenWrites']and all(x['status']<400 for x in r['apiResponses'])
 if r.get('menu'):assert r['hoverContrast']['ratio']>=4.5 and r['hoverContrast']['opacity']==1
 else:assert all(not x['outside']for x in r['filterText'])
def checkImages(value):
 global images
 if isinstance(value,dict):
  file=value.get('path',value.get('file'));digest=value.get('sha256')
  if isinstance(value.get('screenshot'),str):file=value['screenshot'];digest=value['screenshotSha256']
  if isinstance(file,str)and file.lower().endswith(('.png','.jpg','.jpeg','.webp'))and digest:assert Path(file).is_relative_to(run)and sha(Path(file).read_bytes())==digest;images+=1
  for child in value.values():checkImages(child)
 elif isinstance(value,list):
  for child in value:checkImages(child)
for record in records:checkImages(load(record['path']))
checkImages(visual)
unit=load(run/'evidence/provenance-unit-checks.json');assert unit['status']=='PASS'and unit['sourceCommit']==SOURCE and unit['total']==unit['passed']==14 and unit['failed']==0 and not unit['actualResultFilesMutated']and not unit['olderRecordsRelabelled'];code=Path(__file__).read_text();tree=ast.parse(code);actualFunctions={n.name:sha(ast.get_source_segment(code,n).encode())for n in tree.body if isinstance(n,ast.FunctionDef)and n.name in ['load','sha','moment','fresh','clean']};assert actualFunctions==unit['validatorFunctionHashes']
ci=load(phase/'release'/('ci-'+str(CI)+'.json'));assert ci['status']=='PASS'and ci['sourceCommit']==SOURCE and ci['fullCiAccepted']and ci['conclusion']=='success'and ci['allJobs']==len(ci['jobs'])==17 and all(j['conclusion']=='success'for j in ci['jobs']);assert ci['totals']==dict(tests=1829,passed=1829,failed=0,skipped=0,cancelled=0)and ci['mobileExportSkipped']and not ci['newMobileBuildOrExport'];assert {int(re.search(r'\d+',j['name']).group())for j in ci['jobs']if j['name']!='native'}==set(range(1,17));native=next(j for j in ci['jobs']if j['name']=='native');assert native['counts']==dict(tests=4,passed=4,failed=0,skipped=0,cancelled=0)
for j in ci['jobs']:
 data=Path(j['log']).read_bytes();assert sha(data)==j['compressedSha256']and sha(gzip.decompress(data))==j['rawSha256']
remote=load(phase/'release/deployed-source.json');assert remote['status']=='PASS'and remote['sourceCommit']==SOURCE and remote['deployment']==deployment and remote['verifiedFiles']==len(remote['files'])==582
for f in remote['files']:assert sha(Path(f['path']).read_bytes())==f['sha256']
assert not subprocess.check_output(['git','diff','--name-only',SOURCE,'--','apps','packages','database','scripts','tests','.github']).strip();assert not subprocess.check_output(['git','ls-files','--others','--exclude-standard','--','apps','packages','database','scripts','tests','.github']).strip()
for name in ['candidate-hosted.json','candidate-identity.json','dry-upload-proof.json']:
 d=load(phase/'release'/name);assert d['status']=='PASS'and d['sourceCommit']==SOURCE
pres=load(phase/'evidence/preservation.json');assert pres['status']=='PASS'and pres['sourceCommit']==SOURCE and pres['businessPins']==347 and pres['originalParentAssertionsRetained']==pres['originalParentAssertions']==17 and pres['unchangedOtherRequirementsAndGates']==18
assert not list((private/'owned-sessions').glob('*.json'))
checks=(run/'evidence/source-tests.txt').read_text();assert re.search(r'ℹ tests 9\s',checks)and re.search(r'ℹ pass 9\s',checks)and re.search(r'ℹ fail 0\s',checks)
stableCases=0
stablePlan=load(run/'stable-run-plan.json');assert stablePlan['sourceCommit']==SOURCE and stablePlan['cases']==36 and stablePlan['requiresVerifiedPromotion']and stablePlan['browserOriginMustRemainOrdinary']and stablePlan['harnessSha256']==sha((run/'stable-smoke-ready.mjs').read_bytes())and stablePlan['commonHarnessSha256']==common
if mode=='final':
 d=load(phase/'release/stable-deployment.json');promotedAt=moment(d['verifiedAt']);assert d['status']=='PASS'and d['sourceCommit']==SOURCE and d['deployment']==deployment and d['readyState']=='READY'
 for engine in ['chromium','firefox','webkit']:
  path=run/'stable'/('stable-smoke-ready-'+engine+'.json');d=load(path);assert d['status']=='PASS'and d['total']==d['passed']==len(d['results'])==12 and d['sourceCommit']==SOURCE and d['deployment']==deployment and d['base']==release['stableUrl']and d['runId']==RUN_ID and d['commonHarnessSha256']==common and d['harnessSha256']==sha((run/'stable-smoke-ready.mjs').read_bytes());assert moment(d['runStartedAt'])>=max(since,promotedAt)and len(d['cleanup'])==3;entry=load(run/'evidence'/('live-execution-'+engine+'.json'));assert entry['status']=='PASS_PROCESS'and entry['exitCode']==0 and entry['sourceCommit']==SOURCE and entry['deployment']==deployment and entry['ordinaryBrowserOrigin']and entry['harnessSha256']==d['harnessSha256']and entry['commonHarnessSha256']==common and promotedAt<=moment(entry['startedAt'])<=moment(d['runStartedAt'])<=moment(entry['finishedAt'])and sha(Path(entry['rawLog']).read_bytes())==entry['rawLogSha256']
  for c in d['cleanup']:clean(c)
  for r in d['results']:assert r['status']=='PASS'and not r.get('candidateRestrictionCanonicalOrigin')and not r['errors']and not r['forbiddenWrites']and not r['axe']['violations']and r['landingCanonicalReady']
  for r in d['results']:
   if r['role']=='commercial':assert r['liveModalLayer']['modal']>r['liveModalLayer']['notice']
  stableCases+=12
 d=load(phase/'release/stable-hosted.json');assert d['status']=='PASS'and d['sourceCommit']==SOURCE
secrets={a['password']for a in load(private/'qa-credentials.json')['accounts']}
for file in private.glob('*candidate-browser-auth.json'):secrets.update(c['value']for c in load(file)['cookies'])
for file in phase.rglob('*'):
 if not file.is_file():continue
 data=file.read_bytes()
 if file.suffix=='.gz':data+=gzip.decompress(data)
 for secret in secrets:assert secret.encode()not in data,'Known private value found in '+str(file)
print(json.dumps(dict(status='PASS',mode=mode,runId=RUN_ID,sourceCommit=SOURCE,ciRun=CI,candidateDeployment=deployment,freshMainCandidateCases=507,additionalFullTextFocusCases=18,freshCandidateCases=525,freshStableCases=stableCases,supplementalVisualViews=4,acceptedCandidateSessions=82,menuLinkStateMeasurements=menuStates,referencedImagesVerified=images,olderEvidenceReusedOrRelabelled=False,originalProvenanceVerifierUnchanged=True,freshProvenanceNegativeChecks=14,webTests=1829,ciJobs=17,nativeDependencyChecks=4,uploadedFiles=582,businessPins=347,previousAssertionsRetained=17,unchangedOtherRequirementsAndGates=18,newMobileBuildExportOTAInstall=False,knownPrivateValuesScanned=len(secrets),records=records,operationalProductionDecision='NO-GO unchanged; native/physical/provider/VoiceOver and database-capacity acceptance remain open')))
