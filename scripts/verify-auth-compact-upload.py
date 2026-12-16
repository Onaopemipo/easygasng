"""Compare the authenticated hosting API's uploaded source archive with Git.

Input files are created by the operator's Vercel CLI in .data/auth-compact-20261216.
No environment export, credential output, extraction or remote execution occurs.
"""
import base64
import hashlib
import io
import json
import subprocess
import tarfile
from pathlib import Path, PurePosixPath

private = Path('.data/auth-compact-20261216')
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
assert len(files) == 559
assert {'apps/web/app/auth-access.css', 'apps/web/components/auth-presentation.tsx', 'apps/web/components/site.tsx', 'release-schema-check.ts'} <= {f['path'] for f in files}
case = {'id': 'AUTHC17-SOURCE-UPLOAD', 'status': 'PASS', 'sourceCommit': release['sourceCommit'],
        'deploymentId': release['deploymentId'], 'archiveSha1': source['uid'],
        'applicationFilesMatched': len(files), 'files': files}
report = {'status': 'PASS', 'total': 1, 'passed': 1, 'failed': 0, 'cases': [case],
          'scopeNote': 'All559 compared application files include the scoped account-access stylesheet and root schema checker.'}
Path('docs/auth-compact-20261216/evidence/deployed-source.json').write_text(json.dumps(report, indent=2) + '\n')
release.update(sourceUploadVerified=True)
(private / 'release.json').write_text(json.dumps(release, indent=2) + '\n')
print('PASS AUTHC17-SOURCE-UPLOAD: all559 application files match the final pushed source; no data, env files or prototype runtime uploaded.')
