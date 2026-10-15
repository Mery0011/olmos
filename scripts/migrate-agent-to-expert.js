// Manual mongosh migration: review and run only against the intended database.
// This script is intentionally not executed by the application or during the refactor.
// Other collections storing this role: none found in repository schemas or writes.
// Only members.memberType persists the staff role. JWTs also carry memberType, but
// are not a MongoDB collection; existing sessions must be renewed after the cutover.
db.members.updateMany({ memberType: 'AGENT' }, { $set: { memberType: 'EXPERT' } });
