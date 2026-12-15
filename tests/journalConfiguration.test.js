import test from 'node:test';
import assert from 'node:assert/strict';
import {journalPayload, metadataConflicts} from '../src/journals/journalConfiguration.js';
test('configuration preserves explicit zero and never invents unknown capital', () => {
 assert.deepEqual(journalPayload({name:'Research',journalType:'backtest',currency:'EUR',startingCapital:0,breakEvenValue:0}),{name:'Research',journal_type:'backtest',currency:'EUR',starting_capital:0,break_even_value:0});
 assert.deepEqual(journalPayload({name:'Unknown capital'}),{name:'Unknown capital'});
});
test('stale local configuration requires review even when backend values equal defaults', () => {
 const server={journal_type:'trading',currency:'USD',starting_capital:'0.00',break_even_value:'0.00'};
 assert.deepEqual(metadataConflicts(server,{startingCapital:12000,currency:'EUR',journalType:'backtest'}).map(item=>item.field),['journalType','currency','startingCapital']);
 assert.deepEqual(metadataConflicts(server,{startingCapital:0,breakEvenValue:0}),[]);
 assert.equal(server.starting_capital,'0.00');
});

import {journalSchema} from '../src/schemas/journalSchema.js';
test('unknown capital remains absent during creation and negative capital is rejected', () => {
 const fields = {name:'Research',journalType:'backtest',currency:'EUR',breakEvenMethod:'ratio',breakEvenValue:''};
 assert.equal(journalSchema.parse({...fields,startingCapital:''}).startingCapital,undefined);
 assert.equal(journalSchema.parse({...fields,startingCapital:0}).startingCapital,0);
 assert.equal(journalSchema.safeParse({...fields,startingCapital:-1}).success,false);
});
