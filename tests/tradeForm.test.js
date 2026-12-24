import { test } from "node:test";
import assert from "node:assert/strict";
import { customFieldOptions } from "../src/lib/tradeCustomFields.js";
import { tradeSchema } from "../src/schemas/tradeSchema.js";
import { parseTradeDateTime, toTradeDateTimeInput, fromTradeDateTimeInput, changeTradeDate, changeTradeTime, changeTradeClock, newTradeEntry, firstExitDay, sameDayExit } from "../src/lib/tradeDateTime.js";
const valid = {asset:"EURUSD",side:"BUY",entry_datetime:"2026-11-03T10:00:00.123",exit_datetime:"",emotions:["Calm"],mistakes:[],reference_timeframe:"H4"};

test("timezone conversion preserves instants across midnight, fractional offsets and DST",()=>{
  for(const zone of ["Africa/Tunis","Asia/Kolkata","America/New_York"]) {
    for(const instant of ["2026-11-03T23:45:32.123Z","2026-03-08T07:30:00.000Z"]) {
      assert.equal(fromTradeDateTimeInput(toTradeDateTimeInput(instant,zone),zone),instant);
    }
  }
  assert.equal(toTradeDateTimeInput("2026-11-03T23:45:00Z","Africa/Tunis"),"2026-11-04T00:45:00.000");
  assert.equal(fromTradeDateTimeInput("2026-03-08T02:30","America/New_York"),null);
});

test("trade score accepts zero/ten, optional blanks, and rejects invalid scores",()=>{
 for(const value of [0,10,"7",4.5,7.25]){const result=tradeSchema.parse({...valid,trade_score:value});assert.equal(result.trade_score,Number(value));}
 assert.equal(tradeSchema.parse({...valid,trade_score:""}).trade_score,null);
 for(const value of [-1,11,"invalid"]) assert.equal(tradeSchema.safeParse({...valid,trade_score:value}).success,false);
 assert.equal(tradeSchema.parse(valid).reference_timeframe,"H4");
 const custom={"1":["o_a","o_b"],"2":[4,7],"3":{type:"doc",content:[{type:"paragraph"}]},"4":"2026-12-01/2026-12-05","5":null};
 assert.deepEqual(tradeSchema.parse({...valid,custom_fields:custom}).custom_fields,custom);
});
test("date conversion preserves UTC instants, sub-minute precision, and zero P&L",()=>{
 for(const iso of ["2026-11-03T10:45:32.123Z","2026-11-03T00:15:00+05:30","2026-03-08T01:30:00-05:00"]){
  assert.equal(fromTradeDateTimeInput(toTradeDateTimeInput(iso)),new Date(iso).toISOString());
 }
 assert.equal(fromTradeDateTimeInput("2026-11-03T10:45"),"2026-11-03T10:45:00.000Z");
 assert.equal(tradeSchema.parse({...valid,pnl_r:0}).pnl_r,0);
});
test("calendar and time changes retain the other fields including seconds",()=>{
 const value="2026-11-03T10:45:32.123";
 assert.equal(changeTradeDate(value,new Date("2026-11-05T00:00:00Z")),"2026-11-05T10:45:32.123");
 assert.equal(changeTradeTime(value,"hour","08"),"2026-11-03T08:45:32.123");
 assert.equal(changeTradeTime(value,"minute","00"),"2026-11-03T10:00:32.123");
});
test("invalid/rolled-over dates and reversed exit times are rejected",()=>{
 for(const value of ["2026-02-30T10:00","2026-11-03T24:00","2026-11-03T10:65","bad-date"]){
  assert.equal(parseTradeDateTime(value),null);assert.equal(tradeSchema.safeParse({...valid,entry_datetime:value}).success,false);
 }
 assert.equal(tradeSchema.safeParse({...valid,exit_datetime:"2026-11-03T09:00"}).success,false);
 assert.equal(tradeSchema.safeParse({...valid,exit_datetime:valid.entry_datetime}).success,false);
 assert.equal(tradeSchema.safeParse({...valid,exit_datetime:"2026-11-03T11:00"}).success,true);
});

test("custom values preserve zero, false and null while rejecting nested or non-finite data",()=>{
 const values={"1":"Trending","2":0,"3":false,"4":null};
 assert.deepEqual(tradeSchema.parse({...valid,custom_fields:values}).custom_fields,values);
 assert.deepEqual(tradeSchema.parse(valid).custom_fields,{});
 assert.equal(tradeSchema.safeParse({...valid,custom_fields:{"1":Infinity}}).success,false);
 assert.equal(tradeSchema.safeParse({...valid,custom_fields:{"1":{nested:true}}}).success,false);
 assert.deepEqual(customFieldOptions("Trending, Ranging\nTrending\n Volatile "),["Trending","Ranging","Volatile"]);
});

test("clock edits retain precision and use the local calendar day for empty dates",()=>{
 assert.equal(changeTradeClock("2026-11-03T10:45:32.123","08:15","Africa/Tunis"),"2026-11-03T08:15:32.123");
 assert.equal(changeTradeClock("","08:15","Pacific/Kiritimati","2026-12-31T10:30:00Z"),"2027-01-01T08:15:00");
 assert.equal(changeTradeClock("","00:00","Pacific/Honolulu","2027-01-01T05:00:00Z"),"2026-12-31T00:00:00");
 for(const invalid of ["24:00","12:60","9:00",""])assert.equal(changeTradeClock("2026-11-03T10:45:32.123",invalid),"2026-11-03T10:45:32.123");
});

test("date display formats and 12-hour clock typing", async () => {
  const { formatDay, formatClock, parseClock } = await import("../src/lib/dateDisplay.js");
  const day = new Date("2026-12-24T00:00:00Z");
  assert.equal(formatDay(day, "dmy"), "24/12/2026");
  assert.equal(formatDay(day, "mdy"), "12/24/2026");
  assert.equal(formatDay(day, "ymd"), "2026/12/24");
  assert.equal(formatClock("17:05", "12"), "5:05 PM");
  assert.equal(formatClock("00:30", "12"), "12:30 AM");
  assert.equal(formatClock("17:05", "24"), "17:05");
  assert.equal(parseClock("5:05 pm"), "17:05"); assert.equal(parseClock("12am"), "00:00"); assert.equal(parseClock("930"), "09:30");
});

test("a new trade starts at this minute in the trader's timezone, or today when only dates are kept",()=>{
 const now="2026-11-03T23:45:32.123Z";
 assert.equal(newTradeEntry("Africa/Tunis",true,now),"2026-11-04T00:45:00");
 assert.equal(newTradeEntry("America/New_York",false,now),"2026-11-03T00:00:00");
});

test("an exit picked on the entry's day lands after the entry",()=>{
 const now="2026-11-03T15:20:32.123Z",day=new Date("2026-11-03T00:00:00Z");
 assert.equal(firstExitDay(day,"","UTC",now),"2026-11-03T15:20:32.123");
 assert.equal(firstExitDay(day,"2026-11-03T10:00:00","UTC",now),"2026-11-03T15:20:32.123");
 assert.equal(firstExitDay(day,"2026-11-02T10:00:00","UTC",now),"2026-11-03T10:00:00");
 const dates={entry_datetime:"2026-11-03T00:00:00",exit_datetime:"2026-11-03T00:00:00"};
 assert.equal(sameDayExit(dates,false).exit_datetime,"2026-11-03T23:59:59");
 assert.equal(sameDayExit(dates,true),dates);
 const earlier={...dates,exit_datetime:"2026-11-02T00:00:00"};assert.equal(sameDayExit(earlier,false),earlier,"An exit before the entry's day is still refused");
});
