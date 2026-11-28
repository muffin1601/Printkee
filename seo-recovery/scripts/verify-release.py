"""Verify the release archive against its manifest without extracting or exposing secrets."""
import csv,hashlib,json,pathlib,tarfile
from urllib.parse import unquote,urlsplit
root=pathlib.Path(__file__).resolve().parents[2]; archive=root/'.local-backups/printkee-reviewed-source-2026-11-28.tar.gz'
with tarfile.open(archive,'r:gz') as tf:
    names=set(tf.getnames())
    assert all(not pathlib.PurePosixPath(n).is_absolute() and '..' not in pathlib.PurePosixPath(n).parts for n in names)
    assert not any(any(p in pathlib.PurePosixPath(n).parts for p in ['node_modules','.next','.git','uploads']) or pathlib.PurePosixPath(n).name.startswith('.env') for n in names)
    manifest=json.load(tf.extractfile('seo-recovery/data/RELEASE-SOURCE-MANIFEST.json'))
    for f in manifest['files']:
        assert hashlib.sha256(tf.extractfile(f['path']).read()).hexdigest()==f['sha256'],f['path']
    missing_live=[r for r in csv.DictReader((root/'seo-recovery/PRODUCT-IMAGE-VALIDATION.csv').open(encoding='utf-8-sig')) if r['error'].startswith('HTTP Error 404')]
    missing_packaged=[]
    for r in missing_live:
        p='frontend-next/public'+unquote(urlsplit(r['image_url']).path)
        if p not in names:missing_packaged.append(p)
    assert not missing_packaged,missing_packaged
result={'verified':True,'archive_files':len(names),'manifest_files':len(manifest['files']),
        'missing_live_primary_images_packaged':len(missing_live),'environment_files_or_uploads_packaged':False,
        'sha256':hashlib.sha256(archive.read_bytes()).hexdigest()}
(root/'seo-recovery/data/RELEASE-VERIFICATION.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result))
