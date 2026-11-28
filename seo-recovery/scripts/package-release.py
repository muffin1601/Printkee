"""Package the working app source, including uncommitted fixes and tracked public assets.
Excludes environment files, uploads, dependencies, builds, backups and Git internals.
"""
import hashlib,json,pathlib,subprocess,tarfile
root=pathlib.Path(__file__).resolve().parents[2]
names=subprocess.check_output(['git','ls-files','-z','--cached','--others','--exclude-standard','--','backend-next','frontend-next'],cwd=root).decode().split('\0')
allowed=[]
for n in names:
    p=pathlib.PurePosixPath(n)
    if not n or not (root/n).is_file(): continue
    if any(x in p.parts for x in ['node_modules','.next','.git','uploads','.cache']): continue
    if p.name.startswith('.env') or p.suffix in ['.pem','.key','.log'] or p.name=='tsconfig.tsbuildinfo': continue
    allowed.append(n)
allowed.append('seo/05-technical-audits/GSC_PRODUCT_HELD_CONTENT_REVIEW_88_2026-11-14.csv')
allowed += [p.relative_to(root).as_posix() for p in (root/'seo-recovery/scripts').glob('*') if p.is_file()]
allowed += [p.relative_to(root).as_posix() for p in (root/'seo-recovery').glob('*.md')]
allowed += ['seo-recovery/data/content-plan/plan.json','seo-recovery/data/content-plan-current-production/plan.json']
allowed=sorted(set(allowed))
manifest={'baseCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=root).decode().strip(),'containsUncommittedChanges':True,
    'files':[{'path':n,'sha256':hashlib.sha256((root/n).read_bytes()).hexdigest()} for n in allowed]}
manifest_path=root/'seo-recovery/data/RELEASE-SOURCE-MANIFEST.json'
manifest_path.write_text(json.dumps(manifest,indent=2),encoding='utf-8')
out=root/'.local-backups/printkee-reviewed-source-2026-11-28.tar.gz'
with tarfile.open(out,'w:gz',compresslevel=3) as tf:
    for n in allowed: tf.add(root/n,arcname=n,recursive=False)
    tf.add(manifest_path,arcname='seo-recovery/data/RELEASE-SOURCE-MANIFEST.json')
result={'archive':str(out),'files':len(allowed)+1,'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
(root/'seo-recovery/data/release-package-result.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result))
