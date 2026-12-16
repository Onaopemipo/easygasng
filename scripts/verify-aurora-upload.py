"""Compare the authenticated hosting API's uploaded source archive with Git.

Input files are created by the operator's Vercel CLI in .data/aurora-working-app.
No environment export, credential output, extraction or remote execution occurs.
"""
import base64
import hashlib
import io
import json
import subprocess
import tarfile
from pathlib import Path, PurePosixPath

private = Path('.data/aurora-working-app')
release = json.loads((private / 'release.json').read_text())
archive = base64.b64decode(json.loads((private / 'final-candidate-source.json').read_text())['data'])
tree = json.loads((private / 'final-candidate-files.json').read_text())
src = next(n for n in tree if n['name'] == 'src')
vercel = next(n for n in src['children'] if n['name'] == '.vercel')
source = next(n for n in vercel['children'] if n['name'] == 'source.tgz.part1')
assert hashlib.sha1(archive).hexdigest() == source['uid']
files = []
with tarfile.open(fileobj=io.BytesIO(archive), mode='r:gz') as tar:
    for member in tar.getmembers():
        name = member.name[2:] if member.name.startswith('./') else member.name
        parts = PurePosixPath(name).parts
        assert not name.startswith('/') and '..' not in parts, name
        assert not any(p in {'.data', '.git', 'node_modules', 'prototypes'} for p in parts), name
        assert not any(p.startswith('.env') for p in parts), name
        if not member.isfile():
            continue
        if name.startswith(('apps/web/', 'packages/', 'database/')) or name in {
            'package.json', 'package-lock.json', 'vercel.json', 'release-schema-check.ts'
        }:
            uploaded = tar.extractfile(member).read()
            committed = subprocess.check_output(['git', 'show', release['sourceCommit'] + ':' + name])
            assert uploaded == committed, name
            files.append({'path': name, 'sha256': hashlib.sha256(uploaded).hexdigest()})
assert len(files) == 558
assert {'apps/web/app/aurora.css', 'apps/web/components/aurora-chart.tsx', 'release-schema-check.ts'} <= {f['path'] for f in files}
case = {'id': 'AURAPP-SOURCE-UPLOAD', 'status': 'PASS', 'sourceCommit': release['sourceCommit'],
        'deploymentId': release['deploymentId'], 'archiveSha1': source['uid'],
        'applicationFilesMatched': len(files), 'files': files}
report = {'status': 'PASS', 'total': 1, 'passed': 1, 'failed': 0, 'cases': [case],
          'scopeNote': 'Includes root release-schema-check.ts beyond the original 557-file comparison. The initial expected-count assertion was corrected after all 558 files matched.'}
Path('docs/aurora-working-app/evidence/deployed-source.json').write_text(json.dumps(report, indent=2) + '\n')
release.update(candidateApiVerified=True, sourceUploadVerified=True)
(private / 'release.json').write_text(json.dumps(release, indent=2) + '\n')
print('PASS AURAPP-SOURCE-UPLOAD: all558 application files match the final pushed source; no data, env files or prototype runtime uploaded.')
