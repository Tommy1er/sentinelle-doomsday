"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const state=new Map();let mails=[],tgMsgs=[],tgRem=[],updates=[],tgFail=false;
const props={getProperty:k=>state.get(k)??null,setProperty:(k,v)=>state.set(k,String(v)),getKeys:()=>[...state.keys()]};
state.set("TG_BOT_TOKEN","T");state.set("TG_CHAT_ID","1");state.set("ALERT_EMAIL_TO","a@b.c");
state.set("DOOMSDAY_PRODUCTION_ENABLED","true");
const details=new Map();let cinema={};
const R=(c,p)=>({getResponseCode:()=>c,getContentText:()=>JSON.stringify(p)});
const env={console:{log(){}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
 PropertiesService:{getScriptProperties:()=>props},
 ScriptApp:{getProjectTriggers:()=>[{getHandlerFunction:()=>"sentinelleProductionTick"}]},
 UrlFetchApp:{fetchAll(rs){return rs.map(({url,...o})=>this.fetch(url,o));},fetch(url,o){
  if(url.includes("telegram")){
   if(tgFail)return R(503,{ok:false});
   const m=url.split("/").pop();
   if(m==="getUpdates")return R(200,{ok:true,result:updates});
   if(m==="getMe")return R(200,{ok:true,result:{id:9}});
   if(m==="answerCallbackQuery")return R(200,{ok:true,result:true});
   const p=JSON.parse(o.payload);(p.reply_markup?tgRem:tgMsgs).push(p.text);return R(200,{ok:true,result:{message_id:1}});}
  if(url.endsWith("/cinemas"))return R(200,cinema);
  const d=url.split("/").pop();return R(200,details.get(d)||[]);}},
 MailApp:{sendEmail(x){mails.push(x);},getRemainingDailyQuota:()=>80}};
vm.createContext(env);
for(const f of [
  "tools/google_apps_script_sentinel.gs",
  "tools/google_apps_script_showtime_signal.gs",
  "tools/google_apps_script_booking_monitor.gs",
  "tools/live_patch_20261126/ImaxPatch.gs",
  "tools/live_patch_20261126/ImaxPatch2.gs",
  "tools/live_patch_20261126/ImaxPatch3.gs"
])vm.runInContext(fs.readFileSync(f,"utf8"),env);
const d="2026-12-18";
cinema={"cinema-pathe-californie":{days:{[d]:{versions:["vostfr-ma"],tags:["DEFAULT","pmr"]}}}};
const S=(t,hall,id,tags=["DEFAULT","pmr"],extra={},date=d)=>({time:date+" "+t,version:"vostfr-ma",tags,status:"available",
 reservabilityStart:"2026-09-08T13:52:03+00:00",reservabilityEnd:date+"T23:00:00+00:00",
 refCmd:"https://s.pathe.ma/fr/V5401S"+id+"/booking",auditoriumName:hall,auditoriumCapacity:"235",isMovie:true,...extra});
const base=[S("10:30:00","1",1)];
details.set(d,base);
const T=m=>new Date(Date.parse("2026-11-26T19:00:00Z")+m*60000).toISOString();

// 1. Calm standard mail stays plain text
env.sentinelleCheckWithBookingOnce(T(0));
assert.ok(mails.some(m=>/pas IMAX/.test(m.subject)));
assert.equal(mails.find(m=>/pas IMAX/.test(m.subject)).htmlBody,undefined,"calm mail stays plain");

// 2. IMAX appears (retag-proof) with red HTML banner and clickable booking link
details.set(d,base.concat([S("20:00:00","7",3,["DEFAULT","imax_laser"])]));
const n0=mails.length;
env.sentinelleCheckWithBookingOnce(T(5));
const im=mails.slice(n0).find(m=>/^🎬🚨 IMAX OUVERT/.test(m.subject));
assert.ok(im);
assert.match(im.htmlBody,/#b00020/);
assert.match(im.htmlBody,/<a href="https:\/\/s\.pathe\.ma\/fr\/V5401S3\/booking">/);
assert.doesNotMatch(im.body,/format à confirmer/,"imax_laser tag never prints format a confirmer");

// 3. Reminders: cycles every 5 min for 65 min (Telegram + e-mail milestones)
for(let k=2;k<=15;k++)env.sentinelleCheckWithBookingOnce(T(5*k));
const remMails=mails.filter(m=>/^🔁 RAPPEL/.test(m.subject)).map(m=>m.subject.match(/RAPPEL (\d+)/)[1]);
assert.deepEqual(remMails,["1","2","3","6","9","12"],"mail reminder steps "+remMails);
assert.equal(tgRem.length,12);
assert.match(mails.find(m=>/^🔁 RAPPEL 1\//.test(m.subject)).subject,/IMAX OUVERT/);
assert.equal(JSON.parse(state.get("DOOMSDAY_CRITICAL_REMINDER_V1")).sent,12);

// 4. Bug 2 regression: Telegram outage MUST NOT stall e-mail reminders at step 3!
const beforeOutageMails=mails.length;
tgFail=true;
env.sentinelleArmCritical_(props,T(200),"🎬🚨 IMAX OUVERT — AVENGERS: DOOMSDAY\nDate : 2026-12-16\nRéserve MAINTENANT");
const statuses=[];
for(let k=1;k<=13;k++)statuses.push(env.sentinelleCriticalReminderTick_(props,T(200+5*k)));
tgFail=false;
const outageRemSteps=mails.slice(beforeOutageMails).filter(m=>/^🔁 RAPPEL/.test(m.subject)).map(m=>m.subject.match(/RAPPEL (\d+)/)[1]);
assert.deepEqual(outageRemSteps,["1","2","3","6","9","12"],"e-mail reminders 6, 9, 12 fire even during full Telegram outage");
assert.equal(statuses[3],"FAILED","Telegram-only step 4 failure reports FAILED, not REMINDED");
assert.equal(statuses[5],"REMINDED","Step 6 e-mail reminder reports REMINDED");
assert.equal(statuses[12],"EXHAUSTED","All 12 reminder slots complete cleanly");

// 5. Bug 3 regression: active IMAX OUVERT reminder cannot be overwritten by lower-priority alerts,
//    and multi-date IMAX openings merge dates while keeping the earliest date.
env.sentinelleArmCritical_(props,T(300),"🎬🚨 IMAX OUVERT — AVENGERS: DOOMSDAY\nDate : 2026-12-16\n- 20:00\n  Réserver : https://s.pathe.ma/fr/V5401S16/booking");
env.sentinelleArmCritical_(props,T(300),"🎬🚨 IMAX OUVERT — AVENGERS: DOOMSDAY\nDate : 2026-12-17\n- 20:00");
env.sentinelleArmCritical_(props,T(300),"🎬🚨 IMAX OUVERT — AVENGERS: DOOMSDAY\nDate : 2026-12-18\n- 20:00");
env.sentinelleArmCritical_(props,T(301),"🎬 IMAX PUBLIÉ — AVENGERS: DOOMSDAY\nDate : 2026-12-19");
env.sentinelleArmCritical_(props,T(301),"🎬⚠️ IMAX — AVENGERS: DOOMSDAY — SÉANCES PUBLIÉES, VENTE PEUT-ÊTRE OUVERTE\nDate : 2026-12-20");
env.sentinelleArmCritical_(props,T(301),"⚠️ AVENGERS: DOOMSDAY — SÉANCES PUBLIÉES, VENTE PEUT-ÊTRE OUVERTE\nDate : 2026-12-20");
const protectedRem=JSON.parse(state.get("DOOMSDAY_CRITICAL_REMINDER_V1"));
assert.match(protectedRem.summary,/^🎬🚨 IMAX OUVERT/,"IMAX OUVERT preserved against lower-priority alerts");
assert.match(protectedRem.summary,/Date : 2026-12-16/,"earliest premiere date kept");
assert.match(protectedRem.summary,/V5401S16\/booking/,"premiere booking link kept");
assert.match(protectedRem.summary,/Autres dates concernées : 2026-12-17, 2026-12-18/,"additional dates listed");
// Ack after 1 reminder on a fresh IMAX uncertain alert
state.set("DOOMSDAY_CRITICAL_REMINDER_V1",JSON.stringify({acked:true}));
details.set(d,base.concat([S("20:00:00","7",3,["DEFAULT","imax_laser"]),S("22:30:00","IMAX",4,["imax"],{status:"weird"})]));
env.sentinelleCheckWithBookingOnce(T(400));
assert.ok(mails.some(m=>/^🎬⚠️ IMAX — vente peut-être ouverte/.test(m.subject)));
env.sentinelleCheckWithBookingOnce(T(405));
const nonce=JSON.parse(state.get("DOOMSDAY_CRITICAL_REMINDER_V1")).nonce;
updates.push({update_id:5,callback_query:{id:"c",data:"seen:"+nonce,from:{id:1}}});
const beforeAck=mails.length;
assert.equal(env.sentinelleCheckWithBookingOnce(T(410)).criticalReminder,"ACKNOWLEDGED");
assert.equal(mails.length,beforeAck,"no mail after ack");

// 6. Bug 1 regression: outbox criticality + 7-date IMAX opening coalesces into 1 alert (never dropped!)
state.set("DOOMSDAY_MONITOR_OUTBOX_V1","[]");
for(let i=1;i<=4;i++){
  env.sentinelleEnqueue_(props,"⚠️ DOOMSDAY — séances publiées, vente peut-être ouverte : vérifie MAINTENANT 2026-12-1"+i,"body "+i);
}
env.sentinelleEnqueue_(props,"🎬🚨 IMAX OUVERT — Doomsday Pathé Californie 2026-12-16","🎬🚨 IMAX OUVERT\nDate : 2026-12-16\n  Réserver : https://s.pathe.ma/fr/V5401S16/booking\nFiche officielle : https://www.pathe.ma/fr/films/avengers-doomsday-55389");
const satQueue=JSON.parse(state.get("DOOMSDAY_MONITOR_OUTBOX_V1"));
assert.equal(satQueue.length,4);
assert.ok(satQueue.some(x=>/^🎬🚨 IMAX OUVERT/.test(x.subject)),"IMAX OUVERT must NEVER be dropped when outbox has 4 warnings");
// 7-date simultaneous IMAX wave in one cycle
state.set("DOOMSDAY_MONITOR_OUTBOX_V1","[]");
for(const day of ["2026-12-16","2026-12-17","2026-12-18","2026-12-19","2026-12-20","2026-12-21","2026-12-22"]){
  env.sentinelleEnqueue_(props,"🎬🚨 IMAX OUVERT — Doomsday Pathé Californie "+day,
    "🎬🚨 IMAX OUVERT — AVENGERS: DOOMSDAY\nDate : "+day+"\n- "+day+" 20:00 — vostfr-ma\n  Réserver : https://s.pathe.ma/fr/V5401S"+day.slice(-2)+"/booking\nLaser : à confirmer.\nFiche officielle : https://www.pathe.ma/fr/films/avengers-doomsday-55389");
}
const waveQueue=JSON.parse(state.get("DOOMSDAY_MONITOR_OUTBOX_V1"));
assert.equal(waveQueue.length,1,"7-date IMAX wave coalesces into 1 outbox message");
assert.match(waveQueue[0].subject,/7 dates : 2026-12-16 → 2026-12-22/);
assert.doesNotMatch(waveQueue[0].body,/panne d'alertes/,"no false outage warning on healthy multi-date wave");
assert.match(waveQueue[0].body,/2026-12-16/);
assert.match(waveQueue[0].body,/2026-12-22/);
state.set("DOOMSDAY_MONITOR_OUTBOX_V1","[]");

// 7. Bug 4 regression: late-added IMAX tag on NOT_YET session triggers alert + session line shows IMAX even if b73e5ce imaxByTag=false
const dLate="2026-12-19";
details.set(dLate,[S("19:00:00","7",70,["DEFAULT"],{reservabilityStart:"2026-12-10T10:00:00+00:00"},dLate)]);
env.sentinelleCheckWithBookingOnce(T(500));
const beforeLate=mails.length;
details.set(dLate,[S("19:00:00","7",70,["DEFAULT","imax-laser"],{reservabilityStart:"2026-12-10T10:00:00+00:00"},dLate)]);
env.sentinelleCheckWithBookingOnce(T(505));
const lateMail=mails.slice(beforeLate).find(m=>/^🎬 IMAX publié/.test(m.subject));
assert.ok(lateMail,"late-added imax tag on NOT_YET session must alert");
const lineB73=env.sentinelleSessionLine_({localTime:"2026-12-19 19:00:00",version:"vostfr-ma",tags:["imax-laser"],auditorium:"7",imaxByTag:false,imaxByAuditorium:false});
assert.match(lineB73,/— IMAX \(Laser non confirmé\)/);
assert.doesNotMatch(lineB73,/format à confirmer/);

// 8. Sanity check & self-test
state.set("DOOMSDAY_LAST_AUTOMATIC_RUN_V1",JSON.stringify({atUtc:new Date().toISOString(),watchdog:"ACKNOWLEDGED"}));
state.set("DOOMSDAY_MONITOR_LAST_OK_V1",new Date().toISOString());state.set("DOOMSDAY_DETAIL_LAST_OK_V1",new Date().toISOString());
const sc=env.sentinelleSanityCheck();
assert.equal(sc.issues.length,0,JSON.stringify(sc.issues));assert.equal(sc.ok,true);
assert.match(sc.sessionsByDate[d],/3 séances, 2 en vente, 2 IMAX/);
assert.equal(env.imaxPatchSelfTest().ok,true);
console.log("PATCH v3 OK");
