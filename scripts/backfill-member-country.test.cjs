const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { planBackfill, applyBackfill } = require('./backfill-member-country.cjs');

test('plans only determinable missing countries, preserving existing values and excluding deleted members', () => {
  const records = [
    {_id:'a',memberPhone:'01012345678'},
    {_id:'b',memberPhone:'+998901234567',memberCountry:null},
    {_id:'c',memberPhone:'+821012345678',memberCountry:''},
    {_id:'d',memberPhone:'+998901234567',memberCountry:'KR'},
    {_id:'e',memberPhone:'abc'},
    {_id:'f',memberPhone:'+998901234567',memberStatus:'DELETE'},
  ];
  const before = JSON.stringify(records);
  const plan = planBackfill(records);
  assert.deepEqual(plan.summary,{total:6,deletedExcluded:1,alreadyStored:1,eligible:3,undetermined:1,countries:{KR:2,UZ:1}});
  assert.equal(JSON.stringify(records), before);
});

test('backs up before conditional writes and changes only country; a changed count never writes', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'olmos-country-test-'));
  try {
    const backupPath=path.join(directory,'backup.json');
    const plan=planBackfill([{_id:'a',memberPhone:'01012345678'},{_id:'b',memberPhone:'+998901234567',memberCountry:null}]);
    let writes=0;
    const collection={bulkWrite:async operations=>{
      writes++;
      assert.ok(fs.existsSync(backupPath));
      assert.ok(!fs.readFileSync(backupPath,'utf8').includes('01012345678'));
      for (const operation of operations) {
        assert.deepEqual(Object.keys(operation.updateOne.update),['$set']);
        assert.deepEqual(Object.keys(operation.updateOne.update.$set),['memberCountry']);
        assert.equal(operation.updateOne.upsert,false);
        assert.deepEqual(operation.updateOne.filter.memberStatus,{$ne:'DELETE'});
      }
      assert.deepEqual(operations[0].updateOne.filter.memberCountry,{$exists:false});
      assert.equal(operations[1].updateOne.filter.memberCountry,null);
      return {matchedCount:2,modifiedCount:2};
    }};
    await assert.rejects(applyBackfill(collection,plan,{expectedCount:3,backupPath}),/PLAN_COUNT_CHANGED/);
    assert.equal(writes,0);assert.equal(fs.existsSync(backupPath),false);
    assert.equal(await applyBackfill(collection,plan,{expectedCount:2,backupPath}),2);
    assert.equal(writes,1);
    assert.equal(fs.statSync(backupPath).mode & 0o777,0o600);
    await assert.rejects(applyBackfill(collection,plan,{expectedCount:2,backupPath}),/EEXIST/);
    assert.equal(writes,1);
  } finally {fs.rmSync(directory,{recursive:true,force:true});}
});

test('a concurrent change raises a partial-update warning instead of overwriting a new value', async () => {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'olmos-country-test-'));
  try {
    const plan=planBackfill([{_id:'a',memberPhone:'01012345678'}]);
    await assert.rejects(applyBackfill({bulkWrite:async()=>({matchedCount:0,modifiedCount:0})},plan,{expectedCount:1,backupPath:path.join(directory,'backup.json')}),/CONCURRENT_CHANGE/);
  } finally {fs.rmSync(directory,{recursive:true,force:true});}
});
