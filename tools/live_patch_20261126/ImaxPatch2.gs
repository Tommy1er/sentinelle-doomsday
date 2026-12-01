// PATCH IMAX v3 - partie 2/3 (charge apres ImaxPatch.gs).
// Remplace la version de Code.gs : un tag imax ajoute plus tard a une seance deja connue est aussi vu.
function sentinelleDetailedSmallSnapshot_(signals) {
var result = signals.map(function (s) {
return { id: s.id, open: s.bookingProposedByApi === true, imax: sentinelleIsImax_(s),
st: s.salesState === "UNCERTAIN" ? "U" : s.salesState === "NOT_YET" ? "N" : s.salesState === "ENDED" ? "E" : "O" };
});
if (JSON.stringify(result).length > 8500) throw new Error("Detailed snapshot storage budget exhausted");
return result;
}

// Remplace la version de Code.gs : detecte aussi l'ajout tardif d'un tag IMAX sur une seance NOT_YET ou UNCERTAIN.
function sentinelleDetailedNewlyListed_(oldSnapshot, currentSnapshot) {
var previous = {};
(oldSnapshot || []).forEach(function (s) { previous[s.id] = s; });
return currentSnapshot.filter(function (s) {
if (s.open || s.st === "E") return false;
var before = previous[s.id];
return !before || (s.st === "U" && before.st !== "U" && !before.open) || (s.imax && !before.imax);
});
}

function sentinelleAlertPriority_(subject) {
var s = String(subject || "");
if (/^🎬🚨|IMAX OUVERT/i.test(s)) return 3;
if (/^🎬|\bIMAX\b/i.test(s)) return 2;
if (/^🚨|MAINTENANT/.test(s)) return 1;
return 0;
}

function sentinelleOutboxMergePrefix_(subject) {
var s = String(subject || "");
var prefixes = [
"🎬🚨 IMAX OUVERT — Doomsday Pathé Californie",
"🎬 IMAX publié — Doomsday Pathé Californie",
"🎬⚠️ IMAX — vente peut-être ouverte : vérifie MAINTENANT",
"ℹ️ DOOMSDAY — séances classiques ajoutées (pas IMAX)",
"📅 DOOMSDAY — séances publiées Pathé Californie"
];
for (var i = 0; i < prefixes.length; i++) {
if (s.indexOf(prefixes[i] + " ") === 0) return prefixes[i];
}
return null;
}

function sentinelleMergeAlertBody_(existingBody, incomingBody, dates) {
var detailLines = String(incomingBody || "").split("\n").filter(function (line) {
return /^(Date : |Ouverture des ventes annoncée : |- |  Réserver : |  Lien : |… et )/.test(line);
});
var block = detailLines.length ? "\n" + detailLines.join("\n") : "";
var base = String(existingBody || "");
var footerIdx = base.indexOf("\nLaser : ");
if (footerIdx === -1) footerIdx = base.indexOf("\nFiche officielle : ");
var merged = footerIdx !== -1
  ? base.slice(0, footerIdx) + block + base.slice(footerIdx)
  : base + block;
if (merged.length > 2200) {
var summary = "\n\nDates concernées (" + dates.length + ") : " + dates.join(", ") +
  "\nFiche officielle : " + DOOMSDAY_SENTINEL.publicPage;
merged = base.slice(0, Math.max(0, 2200 - summary.length)) + summary;
}
return merged;
}

// Remplace la version de Code.gs : reconnait IMAX comme priorite absolue et regroupe
// les ouvertures multi-dates d'un meme cycle pour ne jamais saturer la file (4 messages).
function sentinelleEnqueue_(props, subject, body) {
var outbox = sentinelleReadJsonProperty_(props, DOOMSDAY_SENTINEL.outboxKey, []);
if (!Array.isArray(outbox)) throw new Error("Corrupt outbox");
subject = String(subject || "").slice(0, 140);
body = String(body || "");
var prefix = sentinelleOutboxMergePrefix_(subject);
var dm = /\b(\d{4}-\d{2}-\d{2})\b/.exec(subject);
var date = dm ? dm[1] : null;
var merged = false;
if (prefix && date) {
for (var m = outbox.length - 1; m >= 0; m--) {
var candidate = outbox[m];
if (!candidate || !Array.isArray(candidate.pending) || candidate.pending.length !== 2) continue;
var candPrefix = candidate.mergePrefix || sentinelleOutboxMergePrefix_(candidate.subject);
if (candPrefix !== prefix) continue;
var dates = Array.isArray(candidate.dates) ? candidate.dates.slice() : [];
if (!dates.length) {
var cm = /\b(\d{4}-\d{2}-\d{2})\b/.exec(String(candidate.subject || ""));
if (cm) dates.push(cm[1]);
}
if (dates.indexOf(date) === -1) dates.push(date);
dates.sort();
candidate.dates = dates;
candidate.mergePrefix = prefix;
candidate.subject = (dates.length > 1
  ? prefix + " (" + dates.length + " dates : " + dates[0] + " → " + dates[dates.length - 1] + ")"
  : prefix + " " + dates[0]).slice(0, 140);
candidate.body = sentinelleMergeAlertBody_(candidate.body, body, dates);
merged = true;
break;
}
}
if (!merged) {
var maxBody = 1200;
if (body.length > maxBody) {
body = body.slice(0, 900) + "\n\n… Détails supplémentaires : consulter Pathé.\n" + DOOMSDAY_SENTINEL.publicPage;
}
var incomingPrio = sentinelleAlertPriority_(subject);
if (outbox.length >= 4) {
var targetIndex = outbox.length - 1, lowestPrio = Infinity;
for (var k = outbox.length - 1; k >= 0; k--) {
var prio = sentinelleAlertPriority_(outbox[k].subject);
if (prio < lowestPrio) { lowestPrio = prio; targetIndex = k; }
}
if (lowestPrio > incomingPrio || (lowestPrio >= 1 && incomingPrio === 0)) {
console.log("Outbox saturated with higher-priority alerts; routine notice dropped");
return;
}
var latest = outbox[targetIndex];
latest.id = new Date().getTime() + "-" + Math.random().toString(36).slice(2, 8);
latest.subject = subject;
latest.body = "⚠️ Plusieurs évolutions se sont produites pendant une panne d'alertes.\n" + body;
latest.pending = ["telegram", "gmail"];
if (prefix && date) { latest.mergePrefix = prefix; latest.dates = [date]; }
else { delete latest.mergePrefix; delete latest.dates; }
} else {
var entry = { id: new Date().getTime() + "-" + Math.random().toString(36).slice(2, 8),
subject: subject, body: body, pending: ["telegram", "gmail"] };
if (prefix && date) { entry.mergePrefix = prefix; entry.dates = [date]; }
outbox.push(entry);
}
}
var encoded = JSON.stringify(outbox);
var byteLength = encodeURIComponent(encoded).replace(/%[0-9A-F]{2}/g, "x").length;
if (byteLength > 8000) {
var best = outbox[outbox.length - 1];
var bestPrio = sentinelleAlertPriority_(best.subject);
for (var c = outbox.length - 2; c >= 0; c--) {
var cp = sentinelleAlertPriority_(outbox[c].subject);
if (cp > bestPrio) { best = outbox[c]; bestPrio = cp; }
}
best.body = "⚠️ Plusieurs alertes accumulées pendant une panne de livraison.\n" +
"Dernière évolution : " + String(best.body || body).slice(0, 400) +
"\nConsulter immédiatement : " + DOOMSDAY_SENTINEL.publicPage;
best.pending = ["telegram", "gmail"];
outbox = [best];
console.log("Pending alerts coalesced to remain within Script Properties quota");
}
props.setProperty(DOOMSDAY_SENTINEL.outboxKey, JSON.stringify(outbox));
}

// Remplace la version de Code.gs : une vente "peut-etre ouverte" en IMAX porte le mot IMAX dans le titre.
function sentinelleUncertainAlert_(date, uncertain) {
var hasImax = uncertain.some(sentinelleIsImax_);
var lines = [
(hasImax ? "🎬⚠️ IMAX — " : "⚠️ ") + "AVENGERS: DOOMSDAY — SÉANCES PUBLIÉES, VENTE PEUT-ÊTRE OUVERTE",
"Cinéma : Pathé Californie — Casablanca",
"Date : " + date,
"La fenêtre de vente n'est pas fermée, mais la sentinelle ne reconnaît pas le lien ou le statut de Pathé.",
"VÉRIFIE MAINTENANT sur le site ou l'appli Pathé.",
"Séances :"
];
uncertain.slice(0, 10).forEach(function (s) {
lines.push(sentinelleSessionLine_(s) + " — statut Pathé : " + String(s.status).slice(0, 30));
if (s.bookingUrl) lines.push("  Lien : " + s.bookingUrl);
});
if (uncertain.length > 10) lines.push("… et " + (uncertain.length - 10) + " autres séances.");
if (uncertain.some(function (s) { return s.linkUntrusted; })) {
lines.push("Note : un lien hors domaine Pathé a été ignoré par sécurité. Passe par pathe.ma ou l'appli officielle.");
}
lines.push("Fiche officielle : " + DOOMSDAY_SENTINEL.publicPage);
return { subject: (hasImax ? "🎬⚠️ IMAX — vente peut-être ouverte : vérifie MAINTENANT " : "⚠️ DOOMSDAY — séances publiées, vente peut-être ouverte : vérifie MAINTENANT ") + date,
body: lines.join("\n") };
}

function sentinelleHtmlEscape_(t) {
return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Remplace la version de Code.gs : les e-mails urgents sont mis en forme (gros titre rouge, liens cliquables).
function sentinelleSendMail_(props, subject, text) {
var address = props.getProperty(DOOMSDAY_SENTINEL.secretEmail);
if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
throw new Error("ALERT_EMAIL_TO script property not configured");
}
var msg = { to: address, subject: subject, body: text, name: "Sentinelle Doomsday" };
if (/^(🎬|🔁|⚠️|🚨)/.test(String(subject))) {
var lines = String(text).split("\n");
var body = lines.map(function (l) {
return sentinelleHtmlEscape_(l).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');
}).join("<br>");
msg.htmlBody = '<div style="font-family:Arial,sans-serif">' +
'<div style="background:#b00020;color:#fff;font-size:22px;font-weight:bold;padding:14px;border-radius:6px">' +
sentinelleHtmlEscape_(subject) + '</div><div style="font-size:16px;line-height:1.5;padding:12px 4px">' +
body + '</div></div>';
}
MailApp.sendEmail(msg);
}

// Remplace la version de Code.gs : rappels Telegram a chaque cycle ET rappels e-mail
// (a +5, +10, +15, +30, +45, +60 min) tant que "J'ai vu" n'est pas appuye dans Telegram.
// Une panne Telegram ne bloque jamais les paliers e-mail suivants (6, 9, 12).
function sentinelleCriticalReminderTick_(props, nowIso) {
var rec = sentinelleReadJsonProperty_(props, DOOMSDAY_BOOKING_V1.criticalKey, null);
if (!rec || rec.acked) return "NONE";
if (rec.sent >= DOOMSDAY_BOOKING_V1.maxReminders) return "EXHAUSTED";
var now = Date.parse(nowIso), armed = Date.parse(rec.armedAt);
if (!isFinite(now) || !isFinite(armed)) return "INVALID";
if (now - armed < DOOMSDAY_BOOKING_V1.reminderMinGapMs * (rec.sent + 1)) return "WAITING";
if (rec.lastTickAt) {
var lastTick = Date.parse(rec.lastTickAt);
if (isFinite(lastTick) && now - lastTick < DOOMSDAY_BOOKING_V1.reminderMinGapMs) return "WAITING";
}
var chat = String(props.getProperty(DOOMSDAY_SENTINEL.secretChat) || "");
if (chat) {
try {
var updates = sentinelleTelegramApi_(props, "getUpdates", { limit: 100, timeout: 0 });
(Array.isArray(updates) ? updates : []).some(function (u) {
var q = u && u.callback_query, m = u && u.message;
var tapped = q && q.data === "seen:" + rec.nonce && q.from && String(q.from.id) === chat;
var replied = m && m.chat && String(m.chat.id) === chat && typeof m.text === "string" &&
Number(m.date) * 1000 >= armed;
if (!tapped && !replied) return false;
rec.acked = true; rec.ackedAt = nowIso;
if (tapped) {
try { sentinelleTelegramApi_(props, "answerCallbackQuery", { callback_query_id: q.id, text: "OK, rappels arrêtés." }); } catch (_) {}
}
return true;
});
} catch (_) {}
}
var delivered = false;
if (!rec.acked) {
var n = rec.sent + 1, total = DOOMSDAY_BOOKING_V1.maxReminders;
var head = String(rec.summary).split("\n")[0];
if (chat) {
try {
sentinelleTelegramApi_(props, "sendMessage", {
chat_id: chat, disable_web_page_preview: true,
text: "🔁 RAPPEL " + n + "/" + total + "\n" + rec.summary +
"\n\nAppuie sur « J'ai vu » (ou réponds n'importe quoi) pour arrêter les rappels.",
reply_markup: { inline_keyboard: [[{ text: "✅ J'ai vu", callback_data: "seen:" + rec.nonce }]] }
});
delivered = true;
} catch (_) {}
}
var mailDue = DOOMSDAY_IMAX_PATCH.mailReminderSteps.indexOf(n) !== -1;
if (mailDue && typeof MailApp !== "undefined" && typeof MailApp.getRemainingDailyQuota === "function") {
try {
if (MailApp.getRemainingDailyQuota() > DOOMSDAY_IMAX_PATCH.mailQuotaReserve) {
sentinelleSendMail_(props, "🔁 RAPPEL " + n + "/" + total + " — " + head.slice(0, 120),
rec.summary + "\n\nRappel automatique. Pour arrêter : appuie sur « J'ai vu » dans Telegram " +
"(ou réponds n'importe quoi au bot). Sinon les rappels s'arrêtent seuls après une heure.");
delivered = true;
}
} catch (_) {}
}
var hasLaterMailStep = DOOMSDAY_IMAX_PATCH.mailReminderSteps.some(function (step) { return step > n; });
if (delivered || (!mailDue && hasLaterMailStep)) {
rec.sent++;
rec.lastTickAt = nowIso;
}
}
props.setProperty(DOOMSDAY_BOOKING_V1.criticalKey, JSON.stringify(rec));
return rec.acked ? "ACKNOWLEDGED" : delivered ? "REMINDED" : "FAILED";
}
