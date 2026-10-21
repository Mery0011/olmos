// Manual development-data migration. Dry-run by default; never boot Nest or its jobs.
const fs = require('node:fs');
const path = require('node:path');
require('ts-node/register/transpile-only');
const { signupCountryFromPhone } = require('../apps/olmos-api/src/libs/member-country');

function planBackfill(records) {
  const summary = { total: records.length, deletedExcluded: 0, alreadyStored: 0, eligible: 0, undetermined: 0, countries: {} };
  const updates = [];
  for (const record of records) {
    if (record.memberStatus === 'DELETE') { summary.deletedExcluded++; continue; }
    if (record.memberCountry !== undefined && record.memberCountry !== null && record.memberCountry !== '') {
      summary.alreadyStored++; continue;
    }
    const country = signupCountryFromPhone(record.memberPhone);
    if (!country) { summary.undetermined++; continue; }
    summary.eligible++;
    summary.countries[country] = (summary.countries[country] || 0) + 1;
    updates.push({
      _id: record._id,
      phone: record.memberPhone,
      country,
      hadCountry: Object.prototype.hasOwnProperty.call(record, 'memberCountry'),
      previousCountry: record.memberCountry,
    });
  }
  return { summary, updates };
}

async function applyBackfill(collection, plan, { expectedCount, backupPath }) {
  if (!Number.isSafeInteger(expectedCount) || expectedCount < 1 || plan.updates.length !== expectedCount)
    throw new Error('PLAN_COUNT_CHANGED');
  // Store only IDs and country values, never telephone numbers or connection details.
  const backup = plan.updates.map(({ _id, country, hadCountry, previousCountry }) => ({ _id, country, hadCountry, previousCountry }));
  fs.writeFileSync(backupPath, JSON.stringify({ target: 'MONGO_DEV', createdAt: new Date().toISOString(), records: backup }, null, 2), { flag: 'wx', mode: 0o600 });
  const result = await collection.bulkWrite(plan.updates.map(record => ({
    updateOne: {
      filter: {
        _id: record._id,
        memberPhone: record.phone,
        memberStatus: { $ne: 'DELETE' },
        memberCountry: record.hadCountry ? record.previousCountry : { $exists: false },
      },
      // Raw collection access intentionally bypasses schema immutability only for this migration.
      update: { $set: { memberCountry: record.country } },
      upsert: false,
    },
  })), { ordered: true });
  if (result.matchedCount !== expectedCount || result.modifiedCount !== expectedCount)
    throw new Error('CONCURRENT_CHANGE_PARTIAL_BACKFILL_REVIEW_BACKUP');
  return result.modifiedCount;
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  if (args.some(arg => arg !== '--apply' && !arg.startsWith('--expected-count=') && !arg.startsWith('--backup='))) throw new Error('UNKNOWN_ARGUMENT');
  const expectedCount = Number(args.find(arg => arg.startsWith('--expected-count='))?.split('=')[1]);
  const backupPath = args.find(arg => arg.startsWith('--backup='))?.slice('--backup='.length);
  if (apply && (!backupPath || !path.isAbsolute(backupPath) || !Number.isSafeInteger(expectedCount) || expectedCount < 1)) throw new Error('EXPLICIT_COUNT_AND_ABSOLUTE_BACKUP_REQUIRED');
  const env = require('dotenv').parse(fs.readFileSync(path.join(__dirname, '..', '.env')));
  const uri = process.env.MONGO_DEV || env.MONGO_DEV;
  if (!uri) throw new Error('MISSING_DEVELOPMENT_CONFIGURATION');
  const connection = require('mongoose').createConnection(uri, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 10000 });
  try {
    await connection.asPromise();
    const members = connection.collection('members');
    const records = await members.find({}, { projection: { memberPhone: 1, memberCountry: 1, memberStatus: 1 } }).toArray();
    const plan = planBackfill(records);
    console.log(JSON.stringify({ mode: apply ? 'APPLY' : 'READ_ONLY', target: 'MONGO_DEV', ...plan.summary }, null, 2));
    if (apply) {
      const modified = await applyBackfill(members, plan, { expectedCount, backupPath });
      const saved = await members.find({ _id: { $in: plan.updates.map(record => record._id) } }, { projection: { memberCountry: 1 } }).toArray();
      if (!plan.updates.every(record => saved.some(row => String(row._id) === String(record._id) && row.memberCountry === record.country))) throw new Error('POST_WRITE_VERIFICATION_FAILED');
      console.log(JSON.stringify({ modified, verified: saved.length, backup: backupPath }));
    }
  } finally { await connection.close(); }
}

module.exports = { planBackfill, applyBackfill };
if (require.main === module) main().catch(error => {
  // Connection errors may contain credentials in their messages; report only a safe code/name.
  console.error('Country backfill stopped:', error.code || (error.message?.match(/^[A-Z_]+$/) ? error.message : error.name));
  process.exitCode = 1;
});
