# security - Folder Index

- **[[field-encryption|field-encryption.md]]** -> How `encryptField`/`decryptField`/`hashForSearch`
  work, how to add the pattern to a new PII column, and the known gap list of fields not yet
  encrypted.
- **[[password-hashing|password-hashing.md]]** -> Passwords are bcrypt-hashed server-side only; the
  frontend must send them plain (double-hash login bug fixed 2026-10-21).
- **[[public-sign-in|public-sign-in.md]]** -> `googleuser` holds Google *and* Apple accounts: one
  account per email (other provider refused until Delete Account), uid-first lookup, delete flow,
  Apple pitfalls, emulator testing (2026-12-09).

Parent: [[../index|20-knowledge/]]. See also [[../../60-compliance/pdpa-malaysia|60-compliance/pdpa-malaysia.md]].
