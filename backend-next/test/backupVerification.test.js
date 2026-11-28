const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { verifyBackup } = require('../scripts/backupMongoDatabase');

function fixture(t, raw, count = 1) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'printkee-backup-test-'));
  fs.writeFileSync(path.join(dir, 'products.ndjson'), raw);
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify({format:'MongoDB Extended JSON v2 NDJSON',collections:[{
    name:'products',file:'products.ndjson',count,sha256:crypto.createHash('sha256').update(raw).digest('hex')
  }]}));
  t.after(()=>{fs.unlinkSync(path.join(dir,'products.ndjson'));fs.unlinkSync(path.join(dir,'manifest.json'));fs.rmdirSync(dir);});
  return dir;
}
test('backup verification accepts readable Extended JSON with correct checksum and count',t=>{
  assert.equal(verifyBackup(fixture(t,'{"_id":{"$oid":"694a4cff1672b568808e375d"}}\n')).collections[0].count,1);
});
test('backup verification rejects tampering before database writes',t=>{
  const dir=fixture(t,'{"name":"before"}\n');
  fs.writeFileSync(path.join(dir,'products.ndjson'),'{"name":"tampered"}\n');
  assert.throws(()=>verifyBackup(dir),/checksum failed/);
});
test('backup verification rejects incorrect counts and unreadable documents',t=>{
  assert.throws(()=>verifyBackup(fixture(t,'{}\n',2)),/count failed/);
  assert.throws(()=>verifyBackup(fixture(t,'not-json\n')),SyntaxError);
});
