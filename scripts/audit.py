"""Offline release audit. Report paths and categories, never print matched secrets."""
import re
import subprocess
from pathlib import Path

def git(*args):
    return subprocess.check_output(['git', '-c', 'safe.directory=' + Path.cwd().as_posix(), *args])

rules = {
 'private key': r'-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----',
 'provider token': r'\b(?:gh[pousr]_[\w]{30,}|github_pat_[\w]{50,}|(?:AKIA|ASIA)[0-9A-Z]{16}|sk-[\w-]{25,}|AIza[\w-]{35}|xox[baprs]-[\w-]{15,}|vcp_[\w-]{20,})',
 'bearer or JWT': r'(?i)\bbearer\s+[A-Za-z0-9._-]{18,}|\beyJ[\w-]{8,}\.eyJ[\w-]{8,}\.[\w-]{8,}',
 'credential': r'''(?i)(?:api[_-]?key|passw(?:or)?d|secret|access[_-]?token|authorization|client_secret)["']?\s*[:=]\s*["'][^'"\s]{5,}["']''',
 'embedded login': r'(?i)://[^/\s<>]+:[^/\s<>]+@',
 'private path': r'(?i)(?:[A-Z]:[\\/]+Users[\\/]+|/(?:home|Users)/)[^/\s\\]+',
 'contact': r'[\w.-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}',
 'personal number': r'(?<!\w)(?:\+62|08)[\d -]{9,13}(?!\w)',
}
sensitive = re.compile(r'(?i)(?:^|/)(?:\.env(?:\..*)?|\.npmrc|auth\.json|.*\.(?:pem|key|p12|pfx|sqlite|log|zip|bak)|id_rsa|\.vercel|\.ssh|\.work|node_modules)(?:/|$)')
paths = {}
for line in git('rev-list','--objects','--all','--reflog').decode().splitlines():
    sha,_,name = line.partition(' ')
    if name:
        paths[sha]=name
for line in git('ls-files','-s').decode().splitlines():
    meta,name=line.split('\t',1)
    paths[meta.split()[1]]=name
hits = set()
def scan(name,content):
    if sensitive.search(name):
        hits.add((name,'sensitive path'))
    if b'\0' in content:
        if name.endswith('.webp') and (b'EXIF' in content or b'XMP ' in content):
            hits.add((name,'image metadata'))
        return
    text=content.decode('utf-8',errors='replace')
    for label,pattern in rules.items():
        if re.search(pattern,text):
            hits.add((name,label))
# Read each object once, including local and remote historical trees.
from io import BytesIO
data = BytesIO(subprocess.check_output(
    ['git', '-c', 'safe.directory=' + Path.cwd().as_posix(), 'cat-file', '--batch'],
    input=('\n'.join(paths) + '\n').encode()))
blobs = 0
for sha,name in paths.items():
    expected,kind,num=data.readline().split()
    assert expected.decode()==sha
    content=data.read(int(num))
    assert data.read(1)==b'\n'
    if kind==b'blob':
        blobs+=1
        scan(name,content)
for name in git('ls-files','-z').decode().split('\0'):
    if name and Path(name).is_file():
        scan(name,Path(name).read_bytes())
scan('commit messages',git('log','--all','--reflog','--format=%B'))
for commit in git('log','--all','--reflog','--format=%H%x09%ae%x09%ce').decode().splitlines():
    sha,*contacts=commit.split('\t')
    if any(not addr.endswith(('@users.noreply.github.com','@github.com')) for addr in contacts):
        hits.add((sha[:8],'review commit contact'))
print(blobs,'versions checked,',len(hits),'items for review')
for item in sorted(hits):print(*item)
if hits == {('354ae747','review commit contact')}:
    print('Only the pre-existing contact on the original remote commit needs owner review.')
else:
    raise SystemExit(bool(hits))
