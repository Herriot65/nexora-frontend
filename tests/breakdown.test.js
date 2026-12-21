import test from 'node:test';
import assert from 'node:assert/strict';
import {buildBreakdown} from '../src/lib/breakdown.js';
const trade = (pnl_r, extra={}) => ({pnl_r, setup:{label:'Breakout'}, ...extra});
test('category expectancy, payoff, quartiles and manual status use closed measurable trades',()=>{
 const {rows,excluded}=buildBreakdown([trade(2),trade(-1),trade(0),trade(null),trade(3,{status:'BE'}),trade(2,{exit_datetime:null,capital_basis:10000,pnl_amount:100,risk_percent:0})],'setup');
 assert.equal(excluded,2);const row=rows[0];
 assert.equal(row.n,4);assert.equal(row.mean,1);assert.equal(row.total,4);
 assert.equal(row.winRate,25);assert.equal(row.avgWin,2);assert.equal(row.avgLoss,-1);
 assert.equal(row.median,1);assert.equal(row.q1,-.25);assert.equal(row.q3,2.25);
});
test('multi-tag categories deduplicate per trade, preserve overlaps, and group untagged trades',()=>{
 const {rows,unassigned,overall}=buildBreakdown([trade(2,{emotions:[{label:'Calm'},{label:'Calm'},{label:'Focused'}]}),trade(-1,{emotions:[]})],'emotions');
 assert.equal(rows.length,3);assert.equal(unassigned,0);
 assert.ok(rows.filter(row=>!row.untagged).every(row=>row.n===1&&row.total===2));
 const clean=rows.find(row=>row.untagged);assert.equal(clean.name,'No emotion logged');assert.equal(clean.total,-1);
 assert.equal(overall.n,2);assert.equal(overall.total,1);
});
test('win rate is available with and without break-even trades',()=>{
 const {rows,overall}=buildBreakdown([trade(2),trade(-1),trade(0)],'setup');
 assert.equal(Math.round(rows[0].winRate),33);assert.equal(rows[0].decidedWinRate,50);
 assert.equal(overall.decidedWinRate,50);
 const none=buildBreakdown([trade(0)],'setup');assert.equal(none.rows[0].decidedWinRate,null);
});
test('mistakes without tags count as clean trades, other fields still omit missing values',()=>{
 const mistakes=buildBreakdown([trade(1,{mistakes:[]}),trade(-1,{mistakes:['Late entry']})],'mistakes');
 assert.deepEqual(mistakes.rows.map(row=>row.name).sort(),['Late entry','No mistake']);
 const trend=buildBreakdown([trade(1,{trend_direction:null})],'trend_direction');
 assert.equal(trend.rows.length,0);assert.equal(trend.unassigned,1);
});
test('journal break-even threshold and capital-based R are respected',()=>{
 const {rows}=buildBreakdown([trade(.1),trade(2,{capital_basis:10000,pnl_amount:200,risk_percent:1,risk_amount:100})],'setup',{breakEvenMethod:'ratio',breakEvenValue:.2});
 assert.equal(rows[0].be,1);assert.equal(rows[0].total,2.1);
});
