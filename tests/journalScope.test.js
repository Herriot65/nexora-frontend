import test from 'node:test';
import assert from 'node:assert/strict';
import {readScope, scopeHref, legacyJournalHref} from '../src/journals/journalScope.js';
test('scope is explicit; invalid IDs cannot select an arbitrary journal', () => {
 assert.equal(readScope('all','12'),'all');
 assert.equal(readScope(null,'12'),'12');
 for(const value of ['0','-1','NaN','12foo','']) assert.equal(readScope(value),'all');
 assert.equal(scopeHref('/trades','12','?view=performance&tab=overview'),'/trades?view=performance&journal=12');
});
test('legacy tabs preserve journal identity and compatible subviews', () => {
 assert.equal(legacyJournalHref('12','?tab=overview'),'/dashboard?journal=12');
 assert.equal(legacyJournalHref('12','?tab=breakdown'),'/analytics?view=breakdown&journal=12');
 assert.equal(legacyJournalHref('12','?tab=custom-fields'),'/journals/12/settings?view=custom-fields&journal=12');
 assert.equal(legacyJournalHref('12','?tab=unknown'),'/trades?journal=12');
});
