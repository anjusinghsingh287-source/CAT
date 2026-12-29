/**
 * Security test specification for firestore.rules.
 * Verifies all 12 "Dirty Dozen" attack vectors listed in security_spec.md.
 * Intended to run with @firebase/rules-unit-testing against a local emulator.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Cross-user profile read', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Identity spoofing on task create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Shadow field injection (isAdmin: true)', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified email write', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'ID poisoning (200 chars with $)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Value poisoning on task update (500-char title)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Client timestamp forgery on journal create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Immutable ownerId mutation on update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Archived strategy resurrection update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Unbounded weakTopics array (25 items)', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Out-of-range academic percent (150)', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Cross-user assessment list scraping', expected: 'PERMISSION_DENIED' },
] as const;
