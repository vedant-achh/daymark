# The record is append-only and hash-chained

Entries are never updated or deleted. A fix, a removal and an Undo are each a new entry that points at the earlier one. Each entry's hash covers its canonical JSON and the previous entry's hash, and its first 8 characters are the receipt code on cards and documents. Workers may show their record to a board or a helpline, so a changed entry has to stay visible next to what replaced it. Deleting the account is the one exception, and it removes everything.

## Considered options

- Editing entries in place, with a separate audit log. Rejected, because the audit log would then be the only copy anyone could trust, and a board or a helpline would have to read both.
