// Integration checks are strictly limited to the dedicated local staging URI.
const assert = require('node:assert/strict');
const { MongoClient } = require('../../backend-next/node_modules/mongodb');
const { EJSON } = require('../../backend-next/node_modules/bson');
const { readCollection } = require('./lib-catalog.cjs');
const uri = 'mongodb://127.0.0.1:27029/printkee-seo-recovery-staging';
(async () => {
  const c = new MongoClient(uri); await c.connect();
  try {
    const original = readCollection(process.argv[2], 'products');
    const current = await c.db().collection('products').find({}).toArray();
    const normalize = (p) => EJSON.stringify(Object.fromEntries(Object.entries(p).filter(([k]) => k !== 'updatedAt')), { relaxed: false });
    const byId = new Map(current.map(p => [String(p._id),p]));
    assert.equal(current.length, original.length);
    for (const p of original) assert.equal(normalize(byId.get(String(p._id))), normalize(p), `Rollback mismatch: ${p.sku}`);
    const col = c.db('printkee-seo-recovery-cas-test').collection('fixture');
    const id = 'recovery-concurrent-edit-test';
    await col.replaceOne({_id:id},{_id:id,name:'original',price:10},{upsert:true});
    const observed = await col.findOne({_id:id});
    await col.updateOne({_id:id},{$set:{name:'admin edit'}});
    const conflict = await col.updateOne({_id:id,$expr:{$eq:['$$ROOT',{$literal:observed}]}},{$set:{name:'stale plan'}});
    assert.equal(conflict.matchedCount,0);
    assert.equal((await col.findOne({_id:id})).name,'admin edit');
    const latest = await col.findOne({_id:id});
    const success = await col.updateOne({_id:id,$expr:{$eq:['$$ROOT',{$literal:latest}]}},{$set:{name:'safe update'}});
    assert.equal(success.matchedCount,1);
    await col.deleteOne({_id:id});
    console.log(JSON.stringify({restoredProducts:current.length,allContentAndBusinessFieldsRestored:true,updatedAt:'intentionally changed',concurrentEditPreserved:true,matchingSnapshotUpdatePassed:true}));
  } finally { await c.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
