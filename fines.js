/* Renowize field app — Fines (v1). Owners only (Manage → Fines).
   1. Add a fine: snap the letter (or pick a PDF/photos) and Wiz reads the PCN, reg, issuer, stage, amounts and dates.
      Check it, tap Save. A letter for a PCN that's already on the system is added to that fine as an update.
   2. One card per fine: the next deadline in big text, what to do, and a simple timeline of the stages.
   3. Reminders arrive as push notifications 7, 3 and 1 days before each deadline, on the day, and while overdue.
   4. Forms: the right Traffic Enforcement Centre form (TE13 or PE3, plus TE14 if late) filled in from gov.uk's
      current PDF with the company's details, ready to sign and send to tec@justice.gov.uk.
   5. Driver: suggested from the vehicle's usual driver and who was on a job that day; mark company cost or recharge.
   Server: the "fines" function. */
(function () {
  var KEEP = 5; // fines shown before "See all"
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function gbp(n) { return n === null || n === undefined || n === "" ? "" : "£" + (Number(n) || 0).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function d8(s) { return s ? new Date(s + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; }
  function dtt(s) { if (!s) return ""; var d = new Date(s), t = new Date(); return d.toDateString() === t.toDateString() ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
  function dt(s) { return s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; }
  function days(a, b) { return Math.round((new Date(a + "T12:00:00") - new Date(b + "T12:00:00")) / 86400000); }
  function todayStr() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  var STAGES = [
    ["pcn", "Penalty charge notice", "PCN"], ["nto", "Notice to owner", "Notice to owner"], ["rejection", "Rejection notice", "Rejected"],
    ["charge_cert", "Charge certificate", "Charge cert."], ["order_recovery", "Order for recovery (court)", "Court order"],
    ["warrant", "Warrant / bailiff", "Bailiff"]];
  function stageName(k) { var s = STAGES.filter(function (x) { return x[0] === k; })[0] || (k === "enforcement" ? ["", "Enforcement agent"] : ["", k]); return s[1]; }
  var STATUS = { open: "Open", challenging: "Challenging", paid: "Paid", cancelled: "Cancelled", closed: "Closed" };
  function tecForm(f) {
    var k = f.kind;
    if (k === "police" || k === "private" || k === "other") return null;
    if (k === "parking" || k === "moving_outside" || k === "dart" || k === "caz") return "TE13";
    if (k === "bus_lane") return f.london === false ? "TE13" : "PE3";
    return "PE3";
  }
  function plate(v) { return v ? '<span class="f-plate">' + String(v).replace(/[&<>"]/g, "") + "</span>" : '<span class="f-plate none">No reg</span>'; }
  function stageCls(f) {
    if (!isOpen(f)) return "s-done";
    var st = f.stage || "";
    return /enforce|warrant/.test(st) ? "s-bailiff" : /order/.test(st) ? "s-court" : /charge|cc/.test(st) ? "s-cc" : /nto|owner/.test(st) ? "s-nto" : /reject/.test(st) ? "s-rej" : "s-pcn";
  }
  function isOpen(f) { return f.status === "open" || f.status === "challenging"; }

  var css =
    ".rz-fines .f-top{display:flex;align-items:center;justify-content:space-between;gap:10px}.rz-fines .f-top h2{margin:0}" +
    ".rz-fines .f-gear{width:46px;height:46px;border-radius:12px;border:1.5px solid #C9D3DE;background:#fff;color:var(--rz-navy,#1E3A5C);display:flex;align-items:center;justify-content:center;cursor:pointer;flex:0 0 auto}" +
    ".rz-fines .f-gear svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2}" +
    ".rz-fines .f-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0 4px}" +
    ".rz-fines .f-stat{background:#fff;border:1px solid var(--rz-line2,#E8E3D9);border-radius:18px;padding:12px 12px;text-align:left;cursor:pointer;font:inherit;color:inherit}" +
    ".rz-fines .f-stat b{display:block;font:700 1.45rem 'Archivo',sans-serif;color:var(--rz-navy,#1E3A5C);line-height:1.1}.rz-fines .f-stat span{font-size:.74rem;color:var(--rz-muted,#5A6573)}" +
    ".rz-fines .f-stat.red b{color:#C0392B}.rz-fines .f-stat.amber b{color:#96700F}.rz-fines .f-stat.on{border-color:var(--rz-ink,#1F2A36);box-shadow:0 0 0 1px var(--rz-ink,#1F2A36) inset}" +
    ".rz-fines .f-add{width:100%;margin:12px 0 4px}" +
    ".rz-fines .f-chips{display:flex;gap:8px;margin:12px 0 2px;overflow-x:auto;padding-bottom:2px}.rz-fines .f-chips .chip{white-space:nowrap;flex:0 0 auto}" +
    ".rz-fines .f-row{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--rz-line2,#E8E3D9);cursor:pointer}.rz-fines .f-row:first-child{border-top:0}" +
    ".rz-fines .f-row .main{flex:1;min-width:0}.rz-fines .f-row .t{font-family:'Instrument Sans',sans-serif;font-weight:600;font-size:1rem;color:var(--rz-ink,#1F2A36);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".rz-fines .f-row .m{font-size:.82rem;color:var(--rz-muted,#5A6573);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
    ".rz-fines .f-row .r{text-align:right;white-space:nowrap;font:700 .95rem 'Archivo',sans-serif;color:var(--rz-ink,#1F2A36)}" +
    ".f-due.pill{margin-top:6px;background:#E7EDF4;color:#3E6FA5}" +
    ".f-due.amber{background:#F6EDD9;color:#96700F}.f-due.red{background:#FDF3F1;color:#C0392B}.f-due.green{background:#E3EFE7;color:#2E7D4F}.f-due.grey{background:#E5E9EE;color:#1E3A5C}" +
    ".rz-fines .f-more{border:0;background:none;color:var(--rz-navy,#1E3A5C);font-weight:600;font-size:.85rem;padding:10px 0 2px;cursor:pointer;font-family:'Instrument Sans',sans-serif}" +
    ".rz-fines .card.jobhero .k{font-size:.74rem;font-weight:600;letter-spacing:.02em;color:#B7C8DA}" +
    ".rz-fines .card.jobhero .big{font:600 1.55rem 'Archivo',sans-serif;color:#fff;margin:6px 0 2px;line-height:1.2}.rz-fines .card.jobhero .big.red{color:#FFB4A9}.rz-fines .card.jobhero .big.amber{color:#F6D58E}.rz-fines .card.jobhero .big.green{color:#A8E0BC}" +
    ".rz-fines .card.jobhero .act{font-size:.92rem;color:#DCE6F0;margin-top:4px;line-height:1.4}.rz-fines .card.jobhero .amt{font:700 1.15rem 'Archivo',sans-serif;color:#fff;margin-top:8px}.rz-fines .card.jobhero .hint{color:#B7C8DA}" +
    ".rz-fines .f-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.rz-fines .f-btns .btn{width:100%}.rz-fines .card.jobhero .steps{margin-top:14px}.rz-fines .steps{gap:6px}.rz-fines .steps .step{cursor:default;min-width:0;flex:1 1 calc(33.3% - 6px);padding:6px 4px;font-size:.7rem;white-space:nowrap}" +
    ".rz-fines .f-kv{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--rz-line2,#E8E3D9);font-size:.9rem}.rz-fines .f-kv:first-of-type{border-top:0}" +
    ".rz-fines .f-kv span:first-child{color:var(--rz-muted,#5A6573)}.rz-fines .f-kv span:last-child{text-align:right;color:var(--rz-ink,#1F2A36);font-weight:500}" +
    ".rz-fines .f-lets{display:flex;gap:8px;overflow-x:auto;padding:4px 0}.rz-fines .f-lets a{flex:0 0 auto;width:74px;height:96px;border-radius:10px;border:1px solid #E3DED3;background:#F7F5F0 center/cover no-repeat;display:flex;align-items:flex-end;justify-content:center;font-size:.62rem;color:#5A6573;text-decoration:none;padding-bottom:4px}" +
    ".rz-fines .f-hist{font-size:.86rem;color:var(--rz-ink,#1F2A36);padding:9px 0;border-top:1px solid var(--rz-line2,#E8E3D9)}.rz-fines .f-hist:first-child{border-top:0}.rz-fines .f-hist small{display:block;color:var(--rz-muted,#5A6573);font-size:.74rem;margin-top:2px}" +
    ".f-seg{display:flex;gap:8px;flex-wrap:wrap}" +
    ".f-seg .chip{flex:1 1 0;min-width:0;cursor:pointer;font-family:'Instrument Sans',sans-serif}" +
    ".rz-fines .f-del{border:0;background:none;color:#C0392B;font-weight:600;font-size:.85rem;padding:14px 0 4px;cursor:pointer;font-family:'Instrument Sans',sans-serif}" +
    ".f-ov{font-family:'Instrument Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased}.f-ov input,.f-ov select,.f-ov textarea,.f-ov button{font-family:inherit}.f-ov .overlaycard{color:var(--rz-ink,#1F2A36)}.f-ov .overlaycard .row-top{margin-bottom:12px}.f-ov .f-two{display:flex;gap:10px}.f-ov .f-two>div{flex:1;min-width:0}.f-ov input,.f-ov select,.f-ov textarea{width:100%;box-sizing:border-box}.f-ov label{margin-top:10px}" +
    ".f-ov .f-err{color:#8A2F2F;font-size:.85rem;margin-top:10px}.f-ov .f-actions{display:flex;gap:8px;margin-top:16px}.f-ov .f-actions .btn{flex:1}" +
    ".f-ov .f-note{background:var(--rz-ground,#F7F5F0);border:1px solid var(--rz-line2,#E8E3D9);border-radius:14px;padding:10px 12px;font-size:.84rem;color:var(--rz-ink,#1F2A36);margin-top:10px;line-height:1.45}" +
    ".f-ov .f-note.warn{background:#FFF6E5;border-color:#F1D9A6;color:#6B4A00}.f-ov .f-note.ok{background:#E3EFE7;border-color:#C9E2D2;color:#2E7D4F}" +
    ".f-ov .f-opt{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border:1px solid var(--rz-line,#E3DED3);border-radius:14px;background:#fff;margin-top:8px;cursor:pointer;font-size:.9rem;line-height:1.35;color:var(--rz-ink,#1F2A36)}" +
    ".f-ov .f-opt.on{border-color:var(--rz-ink,#1F2A36);box-shadow:0 0 0 1px var(--rz-ink,#1F2A36) inset}.f-ov .f-opt input{width:18px;height:18px;min-height:0;padding:0;border:0;border-radius:0;margin:2px 0 0;flex:0 0 18px;accent-color:var(--rz-navy,#1E3A5C)}.f-ov .f-opt b{display:block;font-weight:600}" +
    ".f-ov .f-drop{border:1px dashed var(--rz-line,#E3DED3);background:var(--rz-ground,#F7F5F0);border-radius:18px;padding:20px 14px;text-align:center;color:var(--rz-muted,#5A6573);font-size:.88rem;margin-top:6px}" +
    ".f-ov .f-drop .btn{margin-top:10px;width:100%}.f-ov .f-thumbs{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}" +
    ".f-ov .f-thumbs span{width:56px;height:72px;border-radius:8px;background:#EEF0F2 center/cover no-repeat;display:flex;align-items:center;justify-content:center;font-size:.6rem;color:#5A6573}" +
    ".f-ov .f-spin{width:34px;height:34px;border-radius:50%;border:3px solid #E7EDF4;border-top-color:var(--rz-navy,#1E3A5C);animation:fSpin 1s linear infinite;margin:18px auto 10px}" +
    ".f-ov details summary{cursor:pointer;font-weight:600;font-size:.88rem;margin-top:14px;color:var(--rz-navy,#1E3A5C)}" +
    ".f-ov .f-vrow{display:flex;gap:8px;align-items:center;margin-top:8px}.f-ov .f-vrow input{flex:1}.f-ov .f-vrow select{flex:1}.f-ov .f-vrow button{flex:0 0 auto;border:0;background:none;color:#B3261E;font-size:1.3rem;cursor:pointer;padding:0 4px}" +
    ".rz-fines .f-imp{display:flex;gap:8px;margin-top:12px;align-items:stretch}.rz-fines .f-imp .btn{flex:1;margin:0}" +
    ".rz-fines .f-strip{display:flex;align-items:center;gap:10px;background:#FFF6E5;border:1px solid #F1D9A6;border-radius:18px;padding:12px 14px;margin-top:10px;font-size:.86rem;color:var(--rz-ink,#1F2A36);cursor:pointer}" +
    ".rz-fines .f-strip b{color:var(--rz-ink,#1F2A36)}.rz-fines .f-strip .go{margin-left:auto;color:var(--rz-navy,#1E3A5C);font-weight:700}" +
    ".rz-fines .f-bar{height:8px;border-radius:99px;background:#E7EDF4;overflow:hidden;margin:10px 0 4px}.rz-fines .f-bar i{display:block;height:100%;background:var(--rz-navy,#1E3A5C);border-radius:99px;transition:width .4s}" +
    ".rz-fines .f-up{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px;margin-top:10px}" +
    ".rz-fines .f-up span{aspect-ratio:3/4;border-radius:6px;background:#EEF0F2 center/cover no-repeat;position:relative}" +
    ".rz-fines .f-up span.wait,.rz-fines .f-up span.go,.rz-fines .f-up span.retry{opacity:.45}.rz-fines .f-up span.bad{outline:2px solid #B3261E}.rz-fines .f-up span.ok:after{content:'\\2713';position:absolute;right:2px;bottom:1px;font-size:.6rem;color:#fff;background:#1F6B3A;border-radius:50%;width:13px;height:13px;text-align:center;line-height:13px}" +
    ".rz-fines .f-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.rz-fines .f-sum div{background:var(--rz-ground,#F7F5F0);border:1px solid var(--rz-line2,#E8E3D9);border-radius:14px;padding:10px 6px;text-align:center;font-size:.74rem;color:var(--rz-muted,#5A6573)}.rz-fines .f-sum b{display:block;font:700 1.2rem 'Archivo',sans-serif;color:var(--rz-navy,#1E3A5C)}" +
    ".rz-fines .f-rev{padding:12px 0;border-top:1px solid var(--rz-line2,#E8E3D9)}.rz-fines .f-rev:first-of-type{border-top:0}.rz-fines .f-rev .why{font-size:.8rem;color:#96700F;margin-top:4px}" +
    ".rz-fines .f-rev .pics{display:flex;gap:6px;margin-top:8px}.rz-fines .f-rev .pics a{width:54px;height:70px;border-radius:8px;background:#EEF0F2 center/cover no-repeat;display:block}" +
    ".rz-fines .f-rev .btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}" +
    ".rz-fines .f-refs{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.rz-fines .f-refs span{background:#E7EDF4;border-radius:999px;padding:3px 10px;font-size:.72rem;font-weight:600;color:#3E6FA5}" +
    ".rz-fines .f-lgrp{flex:0 0 auto;display:flex;flex-direction:column;gap:4px}.rz-fines .f-lgrp small{font-size:.62rem;color:#5A6573;max-width:150px}" +
    ".rz-fines .f-lgrp .pp{display:flex;gap:4px}.rz-fines .f-lets .pp a{width:56px;height:74px}" +
    ".f-ov .f-pick{max-height:46vh;overflow:auto;margin-top:8px}.f-ov .f-pick .f-opt{margin-top:6px}" +
    "@keyframes fSpin{to{transform:rotate(360deg)}}";
  // navy operations board look (v2): navy total, number plates, stage pills, table + side-by-side on computers
  css +=
    ".rz-fines .f-top{align-items:flex-end;flex-wrap:wrap}.rz-fines .f-tt{min-width:0}.rz-fines .f-sub{margin:2px 0 0;font-size:.85rem;color:var(--rz-muted,#5A6573)}" +
    ".rz-fines .f-acts{display:flex;gap:8px;align-items:center}.rz-fines .f-acts .btn{margin:0;width:auto;min-height:44px}.rz-fines .f-gear{width:44px;height:44px;border:1.5px solid var(--rz-line,#E3DED3)}" +
    ".rz-fines .f-stats{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.rz-fines .f-stat:not(.hero){padding:12px}.rz-fines .f-stat:not(.hero) span:last-child{display:none}" +
    ".rz-fines .f-stat{border:0;border-radius:16px;box-shadow:var(--rz-shadow);padding:14px 16px;display:flex;flex-direction:column;gap:2px}" +
    ".rz-fines .f-stat span{font-size:.76rem}.rz-fines .f-stat b{font:800 1.5rem 'Archivo',sans-serif;color:var(--rz-ink,#1F2A36)}" +
    ".rz-fines .f-stat.red b{color:#A4281D}.rz-fines .f-stat.amber b{color:#9A4A12}" +
    ".rz-fines .f-stat.hero{grid-column:1/-1;background:var(--rz-navy,#1E3A5C);color:#fff}.rz-fines .f-stat.hero span{color:#C9D4E2}.rz-fines .f-stat.hero b{color:#fff;font-size:1.9rem}" +
    ".rz-fines .f-stat.on{box-shadow:0 0 0 2px var(--rz-clay,#C2693F)}" +
    ".f-plate{display:inline-block;font:700 .78rem 'Instrument Sans',sans-serif;letter-spacing:.06em;background:#FCE9A6;color:#1F2A36;border-radius:6px;padding:3px 8px;white-space:nowrap}.f-plate.none{background:#EFEBE3;color:#5A6573;letter-spacing:0;font-weight:600}" +
    ".rz-fines .f-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:start}.rz-fines .f-row .main{grid-column:1}.rz-fines .f-row .r{grid-column:2;grid-row:1}" +
    ".rz-fines .f-row .tags{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;align-items:center}.rz-fines .f-row .tags .pill{margin:0}.rz-fines .f-row.on{background:#FBF1EB}" +
    ".f-stage.pill{background:#EAF0F7;color:#3E6FA5}.f-stage.s-nto{background:#F6EDD9;color:#7A5A0C}.f-stage.s-cc{background:#FCEFE3;color:#9A4A12}.f-stage.s-court{background:#FBE9E7;color:#A4281D}" +
    ".f-stage.s-bailiff{background:#F3E1F0;color:#7B2A6B}.f-stage.s-rej{background:#E9ECF0;color:#1E3A5C}.f-stage.s-done{background:#E6F2EA;color:#2E7D4F}" +
    ".rz-fines .f-th{display:none}" +
    ".f-ov .sig-box{margin-top:10px}.f-ov .sig-c{display:block;width:100%;height:160px;border:1.5px dashed #C9C2B4;border-radius:14px;background:#fff;touch-action:none;cursor:crosshair}" +
    ".f-ov .sig-bar{display:flex;justify-content:space-between;align-items:center;font-size:.78rem;color:var(--rz-muted,#5A6573);margin-top:4px}.f-ov .sig-clear{border:0;background:none;color:var(--rz-clay,#C2693F);font-weight:700;cursor:pointer;font-family:inherit}" +
    ".f-ov .sig-h{margin:20px 0 6px;font-size:1rem}.f-ov .sig-list{margin:4px 0 0;padding-left:18px;font-size:.86rem;line-height:1.6;max-height:140px;overflow:auto}.f-ov .s-decl,.f-ov .s-wit{-webkit-appearance:checkbox;appearance:auto;width:20px;height:20px;min-height:0;flex:0 0 20px;margin:2px 0 0}" +
    ".rz-fines .f-tools{flex-wrap:wrap}.rz-fines .f-tools .btn{flex:1 1 0;min-width:0;padding:0 10px}" +
    ".rz-fines .f-mrow{display:flex;gap:12px;align-items:flex-start;padding:12px 16px;border-top:1px solid #F0ECE4;cursor:pointer}.rz-fines .f-mrow:first-child{border-top:0}.rz-fines .f-mrow:hover{background:var(--rz-ground,#F7F5F0)}" +
    ".rz-fines .f-mrow.sm{padding:10px 0}.rz-fines .f-mrow .dir{width:30px;height:30px;flex:0 0 30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;background:#E7EDF4;color:#1E3A5C}.rz-fines .f-mrow .dir.out{background:#FBF1EB;color:#C2693F}" +
    ".rz-fines .f-mrow .mm{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.rz-fines .f-mrow .mt{display:flex;justify-content:space-between;gap:10px}.rz-fines .f-mrow .mt b{font-weight:600;font-size:.92rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rz-fines .f-mrow small{color:var(--rz-muted,#5A6573);font-size:.75rem;white-space:nowrap}" +
    ".rz-fines .f-mrow .ms{font-size:.9rem;color:var(--rz-ink,#1F2A36)}.rz-fines .f-mrow .mp{font-size:.8rem;color:var(--rz-muted,#5A6573);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rz-fines .f-mrow .mx{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}" +
    ".rz-fines .f-mrow.unread .mt b,.rz-fines .f-mrow.unread .ms{font-weight:800}.rz-fines .f-mrow.unread .dir{background:var(--rz-navy,#1E3A5C);color:#fff}" +
    ".f-ov .f-mhead{font-size:.85rem;color:var(--rz-muted,#5A6573);line-height:1.5;margin-bottom:10px}.f-ov .f-mhead b{color:var(--rz-ink,#1F2A36)}" +
    ".f-ov .f-mbody{white-space:pre-wrap;font-size:.92rem;line-height:1.5;background:var(--rz-ground,#F7F5F0);border-radius:14px;padding:14px;max-height:50vh;overflow:auto;color:var(--rz-ink,#1F2A36);overflow-wrap:anywhere}" +
    ".f-ov .f-matt{display:flex;flex-direction:column;gap:6px}.f-ov .f-matt a{color:var(--rz-navy,#1E3A5C);font-weight:600;text-decoration:none}.f-ov .f-mfines{display:flex;gap:6px;flex-wrap:wrap}" +
    ".rz-fines .f-tools{display:flex;gap:8px;margin-top:10px}.rz-fines .f-tools .btn{flex:1;margin:0}.f-cnt{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 7px;border-radius:999px;background:var(--rz-clay,#C2693F);color:#fff;font-size:.72rem;font-weight:700}.f-cnt.grey{background:#EFEBE3;color:#5A6573}" +
    ".rz-fines .f-steps ol{margin:8px 0 0;padding-left:20px;font-size:.88rem;line-height:1.5;color:var(--rz-ink,#1F2A36)}" +
    ".rz-fines .f-crow{display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid #F0ECE4;font-size:.9rem;color:var(--rz-ink,#1F2A36);margin:0}.rz-fines .f-crow:first-of-type{border-top:0}.rz-fines .f-crow.done{opacity:.75}" +
    ".rz-fines .f-crow input,.rz-fines .c-send input,.f-ov .d-ag{-webkit-appearance:checkbox;appearance:auto;width:20px;height:20px;min-height:0;padding:0;margin:0;border:0;flex:0 0 20px;accent-color:var(--rz-navy,#1E3A5C)}" +
    ".rz-fines .f-note{background:var(--rz-ground,#F7F5F0);border-radius:14px;padding:12px 14px;font-size:.88rem;line-height:1.45;margin:12px 0;color:var(--rz-ink,#1F2A36)}.rz-fines .f-note.warn{background:#FFF6E5;color:#6B4A00}.rz-fines .f-note a{color:inherit;font-weight:700}" +
    ".rz-fines .c-send .f-opt{display:flex;gap:10px;align-items:flex-start;font-size:.9rem;color:var(--rz-ink,#1F2A36)}.rz-fines .c-send .f-opt b{display:block}.rz-fines .c-sp{width:20px;flex:0 0 20px}.rz-fines .c-main{flex:1;min-width:0;line-height:1.6}.rz-fines .c-amt{font:800 .95rem 'Archivo',sans-serif;white-space:nowrap}" +
    ".rz-fines .f-btnrow{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.rz-fines .c-why{width:100%;box-sizing:border-box;font-size:.92rem;line-height:1.5}" +
    ".rz-fines .card.jobhero .steps .step{white-space:normal;line-height:1.2;min-width:0;flex:1 1 calc(33.3% - 6px);padding:4px}" +
    ".rz-fines .f-row .f-stage{white-space:normal;line-height:1.25}" +
    "@media (min-width:1024px){" +
    ".rz-fines .f-top h2{font-size:1.9rem}" +
    ".rz-fines .f-stats{grid-template-columns:minmax(0,1.3fr) repeat(3,minmax(0,1fr));gap:16px}.rz-fines .f-stat,.rz-fines .f-stat:not(.hero){padding:18px 22px}.rz-fines .f-stat:not(.hero) span:last-child{display:block}.rz-fines .f-stat.hero{grid-column:auto}.rz-fines .f-stat b{font-size:1.75rem}.rz-fines .f-stat.hero b{font-size:2.1rem}" +
    ".rz-fines .f-table{padding:6px 0}.rz-fines .f-th{display:grid;grid-template-columns:minmax(0,1.6fr) 110px 150px 170px 110px;gap:14px;padding:10px 20px;font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--rz-muted,#5A6573);border-bottom:1px solid var(--rz-line,#E3DED3)}" +
    ".rz-fines .f-th span:last-child{text-align:right}" +
    ".rz-fines .f-row{grid-template-columns:minmax(0,1.6fr) 110px 150px 170px 110px;gap:14px;align-items:center;padding:14px 20px;border-top:1px solid #F0ECE4}" +
    ".rz-fines .f-row:hover{background:var(--rz-ground,#F7F5F0)}.rz-fines .f-row.on{background:#FBF1EB;box-shadow:inset 4px 0 0 var(--rz-clay,#C2693F)}" +
    ".rz-fines .f-row .main,.rz-fines .f-row .r{grid-column:auto;grid-row:auto}.rz-fines .f-row .tags{display:contents}.rz-fines .f-row .r{font-size:1rem;font-weight:800}" +
    ".rz-fines .f-row .f-plate{justify-self:start}.rz-fines .f-row .f-stage,.rz-fines .f-row .f-due{justify-self:start;max-width:100%;overflow:hidden;text-overflow:ellipsis}" +
    ".rz-fines .f-more{margin:0 20px}" +
    ".rz-fines .f-split{display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:22px;align-items:start}" +
    ".rz-fines .f-split .f-l>.back{display:none}" +
    ".rz-fines .f-split .f-th,.rz-fines .f-split .f-row{grid-template-columns:minmax(0,1.4fr) 104px 140px 100px}.rz-fines .f-split .f-th span:nth-child(4),.rz-fines .f-split .f-row .f-due{display:none}" +
    ".rz-fines .f-split .f-stats{grid-template-columns:minmax(0,1.3fr) repeat(3,minmax(0,1fr))}" +
    ".rz-fines .f-split .f-d{position:sticky;top:84px;max-height:calc(100vh - 104px);overflow-y:auto;border-radius:20px}" +
    ".rz-fines .f-split .f-d .back{padding:0 0 10px}" +
    ".rz-fines .f-split .f-d .f-btns{grid-template-columns:1fr 1fr}" +
    ".rz-fines:has(> .card.jobhero){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}.rz-fines:has(> .card.jobhero)>*{margin:0!important;min-width:0}" +
    ".rz-fines:has(> .card.jobhero)>.back,.rz-fines:has(> .card.jobhero)>.card.jobhero{grid-column:1/-1}" +
    "}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  // ---------- shared bits ----------
  function overlay(html) {
    var ov = document.createElement("div"); ov.className = "overlay f-ov";
    ov.innerHTML = '<div class="overlaycard">' + html + "</div>";
    document.body.appendChild(ov);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    ov.close = function () { ov.remove(); document.body.style.overflow = prev; };
    ov.onclick = function (e) { if (e.target === ov || (e.target.closest && e.target.closest(".f-x"))) ov.close(); };
    ov.q = function (s) { return ov.querySelector(s); };
    ov.err = function (m) { var g = ov.q(".f-err"); if (g) { g.textContent = m || ""; g.hidden = !m; } };
    return ov;
  }
  function head(title) { return '<div class="row-top"><h3 style="margin:0">' + esc(title) + '</h3><button class="ph-x inline f-x" aria-label="Close">×</button></div>'; }
  function dueInfo(f, today) {
    if (f.status === "paid") return { cls: "green", text: "Paid" + (f.paid_on ? " " + d8(f.paid_on) : "") };
    if (f.status === "cancelled") return { cls: "green", text: "Cancelled" };
    if (f.status === "closed") return { cls: "grey", text: "Closed" };
    if (!f.next_deadline) return { cls: "grey", text: "No date set" };
    var n = days(f.next_deadline, today);
    if (n < 0) return { cls: "red", text: "Overdue " + (-n) + " day" + (n === -1 ? "" : "s"), n: n };
    if (n === 0) return { cls: "red", text: "Due today", n: 0 };
    if (n <= 7) return { cls: "amber", text: "Due in " + n + " day" + (n === 1 ? "" : "s"), n: n };
    return { cls: "", text: "Due " + d8(f.next_deadline), n: n };
  }
  function isHeic(file) { return /hei[cf]/i.test(file.type || "") || /\.hei[cf]$/i.test(file.name || ""); }
  var heicLib = null;
  function heicToJpeg(file) {
    if (!heicLib) heicLib = new Promise(function (ok, bad) {
      var sc = document.createElement("script"); sc.src = "heic-to.min.js";
      sc.onload = function () { window.HeicTo ? ok(window.HeicTo) : bad(new Error("The iPhone photo converter didn't load.")); };
      sc.onerror = function () { heicLib = null; bad(new Error("Couldn't load the iPhone photo converter — check your connection.")); };
      document.head.appendChild(sc);
    });
    return heicLib.then(function (H) { return H({ blob: file, type: "image/jpeg", quality: 0.85 }); })
      .catch(function (e) { throw new Error("Couldn't convert that iPhone photo (" + ((e && e.message) || e) + ")."); });
  }
  // shrink phone photos before sending (keeps them readable, well under upload limits)
  function readFiles(files) {
    return Promise.all(Array.prototype.slice.call(files, 0, 4).map(function (file) {
      return new Promise(function (ok, bad) {
        var fr = new FileReader();
        fr.onerror = function () { bad(new Error("Couldn't open that file.")); };
        fr.onload = function () {
          var src = String(fr.result);
          if (file.type === "application/pdf") { if (file.size > 8e6) return bad(new Error("That PDF is too big — under 8 MB please.")); return ok(src); }
          var img = new Image();
          img.onload = function (ev, other) {
            var im = other || img;
            var max = 1700, w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, max / Math.max(w, h));
            var c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
            c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
            ok(c.toDataURL("image/jpeg", 0.78));
          };
          img.onerror = function () {
            // iPhone photos copied to a computer are HEIC, which Chrome/Edge/Firefox can't open: convert them here first
            if (!isHeic(file)) return bad(new Error("Couldn't read that photo — try JPG or PNG."));
            heicToJpeg(file).then(function (blob) {
              var u = URL.createObjectURL(blob), i2 = new Image();
              i2.onload = function () { URL.revokeObjectURL(u); img.onload.call(i2, null, i2); };
              i2.onerror = function () { URL.revokeObjectURL(u); bad(new Error("Couldn't convert that iPhone (HEIC) photo.")); };
              i2.src = u;
            }, function (e) { bad(e); });
          };
          img.src = src;
        };
        fr.readAsDataURL(file);
      });
    }));
  }
  function savePdf(b64, name) {
    var bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    var file = new File([u8], name, { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: name }).catch(function () {});
    var a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }

  // a push notification opened the app on a fine: /?fines=<id>
  var wantId = null;
  try {
    var qs = new URLSearchParams(location.search), fid = qs.get("fines");
    if (fid) {
      wantId = fid; history.replaceState(null, "", location.pathname);
      var tries = 0, t = setInterval(function () {
        if (window.__rzGo && document.querySelector(".nav")) { clearInterval(t); window.__rzGo("fines"); }
        else if (++tries > 60) clearInterval(t);
      }, 250);
    }
  } catch (e) {}

  // bulk-import uploads: kept outside the screen so they survive the app re-drawing it
  var UP = { batchId: null, items: [], busy: 0, poll: null, wasBusy: false, redraw: null, refresh: null, onFiles: null };
  try { UP.batchId = localStorage.getItem("rzFinesBatch") || null; } catch (e) {}
  function picker(accept, multi, camera) {
    var inp = document.createElement("input");
    inp.type = "file"; inp.accept = accept; if (multi) inp.multiple = true; if (camera) inp.setAttribute("capture", "environment");
    inp.style.cssText = "position:fixed;left:-9999px;width:1px;height:1px;opacity:0";
    inp.addEventListener("change", function () {
      var files = Array.prototype.slice.call(inp.files || []);
      inp.value = "";
      if (files.length && UP.onFiles) UP.onFiles(files);
    });
    (document.body || document.documentElement).appendChild(inp);
    return inp;
  }
  var PICK_CAM, PICK_GALLERY;
  var pillEl = null;
  function updatePill() {
    var items = UP.items, left = items.filter(function (i) { return i.state !== "ok"; }).length, ok = items.length - left;
    var onImport = UP.isOnImport && UP.isOnImport();
    var show = items.length && !onImport && (left || UP.sorting);
    if (!show) { if (pillEl) pillEl.style.display = "none"; return; }
    if (!pillEl) {
      pillEl = document.createElement("button"); pillEl.className = "rz-upload-pill";
      pillEl.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:65;" +
        "display:flex;align-items:center;gap:10px;max-width:calc(100% - 32px);padding:10px 16px;border:0;border-radius:999px;background:#1E3A5C;color:#fff;" +
        "font:600 .85rem 'Instrument Sans',system-ui,sans-serif;box-shadow:0 8px 24px rgba(20,40,62,.3);cursor:pointer;white-space:nowrap";
      pillEl.onclick = function () { UP.wantImport = true; if (UP.showImport && UP.showImport()) return; if (window.__rzGo) window.__rzGo("fines"); };
      document.body.appendChild(pillEl);
    }
    pillEl.style.display = "flex";
    var bad = items.filter(function (i) { return i.state === "bad"; }).length;
    pillEl.innerHTML = '<span style="width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;animation:fSpin 1s linear infinite"></span>' +
      (left ? "Uploading fines " + ok + " of " + items.length + (bad ? " · retrying " + bad : "") : "Sorting your fines…");
  }
  UP.updatePill = updatePill;
  // the phone pauses web apps in the background; pick the uploads straight back up when the app is opened again
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") return;
    UP.items.forEach(function (i) { if (i.state === "retry") i.state = "wait"; });
    if (UP.pump) UP.pump();
  });
  // listing HEIC lets iPhones hand over the original photos straight away instead of converting each one to JPEG first
  // (with dozens selected that conversion makes the picker's tick look frozen); the app shrinks and converts them itself
  var IMG_TYPES = "image/heic,image/heif,image/jpeg,image/png,image/webp";
  var PICK_PDF;
  function pickers() { if (!PICK_CAM) { PICK_CAM = picker("image/*", false, true); PICK_GALLERY = picker(IMG_TYPES, true, false); PICK_PDF = picker("application/pdf", true, false); } }
  // split scanned PDFs into single pages (pdf-lib is loaded only when needed)
  var pdfLib = null;
  function loadPdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (pdfLib) return pdfLib;
    pdfLib = new Promise(function (ok, bad) {
      var sc = document.createElement("script"); sc.src = "pdf-lib.min.js";
      sc.onload = function () { ok(window.PDFLib); }; sc.onerror = function () { pdfLib = null; bad(new Error("Couldn't load the PDF tools — check your connection.")); };
      document.head.appendChild(sc);
    });
    return pdfLib;
  }
  // scanned PDFs are split one page at a time as each page is uploaded, with only one PDF open at once -
  // splitting everything up front used more memory than an iPhone allows and made it close the app
  var pdfOpen = { file: null, doc: null, loading: null };
  function openPdf(file) {
    if (pdfOpen.file === file && (pdfOpen.doc || pdfOpen.loading)) return pdfOpen.doc ? Promise.resolve(pdfOpen.doc) : pdfOpen.loading;
    pdfOpen = { file: file, doc: null, loading: null };
    var me = pdfOpen;
    me.loading = Promise.all([loadPdfLib(), file.arrayBuffer()]).then(function (r) {
      return r[0].PDFDocument.load(r[1], { ignoreEncryption: true, updateMetadata: false });
    }).then(function (doc) { me.doc = doc; me.loading = null; return doc; }, function (e) { if (pdfOpen === me) pdfOpen = { file: null, doc: null, loading: null }; throw e; });
    return me.loading;
  }
  function closePdf(file) { if (pdfOpen.file === file) pdfOpen = { file: null, doc: null, loading: null }; }
  function pdfPage(file, i) {
    return openPdf(file).then(function (src) {
      return window.PDFLib.PDFDocument.create().then(function (one) {
        return one.copyPages(src, [i]).then(function (pg) { one.addPage(pg[0]); return one.saveAsBase64(); });
      });
    }).then(function (b64) { return "data:application/pdf;base64," + b64; });
  }

  function mount(el) {
    var uid = el.getAttribute("data-uid");
    var token = window.__rzToken && window.__rzToken(uid);
    if (!token) { window.__rzRelogin(el, "Fines"); return; }
    var S = { fines: [], kinds: {}, grounds: {}, settings: {}, vehicles: [], team: [], today: todayStr(), filter: "open", stat: "", search: "", open: null, showAll: false, view: "list", imp: null };
    function mcall(b) {
      b.token = token;
      return window.__rzInvoke("finesmail", b).then(function (r) {
        if (!r || !r.success) { if (r && r.relogin) { window.__rzRelogin(el, "Fines"); } throw new Error((r && r.error) || "Couldn't reach the mailbox."); }
        return r;
      });
    }
    function scall(b) {
      b.token = token;
      return window.__rzInvoke("finessign", b).then(function (r) {
        if (!r || !r.success) { if (r && r.relogin) { window.__rzRelogin(el, "Fines"); } throw new Error((r && r.error) || "Couldn't reach the server."); }
        return r;
      });
    }
    function loadMail(then) {
      return mcall({ action: "list" }).then(function (r) { S.mail = r.mail || []; S.unread = r.unread || 0; S.mailAt = r.last_check; if (then) then(); }).catch(function () {});
    }
    function call(b) {
      b.token = token;
      return window.__rzInvoke("fines", b).then(function (r) {
        if (!r || !r.success) { if (r && r.relogin) { window.__rzRelogin(el, "Fines"); } throw new Error((r && r.error) || "Couldn't reach the server."); }
        return r;
      });
    }
    function load() {
      if (up.items.some(function (i) { return i.state !== "ok"; }) || up.wantImport) S.view = "import";
      up.wantImport = false;
      el.innerHTML = '<div class="f-top"><h2>Fines</h2></div><p class="hint">Loading…</p>';
      call({ action: "list" }).then(function (r) {
        S.fines = r.fines || []; S.kinds = r.kinds || {}; S.grounds = r.grounds || {}; S.settings = r.settings || {};
        S.vehicles = r.vehicles || []; S.team = r.team || []; S.today = r.today || todayStr(); S.drivers = r.drivers || []; S.mailOn = !!r.mail; setTimeout(function () { loadMail(function () { if (S.view === "list" && !S.open) relist(); else if (S.view === "mail") drawMail(); }); }, 0);
        if (wantId && S.fines.some(function (f) { return f.id === wantId; })) { S.open = wantId; }
        wantId = null;
        draw();
        refreshImport();
      }).catch(function (e) { el.innerHTML = '<div class="card"><h2 style="margin-top:0">Fines</h2><p class="hint">' + esc(e.message) + '</p><div class="btnrow"><button class="btn primary f-retry">Try again</button></div></div>'; var b = el.querySelector(".f-retry"); if (b) b.onclick = load; });
    }
    function upsert(f) {
      var i = S.fines.findIndex(function (x) { return x.id === f.id; });
      if (i >= 0) S.fines[i] = f; else S.fines.unshift(f);
      S.fines.sort(function (a, b) {
        var ao = isOpen(a) ? 0 : 1, bo = isOpen(b) ? 0 : 1; if (ao !== bo) return ao - bo;
        return String(a.next_deadline || "9999").localeCompare(String(b.next_deadline || "9999"));
      });
    }
    function byId(id) { return S.fines.filter(function (f) { return f.id === id; })[0]; }
    function wide() { return window.matchMedia && window.matchMedia("(min-width: 1180px)").matches; }
    function draw() { setTimeout(updatePill, 0); if (S.view === "mail") drawMail(); else if (S.view === "court") drawCourt(); else if (S.view === "import") drawImport(); else if (S.open && byId(S.open)) { if (wide()) drawSplit(byId(S.open)); else drawFine(byId(S.open)); } else { S.open = null; drawList(); } window.scrollTo(0, 0); }
    // computer: the list stays on the left and the open fine shows beside it
    function drawSplit(f) {
      var root = el;
      root.innerHTML = '<div class="f-split"><div class="f-l"></div><div class="f-d"></div></div>';
      try { el = root.querySelector(".f-l"); drawList(); el = root.querySelector(".f-d"); drawFine(f); } finally { el = root; }
      var b = root.querySelector(".f-d .f-back"); if (b) b.textContent = "✕ Close";
    }
    function relist() { if (S.view !== "import" && S.open && byId(S.open) && wide()) drawSplit(byId(S.open)); else drawList(); }

    // ---------- list ----------
    function drawList() {
      var open = S.fines.filter(isOpen);
      var week = open.filter(function (f) { var d = f.next_deadline && days(f.next_deadline, S.today); return d !== null && d !== undefined && d >= 0 && d <= 7; });
      var over = open.filter(function (f) { return f.next_deadline && days(f.next_deadline, S.today) < 0; });
      var court = open.filter(function (f) { return /order|warrant|enforce/.test(f.stage || ""); });
      var owed = open.reduce(function (s, f) { return s + (Number(f.amount_due) || 0); }, 0);
      var q = S.search.trim().toLowerCase();
      var list = S.fines.filter(function (f) {
        if (S.stat === "week" && week.indexOf(f) < 0) return false;
        if (S.stat === "over" && over.indexOf(f) < 0) return false;
        if (S.stat === "owed" && !isOpen(f)) return false;
        if (S.stat === "court" && court.indexOf(f) < 0) return false;
        if (!S.stat) {
          if (S.filter === "open" && !isOpen(f)) return false;
          if (S.filter === "done" && isOpen(f)) return false;
          if (S.filter === "driver" && f.recharge !== "driver") return false;
        }
        var qn = q.replace(/[^a-z0-9]/g, "");
        return !q || [f.pcn, f.vrm, f.issuer, f.location, f.driver_name, f.agent, f.agent_ref].join(" ").toLowerCase().indexOf(q) >= 0 || (qn && (f.refs || []).join(" ").toLowerCase().indexOf(qn) >= 0);
      });
      var shown = S.showAll ? list : list.slice(0, KEEP);
      el.innerHTML =
        '<button class="back f-back">← Manage</button>' +
        '<div class="f-top"><div class="f-tt"><h2>Fines</h2><p class="f-sub">Parking, tunnel &amp; traffic — deadlines, reminders, court forms</p></div><div class="f-acts"><button class="btn ghost f-bulk">Bulk import</button><button class="btn primary f-add">+ Add a fine</button><button class="f-gear" aria-label="Settings"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg></button></div></div>' +
        '<div class="f-stats">' +
        '<button class="f-stat hero' + (S.stat === "owed" ? " on" : "") + '" data-stat="owed"><span>Outstanding</span><b>' + gbp(owed) + '</b><span>' + open.length + ' open fine' + (open.length === 1 ? "" : "s") + '</span></button>' +
        '<button class="f-stat red' + (S.stat === "court" ? " on" : "") + '" data-stat="court"><span>At court / bailiff</span><b>' + court.length + '</b><span>TE13 / PE3 forms</span></button>' +
        '<button class="f-stat amber' + (S.stat === "week" ? " on" : "") + '" data-stat="week"><span>Due this week</span><b>' + week.length + '</b><span>next 7 days</span></button>' +
        '<button class="f-stat red' + (S.stat === "over" ? " on" : "") + '" data-stat="over"><span>Overdue</span><b>' + over.length + '</b><span>past a deadline</span></button></div>' +
        '<div class="f-tools"><button class="btn ghost f-court">Court forms' + (court.length ? ' <span class="f-cnt">' + court.length + "</span>" : "") + '</button><button class="btn ghost f-drv">Drivers' + (S.drivers && S.drivers.length ? ' <span class="f-cnt grey">' + S.drivers.length + "</span>" : "") + "</button>" + '<button class="btn ghost f-msg">Messages' + (S.unread ? ' <span class="f-cnt">' + S.unread + "</span>" : "") + "</button></div>" + importStrip() +
        (S.stat ? '<p class="hint" style="margin:10px 0 0">Showing: ' + { week: "due this week", over: "overdue", owed: "all outstanding", court: "at court or with bailiffs" }[S.stat] + ' · <a href="#" class="f-clear">show all</a></p>' :
          '<div class="f-chips">' + [["open", "Open"], ["done", "Paid & closed"], ["driver", "Recharge to driver"], ["all", "All"]].map(function (c) {
            return '<button class="chip' + (S.filter === c[0] ? " on" : "") + '" data-f="' + c[0] + '">' + c[1] + "</button>"; }).join("") + "</div>") +
        (S.fines.length > 4 ? '<input class="search f-search" placeholder="Search PCN, reg, issuer, driver" value="' + esc(S.search) + '" style="margin-top:10px">' : "") +
        '<div class="card f-table" style="margin-top:12px">' + (shown.length ? '<div class="f-th"><span>Fine</span><span>Reg</span><span>Stage</span><span>Next</span><span>Amount</span></div>' : "") + (shown.length ? shown.map(function (f) {
          var d = dueInfo(f, S.today);
          return '<div class="f-row' + (S.open === f.id ? " on" : "") + '" data-id="' + f.id + '"><div class="main"><div class="t">' + (f.pcn_missing ? "Ref " + esc(f.agent_ref || f.pcn) : esc(f.pcn)) + (f.issuer ? " · " + esc(f.issuer) : f.agent ? " · " + esc(f.agent) : "") + '</div>' +
            '<div class="m">' + esc([S.kinds[f.kind] || "", isOpen(f) ? f.next_action : ""].filter(Boolean).join(" · ")) + '</div></div>' +
            '<div class="tags">' + plate(f.vrm) + '<span class="pill f-stage ' + stageCls(f) + '">' + esc(isOpen(f) ? stageName(f.stage) : STATUS[f.status] || "Closed") + '</span><span class="pill f-due ' + d.cls + '">' + esc(d.text) + '</span></div>' +
            '<div class="r">' + gbp(isOpen(f) ? f.amount_due : (f.paid_amount || f.amount_due)) + "</div></div>";
        }).join("") : '<p class="hint" style="margin:4px 0">' + (S.fines.length ? "Nothing here." : "No fines yet. Tap <b>+ Add a fine</b> and take a photo of the letter.") + "</p>") +
        (list.length > KEEP ? '<button class="f-more">' + (S.showAll ? "Show fewer" : "See all " + list.length + " fines") + "</button>" : "") + "</div>";
      el.querySelector(".f-back").onclick = function () { if (window.__rzGo) window.__rzGo("manage"); };
      el.querySelector(".f-gear").onclick = settings;
      el.querySelector(".f-add").onclick = function () { addFlow(null); };
      el.querySelector(".f-bulk").onclick = function () { S.view = "import"; draw(); };
      el.querySelector(".f-court").onclick = function () { S.view = "court"; S.open = null; draw(); };
      el.querySelector(".f-drv").onclick = function () { drivers(); };
      el.querySelector(".f-msg").onclick = function () { S.view = "mail"; S.box = "all"; S.mailFine = null; S.open = null; draw(); };
      var strip = el.querySelector(".f-strip"); if (strip) strip.onclick = function () { S.view = "import"; draw(); };
      Array.prototype.forEach.call(el.querySelectorAll("[data-stat]"), function (b) { b.onclick = function () { var k = b.getAttribute("data-stat"); S.stat = S.stat === k ? "" : k; S.showAll = false; relist(); }; });
      Array.prototype.forEach.call(el.querySelectorAll("[data-f]"), function (b) { b.onclick = function () { S.filter = b.getAttribute("data-f"); S.showAll = false; relist(); }; });
      var cl = el.querySelector(".f-clear"); if (cl) cl.onclick = function (e) { e.preventDefault(); S.stat = ""; S.filter = "all"; relist(); };
      var mo = el.querySelector(".f-more"); if (mo) mo.onclick = function () { S.showAll = !S.showAll; relist(); };
      var se = el.querySelector(".f-search"); if (se) se.oninput = function () { S.search = se.value; var p = se.selectionStart; relist(); var n = el.querySelector(".f-search"); n.focus(); n.setSelectionRange(p, p); };
      Array.prototype.forEach.call(el.querySelectorAll(".f-row"), function (r) { r.onclick = function () { S.open = r.getAttribute("data-id"); draw(); }; });
    }

    // ---------- bulk import ----------
    var BKEY = "rzFinesBatch";
    var up = UP;
    up.redraw = function () { if (document.body.contains(el) && S.view === "import") drawImport(); };
    up.refresh = function () { if (document.body.contains(el)) refreshImport(); };
    up.onFiles = function (files) {
      S.view = "import"; S.open = null;
      var pdfs = files.filter(function (f) { return f.type === "application/pdf" || /\.pdf$/i.test(f.name || ""); });
      var imgs = files.filter(function (f) { return pdfs.indexOf(f) < 0; });
      if (imgs.length) queueFiles(imgs);
      if (pdfs.length) queuePdfs(pdfs);
    };
    up.pump = function () { pump(); };
    up.isOnImport = function () { return document.body.contains(el) && S.view === "import"; };
    up.showImport = function () { if (!document.body.contains(el)) return false; S.view = "import"; S.open = null; draw(); return true; };
    function setBatch(id) { up.batchId = id; try { if (id) localStorage.setItem(BKEY, id); else localStorage.removeItem(BKEY); } catch (e) {} }
    function refreshImport() {
      return call({ action: "import-status" }).then(function (r) {
        S.imp = r;
        var open = (r.batches || []).filter(function (b) { return !b.closed; })[0];
        if (!up.batchId && open) setBatch(open.id);
        if (up.batchId && !up.busy && !up.items.length && !(r.batches || []).some(function (b) { return b.id === up.batchId && !b.closed; })) setBatch(null);
        var busy = (r.batches || []).some(function (b) { return b.closed && b.status !== "sorted" && b.status !== "error"; });
        if (up.wasBusy && !busy) reloadFines();
        up.wasBusy = busy;
        if (S.view === "import") drawImport();
        else if (!S.open) { var w = el.querySelector(".f-strip-wrap"); if (w) { w.outerHTML = importStrip(); var s2 = el.querySelector(".f-strip"); if (s2) s2.onclick = function () { S.view = "import"; draw(); }; } }
        clearTimeout(up.poll);
        if (busy && document.body.contains(el)) up.poll = setTimeout(refreshImport, 8000);
      }).catch(function () {});
    }
    function reloadFines() { return call({ action: "list" }).then(function (r) { S.fines = r.fines || []; if (S.view !== "import" && !S.open) drawList(); }).catch(function () {}); }
    function importStrip() {
      var r = S.imp; if (!r) return '<div class="f-strip-wrap"></div>';
      var working = (r.batches || []).filter(function (b) { return b.closed && b.status !== "sorted" && b.status !== "error"; });
      var rev = (r.review || []).length;
      if (!working.length && !rev) return '<div class="f-strip-wrap"></div>';
      var txt;
      if (working.length) { var t = 0, d = 0; working.forEach(function (b) { t += b.counts.total || 0; d += (b.counts.done || 0) + (b.counts.failed || 0); }); txt = "Sorting your import… <b>" + d + " of " + t + "</b> pages read"; }
      else txt = "<b>" + rev + " letter" + (rev === 1 ? "" : "s") + "</b> from the import need checking";
      return '<div class="f-strip-wrap"><div class="f-strip">' + txt + '<span class="go">Open ›</span></div></div>';
    }
    function drawImport() {
      var r = S.imp || { batches: [], review: [] };
      var mine = up.items, okN = mine.filter(function (i) { return i.state === "ok"; }).length, bad = mine.filter(function (i) { return i.state === "bad"; }).length;
      var openB = (r.batches || []).filter(function (b) { return b.id === up.batchId; })[0];
      var inBatch = Math.max(openB ? (openB.counts.total || 0) : 0, okN);
      el.innerHTML = '<button class="back f-back">← Fines</button><h2>Bulk import</h2>' +
        '<div class="card"><h3>' + (inBatch ? "This batch: " + inBatch + " page" + (inBatch === 1 ? "" : "s") : "Add pages") + '</h3>' +
        '<p class="hint" style="margin:4px 0 0">Photograph the pages in <b>any order</b>, including the backs of pages that have writing on them. Wiz works out which pages belong to which letter and fine. About 100 pages per batch, then tap <b>Sort these</b>. It sorts in the background, so you can close the app.</p>' +
        '<div class="f-imp" style="margin-top:12px"><button class="btn primary f-cam">Take photo</button><button class="btn ghost f-pick">Choose photos</button></div>' +
        '<button class="btn ghost f-pdf" style="width:100%;margin-top:8px">Upload scanned PDF</button>' +
        (up.preparing ? '<p class="hint" style="margin:10px 0 0">Opening ' + up.preparing + " PDF" + (up.preparing > 1 ? "s" : "") + "…</p>" : "") +
        (mine.length ? '<div class="f-bar"><i style="width:' + Math.round(okN / mine.length * 100) + '%"></i></div><p class="hint" style="margin:0">' +
          (up.busy ? "Uploading… " : "") + okN + " of " + mine.length + " uploaded · you can use the rest of the app meanwhile" + (bad ? ' · <a href="#" class="f-retry">' + bad + " failed — retry</a>" + (up.lastErr ? '<br><span style="color:#A4281D">' + esc(up.lastErr) + "</span>" : "") : "") + "</p>" +
          '<div class="f-up">' + mine.slice(-60).map(function (i) { return '<span class="' + i.state + '" style="' + (i.thumb ? "background-image:url(" + i.thumb + ")" : "display:flex;align-items:center;justify-content:center;font-size:.55rem;font-weight:700;color:#5A6573") + '">' + (i.pdf ? "PDF" : "") + "</span>"; }).join("") + "</div>" : "") +
        '<p class="hint" style="margin:10px 0 0;font-size:.7rem">Version 50</p>' +
        (up.sortAt && !up.busy && !mine.some(function (i) { return i.state !== "ok"; }) ? '<p class="hint" style="margin:10px 0 0">All uploaded ✓ Sorting starts by itself in a few seconds — or tap below.</p>' : "") +
        (inBatch ? '<button class="btn primary f-close" style="width:100%;margin-top:14px"' + (up.busy ? " disabled" : "") + ">Sort " + (up.sortAt ? "now" : "these " + inBatch + " pages") + "</button>" : "") + "</div>" +
        (r.batches || []).filter(function (b) { return b.closed; }).slice(0, 6).map(function (b) {
          var c = b.counts || {}, s = b.summary || {}, read = (c.done || 0) + (c.failed || 0);
          if (b.status === "sorted") return '<div class="card"><h3>Sorted · ' + esc(dt(b.sorted_at || b.created_at)) + '</h3><p class="hint" style="margin:2px 0 0">' + (s.pages || c.total || 0) + " pages → " + (s.letters || 0) + " letters" + (s.multi ? " (" + s.multi + " covering several fines)" : "") + "</p>" +
            '<div class="f-sum"><div><b>' + (s.created || 0) + "</b>new fines</div><div><b>" + ((s.updated || 0) + (s.filed || 0)) + "</b>updated</div><div><b>" + (s.review || 0) + "</b>to check</div></div></div>";
          if (b.status === "error") return '<div class="card"><h3>Import stopped</h3><p class="hint">' + esc((s && s.error) || "Something went wrong.") + "</p></div>";
          return '<div class="card"><h3>Reading ' + read + " of " + (c.total || 0) + " pages…</h3>" + '<div class="f-bar"><i style="width:' + (c.total ? Math.round(read / c.total * 100) : 0) + '%"></i></div><p class="hint" style="margin:0">Then the letters are grouped and filed. This updates by itself.</p></div>';
        }).join("") +
        ((r.review || []).length ? '<div class="card"><h3>To check (' + r.review.length + ")</h3>" + r.review.slice(0, S.revAll ? 999 : 8).map(function (d) {
          var fines = (d.fine_ids || []).map(byId).filter(Boolean);
          return '<div class="f-rev" data-doc="' + d.id + '"><div style="font-weight:600;color:#1E3A5C">' + esc(d.sender || "Unknown sender") + (d.letter_date ? " · " + d8(d.letter_date) : "") + "</div>" +
            (d.summary ? '<div class="hint" style="margin:2px 0 0">' + esc(d.summary) + "</div>" : "") + '<div class="why">' + esc(d.review_reason || "") + "</div>" +
            '<div class="pics">' + (d.urls || []).map(function (u) { var pdf = /\.pdf(\?|$)/i.test(u); return '<a href="' + esc(u) + '" target="_blank" rel="noopener" style="' + (pdf ? "display:flex;align-items:center;justify-content:center;font-size:.6rem;font-weight:700;color:#5A6573;text-decoration:none" : "background-image:url(\'" + esc(u) + "\')") + '">' + (pdf ? "PDF" : "") + "</a>"; }).join("") + "</div>" +
            '<div class="btns">' + fines.map(function (f) { return '<button class="btn ghost small" data-openf="' + f.id + '">Open ' + esc(f.pcn_missing ? "ref " + (f.agent_ref || f.pcn) : f.pcn) + "</button>"; }).join("") +
            '<button class="btn ghost small" data-assign="1">File under a fine…</button>' + (fines.length ? '<button class="btn primary small" data-ok="1">Looks right</button>' : '<button class="btn ghost small" data-ign="1">Not a fine</button>') + "</div></div>";
        }).join("") + (r.review.length > 8 && !S.revAll ? '<button class="f-more f-revall">See all ' + r.review.length + "</button>" : "") + "</div>" : "");
      el.querySelector(".f-back").onclick = function () { S.view = "list"; draw(); };
      pickers();
      el.querySelector(".f-cam").onclick = function () { PICK_CAM.click(); };
      el.querySelector(".f-pick").onclick = function () { PICK_GALLERY.click(); };
      el.querySelector(".f-pdf").onclick = function () { PICK_PDF.click(); };
      var ra = el.querySelector(".f-revall"); if (ra) ra.onclick = function () { S.revAll = true; drawImport(); };
      var rt = el.querySelector(".f-retry"); if (rt) rt.onclick = function (e) { e.preventDefault(); up.items.forEach(function (i) { if (i.state === "bad") i.state = "wait"; }); pump(); drawImport(); };
      var cl = el.querySelector(".f-close"); if (cl) cl.onclick = function () {
        if (up.items.some(function (i) { return i.state !== "ok"; })) { alert("Some pages haven't uploaded yet — wait for them, or retry the failed ones."); return; }
        cl.disabled = true; cl.textContent = "Starting…"; clearTimeout(up.sortTimer); up.sortAt = 0;
        call({ action: "import-close", batchId: up.batchId }).then(function () { setBatch(null); up.items = []; up.wasBusy = true; return refreshImport(); }).catch(function (e) { alert(e.message); cl.disabled = false; });
      };
      Array.prototype.forEach.call(el.querySelectorAll(".f-rev"), function (row) {
        var id = row.getAttribute("data-doc"), b;
        var done = function () { S.imp.review = S.imp.review.filter(function (d) { return d.id !== id; }); drawImport(); };
        Array.prototype.forEach.call(row.querySelectorAll("[data-openf]"), function (x) { x.onclick = function () { S.view = "list"; S.open = x.getAttribute("data-openf"); draw(); }; });
        if ((b = row.querySelector("[data-ok]"))) b.onclick = function () { call({ action: "import-resolve", docId: id }).then(done).catch(function (e) { alert(e.message); }); };
        if ((b = row.querySelector("[data-ign]"))) b.onclick = function () { call({ action: "import-resolve", docId: id, ignore: true }).then(done).catch(function (e) { alert(e.message); }); };
        if ((b = row.querySelector("[data-assign]"))) b.onclick = function () {
          pickFine("File this letter under…", "", null, function (f, ov) { return call({ action: "import-resolve", docId: id, fineId: f.id }).then(function () { ov.close(); done(); reloadFines(); }); });
        };
      });
    }
    // once everything has uploaded and nothing new is added for 15 seconds, sort the batch automatically
    function scheduleSort() {
      clearTimeout(up.sortTimer);
      if (!up.batchId || up.busy || up.items.some(function (i) { return i.state !== "ok"; }) || !up.items.length) return;
      up.sortAt = Date.now() + 15000;
      up.sortTimer = setTimeout(function () {
        if (up.busy || up.items.some(function (i) { return i.state !== "ok"; }) || !up.batchId) return;
        var id = up.batchId; up.sorting = true; updatePill();
        call({ action: "import-close", batchId: id }).then(function () {
          if (up.batchId === id) setBatch(null);
          up.items = []; up.sorting = false; up.wasBusy = true; updatePill();
          if (up.refresh) up.refresh();
        }).catch(function () { up.sorting = false; updatePill(); });
      }, 15000);
      if (up.redraw) up.redraw();
    }
    // count each PDF's pages, then queue one upload per page; each page is cut out only when it's sent
    function queuePdfs(list) {
      clearTimeout(up.sortTimer); up.sortAt = 0;
      up.preparing = (up.preparing || 0) + list.length; if (up.redraw) up.redraw();
      list.reduce(function (p, f) {
        return p.then(function () { return openPdf(f); }).then(function (doc) {
          var n = doc.getPageCount();
          for (var i = 0; i < n; i++) up.items.push({ pdfFile: f, page: i, state: "wait", thumb: "", pdf: true });
          up.preparing--; if (up.redraw) up.redraw();
        }).catch(function (e) { up.preparing--; alert((f.name || "That PDF") + ": " + (e.message || "couldn't be opened")); if (up.redraw) up.redraw(); });
      }, Promise.resolve()).then(function () { pump(); });
    }
    function queueFiles(list) {
      clearTimeout(up.sortTimer); up.sortAt = 0;
      Array.prototype.slice.call(list).forEach(function (file) { up.items.push({ file: file, state: "wait", thumb: "" }); });
      pump(); drawImport();
    }
    // uploads 3 pages at a time; the first page of a new batch goes alone so every page lands in the same batch
    function pump() {
      updatePill();
      while (up.busy < 4) {
        if (!up.batchId && up.busy > 0) break;
        var it = up.items.filter(function (i) { return i.state === "wait"; })[0];
        if (!it) break;
        if (it.pdfFile && up.busy >= 2) break;
        it.state = "go"; up.busy++;
        (function (it) {
          (it.pdfFile ? pdfPage(it.pdfFile, it.page).then(function (d) { return [d]; }) : readFiles([it.file])).then(function (arr) {
            if (/^data:image/.test(arr[0])) thumbOf(arr[0], function (t) { it.thumb = t; });
            return call({ action: "import-page", batchId: up.batchId, image: arr[0] }).then(function (r) { if (!up.batchId) setBatch(r.batchId); });
          }).then(function () {
            it.state = "ok"; it.file = null; up.lastOk = Date.now();
            if (it.pdfFile) { var f = it.pdfFile; it.pdfFile = null; if (!up.items.some(function (x) { return x.pdfFile === f && x.state !== "ok"; })) closePdf(f); }
          }, function (e) {
            up.lastErr = (e && e.message) || ""; it.tries = (it.tries || 0) + 1;
            if (it.tries < 4) { it.state = "retry"; setTimeout(function () { if (it.state === "retry") { it.state = "wait"; pump(); } }, 2500 * it.tries); }
            else it.state = "bad";
          }).then(function () { up.busy--; pump(); if (up.redraw) up.redraw(); updatePill(); if (!up.busy) { scheduleSort(); if (up.refresh) up.refresh(); } });
        })(it);
      }
    }
    // tiny preview so 100 thumbnails don't use much memory
    function thumbOf(src, done) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement("canvas"), w = 60, h = 80; c.width = w; c.height = h;
          var g = c.getContext("2d"), k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
          g.drawImage(img, (w - img.naturalWidth * k) / 2, (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
          done(c.toDataURL("image/jpeg", 0.6));
        } catch (e) {}
      };
      img.src = src;
    }

    // pick another fine (merge / file a letter)
    function pickFine(title, hint, exclude, onPick) {
      var ov = overlay(head(title) + (hint ? '<p class="hint" style="margin-top:0">' + esc(hint) + "</p>" : "") + '<input class="search f-q" placeholder="Search PCN, reference, reg, issuer">' + '<div class="f-pick"></div><div class="f-err" hidden></div>');
      function list() {
        var q = ov.q(".f-q").value.trim().toLowerCase(), qn = q.replace(/[^a-z0-9]/g, "");
        var res = S.fines.filter(function (f) { return f.id !== exclude && (!q || [f.pcn, f.vrm, f.issuer, f.agent, f.agent_ref].join(" ").toLowerCase().indexOf(q) >= 0 || (qn && (f.refs || []).join(" ").toLowerCase().indexOf(qn) >= 0)); }).slice(0, 40);
        ov.q(".f-pick").innerHTML = res.map(function (f) { return '<div class="f-opt" data-id="' + f.id + '"><span><b>' + esc(f.pcn_missing ? "Ref " + (f.agent_ref || f.pcn) : f.pcn) + "</b>" + esc([f.issuer || f.agent, f.vrm, stageName(f.stage), gbp(f.amount_due)].filter(Boolean).join(" · ")) + "</span></div>"; }).join("") || '<p class="hint">No match.</p>';
        Array.prototype.forEach.call(ov.querySelectorAll(".f-pick .f-opt"), function (o) { o.onclick = function () {
          ov.err(""); o.style.opacity = ".5";
          Promise.resolve(onPick(byId(o.getAttribute("data-id")), ov)).catch(function (e) { ov.err(e.message); o.style.opacity = ""; });
        }; });
      }
      ov.q(".f-q").oninput = list; list();
    }

    // ---------- one fine ----------
    function drawFine(f) {
      var d = dueInfo(f, S.today), form = tecForm(f);
      var idx = STAGES.findIndex(function (s) { return s[0] === (f.stage === "enforcement" ? "warrant" : f.stage); });
      var hist = (f.history || []).slice().reverse();
      el.innerHTML =
        '<button class="back f-back">← Fines</button>' +
        '<div class="card jobhero"><div class="k">' + (f.pcn_missing ? "PCN not known yet · " + esc(f.agent || "agent") + " ref " + esc(f.agent_ref || f.pcn) : esc(f.pcn) + (f.issuer ? " · " + esc(f.issuer) : "")) + '</div>' +
        (isOpen(f) ? '<div class="big ' + (d.cls === "red" ? "red" : d.cls === "amber" ? "amber" : "") + '">' + esc(d.text) + '</div>' +
          (f.next_deadline && d.text.indexOf(d8(f.next_deadline)) < 0 ? '<div class="hint" style="margin:0">' + d8(f.next_deadline) + "</div>" : "") +
          '<div class="act">' + esc(f.next_action || "") + '</div>' :
          '<div class="big green">' + esc(d.text) + "</div>") +
        (f.amount_due && isOpen(f) ? '<div class="amt">' + gbp(f.amount_due) + ' due</div>' : f.paid_amount ? '<div class="amt">' + gbp(f.paid_amount) + " paid</div>" : "") +
        '<div class="f-btns">' +
        (isOpen(f) ? '<button class="btn primary f-letter">New letter</button><button class="btn ghost f-paid">Mark paid</button>' : '<button class="btn primary f-letter">Add letter</button><button class="btn ghost f-reopen">Reopen</button>') +
        (form || f.stage === "order_recovery" || f.stage === "warrant" ? '<button class="btn ghost f-form">Court forms</button>' : "") +
        '<button class="btn ghost f-edit">Edit details</button></div>' +
        '<div class="steps">' + STAGES.map(function (s, i) { return '<div class="step' + (i <= idx ? " done" : "") + '"' + (i === idx ? ' style="font-weight:800"' : "") + ">" + s[2] + "</div>"; }).join("") + "</div>" +
        (f.status === "challenging" ? '<p class="hint" style="margin:10px 0 0">You\'re challenging this fine.</p>' : "") + "</div>" +
        '<div class="card"><h3>Details</h3>' +
        (f.vrm ? '<div class="f-kv"><span>Vehicle</span><span>' + plate(f.vrm) + "</span></div>" : "") + kv("Type", S.kinds[f.kind] || f.kind) + kv("Enforcement agent", f.agent ? f.agent + (f.agent_ref ? " · " + f.agent_ref : "") : "") + kv("Contravention", f.contravention) + kv("Where", f.location) +
        kv("When", [d8(f.offence_date), f.offence_time].filter(Boolean).join(" at ")) + kv("Stage", stageName(f.stage)) + kv("Status", STATUS[f.status]) +
        (f.discount_amount && f.stage === "pcn" ? kv("Discount", gbp(f.discount_amount) + (f.discount_until ? " until " + d8(f.discount_until) : "")) : "") +
        kv("Court form", form ? form + (f.stage === "order_recovery" || f.stage === "warrant" ? "" : " (only once there's a court order)") : "None — not a TEC fine") +
        ((f.refs || []).length > 1 ? '<div class="f-kv"><span>References</span><span class="f-refs">' + f.refs.map(function (r) { return "<span>" + esc(r) + "</span>"; }).join("") + "</span></div>" : "") +
        "</div>" +
        '<div class="card"><h3>Driver &amp; cost</h3>' +
        kv("Driver", f.driver_name || "Not set") +
        '<div class="f-seg f-rc" style="margin-top:10px"><button data-rc="company" class="chip' + (f.recharge !== "driver" ? " on" : "") + '">Company cost</button><button data-rc="driver" class="chip' + (f.recharge === "driver" ? " on" : "") + '">Recharge driver</button></div>' +
        '<div class="btnrow" style="margin-top:10px"><button class="btn ghost small f-driver">' + (f.driver_name ? "Change driver" : "Set driver") + "</button></div></div>" +
        '<div class="card"><h3>Letters</h3>' + ((f.letters || []).length ? '<div class="f-lets">' + f.letters.slice().reverse().map(function (l) {
          var paths = l.paths || [l.path], urls = l.urls || [l.url];
          return '<div class="f-lgrp"><div class="pp">' + paths.map(function (p, i) {
            var u = urls[i], isPdf = /\.pdf$/i.test(p || "");
            return '<a href="' + esc(u || "#") + '" target="_blank" rel="noopener" style="' + (u && !isPdf ? "background-image:url('" + esc(u) + "')" : "") + '">' + (isPdf ? "PDF" : paths.length > 1 ? i + 1 : "") + "</a>";
          }).join("") + "</div><small>" + esc(stageName(l.stage)) + " · " + esc(dt(l.at)) + (l.others ? " · also covers " + l.others + " other fine" + (l.others > 1 ? "s" : "") : "") + (l.amount ? " · " + gbp(l.amount) : "") + "</small></div>";
        }).join("") + "</div>" : '<p class="hint" style="margin:0">No letters saved yet.</p>') + "</div>" +
        (f.notes ? '<div class="card"><h3>Notes</h3><p style="margin:0;white-space:pre-wrap">' + esc(f.notes) + "</p></div>" : "") +
        (function () { var ms = (Array.isArray(S.mail) ? S.mail : []).filter(function (m) { return (m.fine_ids || []).indexOf(f.id) >= 0; });
          return ms.length ? '<div class="card"><h3>Emails · ' + ms.length + '</h3>' + ms.slice(0, 5).map(function (m) { return '<div class="f-mrow sm" data-m="' + m.id + '"><span class="dir ' + m.direction + '">' + (m.direction === "in" ? "↓" : "↑") + '</span><span class="mm"><b>' + esc(m.subject || "") + "</b><small>" + esc((m.direction === "in" ? (m.from_name || m.from_addr) : "To " + m.to_addr) + " · " + dtt(m.sent_at)) + "</small></span></div>"; }).join("") + (ms.length > 5 ? '<button class="f-more f-allm">See all ' + ms.length + "</button>" : "") + "</div>" : ""; })() +
        '<div class="card"><h3>History</h3><div class="f-hl">' + hist.map(function (h) {
          return '<div class="f-hist">' + esc(h.what) + "<small>" + esc(dt(h.at)) + (h.by ? " · " + esc(h.by) : "") + "</small></div>"; }).join("") + "</div>" +
        (hist.length > 3 ? '<button class="f-more f-hmore">See all ' + hist.length + "</button>" : "") + "</div>" +
        '<button class="f-del" style="color:#1E3A5C;margin-right:18px" data-merge="1">Merge with another fine</button><button class="f-del" data-del="1">Delete this fine</button>';
      var hl = el.querySelector(".f-hl"), rows = hl.querySelectorAll(".f-hist");
      for (var i = 3; i < rows.length; i++) rows[i].hidden = true;
      var hm = el.querySelector(".f-hmore"); if (hm) hm.onclick = function () { for (var j = 3; j < rows.length; j++) rows[j].hidden = false; hm.remove(); };
      el.querySelector(".f-back").onclick = function () { S.open = null; draw(); };
      Array.prototype.forEach.call(el.querySelectorAll(".f-mrow.sm"), function (r) { r.onclick = function () { openMail(r.getAttribute("data-m")); }; });
      var am = el.querySelector(".f-allm"); if (am) am.onclick = function () { S.view = "mail"; S.box = "all"; S.mailFine = f.id; S.open = null; draw(); };
      el.querySelector(".f-letter").onclick = function () { addFlow(f); };
      var pd = el.querySelector(".f-paid"); if (pd) pd.onclick = function () { paid(f); };
      var ro = el.querySelector(".f-reopen"); if (ro) ro.onclick = function () { quickSave(f, { status: "open" }); };
      var fm = el.querySelector(".f-form"); if (fm) fm.onclick = function () { forms(f); };
      el.querySelector(".f-edit").onclick = function () { edit(f, null); };
      el.querySelector(".f-driver").onclick = function () { driver(f); };
      Array.prototype.forEach.call(el.querySelectorAll("[data-rc]"), function (b) { b.onclick = function () { if (b.getAttribute("data-rc") !== (f.recharge || "company")) quickSave(f, { recharge: b.getAttribute("data-rc") }); }; });
      el.querySelector("[data-merge]").onclick = function () {
        pickFine("Merge " + (f.pcn_missing ? "ref " + (f.agent_ref || f.pcn) : f.pcn) + " with…", "Use this when two cards are the same fine (e.g. one created from the bailiff's reference before its PCN was known). The letters, references and history are combined.", f.id, function (other, ov) {
          var keepF = other.pcn_missing && !f.pcn_missing ? f : other, dropF = keepF === f ? other : f;
          return call({ action: "merge", into: keepF.id, from: dropF.id }).then(function (r) {
            S.fines = S.fines.filter(function (x) { return x.id !== f.id && x.id !== other.id; }); upsert(r.fine); S.open = r.fine.id; ov.close(); draw();
          });
        });
      };
      el.querySelector("[data-del]").onclick = function () {
        var ov = overlay(head("Delete this fine?") + '<p class="hint" style="margin-top:0">' + esc(f.pcn) + ' and its letters will be removed for good. Only do this for a fine added by mistake — for a paid or cancelled fine, mark it instead.</p><div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Keep it</button><button class="btn primary f-go" style="background:#C0392B;border-color:#C0392B">Delete</button></div>');
        ov.q(".f-go").onclick = function () { var b = this; b.disabled = true; call({ action: "delete", id: f.id }).then(function () { S.fines = S.fines.filter(function (x) { return x.id !== f.id; }); S.open = null; ov.close(); draw(); }).catch(function (e) { ov.err(e.message); b.disabled = false; }); };
      };
    }
    function kv(k, v) { return v ? '<div class="f-kv"><span>' + esc(k) + "</span><span>" + esc(v) + "</span></div>" : ""; }
    function quickSave(f, changes, extra) {
      var body = { action: "save", fine: Object.assign({ id: f.id }, changes) };
      if (extra) Object.assign(body, extra);
      return call(body).then(function (r) { upsert(r.fine); draw(); return r; }).catch(function (e) { alert(e.message); throw e; });
    }

    // ---------- add a fine / a new letter ----------
    function addFlow(existing) {
      var files = [];
      var ov = overlay(head(existing ? "New letter — " + existing.pcn : "Add a fine") +
        '<div class="f-step1"><div class="f-drop">Take a photo of each page of the letter, or choose a PDF from an email.' +
        '<button class="btn primary f-cam">Take photo</button><button class="btn ghost f-pick" style="margin-top:8px">Choose photos or PDF</button>' +
        '<input type="file" accept="image/*" capture="environment" class="f-in-cam" hidden><input type="file" accept="image/*,application/pdf" multiple class="f-in-pick" hidden></div>' +
        '<div class="f-thumbs"></div><div class="f-err" hidden></div>' +
        '<div class="f-actions"><button class="btn ghost f-manual">Type it in</button><button class="btn primary f-read" disabled>Read letter</button></div></div>');
      function thumbs() {
        ov.q(".f-thumbs").innerHTML = files.map(function (s) { return /^data:application\/pdf/.test(s) ? "<span>PDF</span>" : '<span style="background-image:url(' + s + ')"></span>'; }).join("");
        ov.q(".f-read").disabled = !files.length;
        ov.q(".f-cam").textContent = files.length ? "Add another page" : "Take photo";
      }
      [".f-in-cam", ".f-in-pick"].forEach(function (sel) {
        var inp = ov.q(sel);
        inp.onchange = function () {
          if (!inp.files.length) return;
          ov.err("");
          readFiles(inp.files).then(function (arr) { files = files.concat(arr).slice(0, 4); thumbs(); inp.value = ""; }).catch(function (e) { ov.err(e.message); });
        };
      });
      ov.q(".f-cam").onclick = function () { ov.q(".f-in-cam").click(); };
      ov.q(".f-pick").onclick = function () { ov.q(".f-in-pick").click(); };
      ov.q(".f-manual").onclick = function () { ov.close(); edit(existing, existing ? null : { letters: files }); };
      ov.q(".f-read").onclick = function () {
        ov.q(".overlaycard").innerHTML = head("Reading the letter…") + '<div class="f-spin"></div><p class="hint" style="text-align:center">Wiz is reading the PCN, amounts and dates.</p>';
        call({ action: "read", images: files }).then(function (r) {
          ov.close();
          var L = r.letter;
          if (L.not_a_fine) { alert("That doesn't look like a fine letter. You can still type it in."); edit(existing, { letters: files }); return; }
          var target = existing || (r.match ? byId(r.match.id) : null);
          if (existing && L.pcn && existing.pcn && L.pcn !== existing.pcn) {
            if (!confirm("This letter is for PCN " + L.pcn + ", not " + existing.pcn + ". Save it as a separate fine instead?")) return;
            target = r.match ? byId(r.match.id) : null;
          }
          var draft = Object.assign({}, L);
          if (!target) {
            if (r.vehicle && r.vehicle.driver_name) { draft.driver_id = r.vehicle.driver_id; draft.driver_name = r.vehicle.driver_name; }
            else if (r.onJobs && r.onJobs.length === 1) { draft.driver_id = r.onJobs[0].id; draft.driver_name = r.onJobs[0].name; }
          }
          edit(target, { letters: files, summary: L.summary, draft: draft, onJobs: r.onJobs, update: !!target, matched: !existing && !!target });
        }).catch(function (e) { ov.close(); alert(e.message); });
      };
    }

    // review / edit form (also used for new letters on an existing fine)
    function edit(f, opt) {
      opt = opt || {};
      var base = Object.assign({ stage: "pcn", status: "open", kind: "parking", recharge: "company" }, f || {});
      var v = Object.assign({}, base, opt.draft || {});
      var older = false, note = "";
      if (opt.update && f) {
        var rank = function (k) { var i = ["pcn", "nto", "rejection", "charge_cert", "order_recovery", "warrant", "enforcement"].indexOf(k); return i < 0 ? 0 : i; };
        older = rank(opt.draft.stage) < rank(base.stage);
        if (older) {
          // an earlier letter arriving late (e.g. the notice to owner after the charge certificate): keep the fine where it is,
          // just fill in any details we didn't have and file the letter with it
          v = Object.assign({}, base);
          ["issuer", "vrm", "contravention", "location", "offence_date", "offence_time"].forEach(function (k) { if (!base[k] && opt.draft[k]) v[k] = opt.draft[k]; });
          note = "earlier " + stageName(opt.draft.stage) + (opt.draft.letter_date ? " dated " + d8(opt.draft.letter_date) : "");
        } else {
          // a newer letter: keep what we know, take its stage/amounts/dates
          ["pcn", "issuer", "vrm", "contravention", "location", "offence_date", "offence_time", "kind", "london", "driver_id", "driver_name"].forEach(function (k) { if (!opt.draft[k] && base[k]) v[k] = base[k]; });
          if (["paid", "cancelled", "closed"].indexOf(base.status) < 0) v.status = base.status === "challenging" && opt.draft.stage === base.stage ? "challenging" : "open";
        }
      }
      function opts(list, cur) { return list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(cur || "") === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); }
      var kinds = Object.keys(S.kinds).map(function (k) { return [k, S.kinds[k]]; });
      var title = opt.update ? (opt.matched ? "Update for " + v.pcn : "New letter — " + v.pcn) : f ? "Edit " + f.pcn : "Check and save";
      var ov = overlay(head(title) +
        (older ? '<div class="f-note ok">This is an earlier letter (' + esc(stageName(opt.draft.stage)) + ') for a fine that\'s already at <b>' + esc(stageName(base.stage)) + '</b>. It will be filed with the fine and noted in its history — the stage, amount and deadline stay as they are.</div>' :
          opt.matched ? '<div class="f-note ok">This PCN is already on the system — the letter will be added to it as an update.</div>' : "") +
        (opt.summary ? '<div class="f-note">' + esc(opt.summary) + "</div>" : "") +
        (opt.draft && !opt.update ? '<p class="hint" style="margin:10px 0 0">Wiz filled this in from the letter — check the numbers, then save.</p>' : "") +
        '<div class="f-two"><div><label>PCN number</label><input class="i-pcn" value="' + esc(v.pcn) + '" autocapitalize="characters"></div><div><label>Vehicle reg</label><input class="i-vrm" value="' + esc(v.vrm) + '" autocapitalize="characters"></div></div>' +
        '<label>Issued by</label><input class="i-issuer" value="' + esc(v.issuer) + '" placeholder="e.g. Waltham Forest, TfL">' +
        '<div class="f-two"><div><label>Stage</label><select class="i-stage">' + opts(STAGES.map(function (s) { return [s[0], s[1]]; }).concat([["enforcement", "Enforcement agent"]]), v.stage) + '</select></div>' +
        '<div><label>Type</label><select class="i-kind">' + opts(kinds, v.kind) + "</select></div></div>" +
        '<div class="f-two"><div><label>Amount due now (£)</label><input class="i-amt" inputmode="decimal" value="' + esc(v.amount_due == null ? "" : v.amount_due) + '"></div>' +
        '<div><label>Pay / respond by</label><input type="date" class="i-resp" value="' + esc(v.respond_by || "") + '"></div></div>' +
        '<div class="f-two"><div><label>Discount (£)</label><input class="i-disc" inputmode="decimal" value="' + esc(v.discount_amount == null ? "" : v.discount_amount) + '"></div>' +
        '<div><label>Discount until</label><input type="date" class="i-discu" value="' + esc(v.discount_until || "") + '"></div></div>' +
        '<details' + (f && !opt.update ? " open" : "") + '><summary>More details</summary>' +
        '<label>Date of the letter</label><input type="date" class="i-ld" value="' + esc(v.letter_date || "") + '">' +
        '<div class="f-two"><div><label>Date of offence</label><input type="date" class="i-od" value="' + esc(v.offence_date || "") + '"></div><div><label>Time</label><input type="time" class="i-ot" value="' + esc(v.offence_time || "") + '"></div></div>' +
        '<label>Where</label><input class="i-loc" value="' + esc(v.location) + '">' +
        '<label>Contravention</label><input class="i-con" value="' + esc(v.contravention) + '">' +
        '<div class="f-two"><div><label>Full charge (£)</label><input class="i-full" inputmode="decimal" value="' + esc(v.full_amount == null ? "" : v.full_amount) + '"></div><div><label>Status</label><select class="i-status">' + opts(Object.keys(STATUS).map(function (k) { return [k, STATUS[k]]; }), v.status) + "</select></div></div>" +
        '<label>Notes</label><textarea class="i-notes" rows="3">' + esc(v.notes || "") + "</textarea></details>" +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Cancel</button><button class="btn primary f-save">Save</button></div>');
      if (!f && !opt.update) setTimeout(function () { var p = ov.q(".i-pcn"); if (!p.value) p.focus(); }, 60);
      ov.q(".f-save").onclick = function () {
        var b = this, g = function (s) { return ov.q(s).value.trim(); };
        var fine = {
          pcn: g(".i-pcn"), vrm: g(".i-vrm"), issuer: g(".i-issuer"), stage: g(".i-stage"), kind: g(".i-kind"), amount_due: g(".i-amt"),
          respond_by: g(".i-resp"), discount_amount: g(".i-disc"), discount_until: g(".i-discu"), letter_date: g(".i-ld"), offence_date: g(".i-od"),
          offence_time: g(".i-ot"), location: g(".i-loc"), contravention: g(".i-con"), full_amount: g(".i-full"), status: g(".i-status"), notes: g(".i-notes"),
        };
        if (v.london !== undefined && v.london !== null) fine.london = v.london;
        if (v.tec_case) fine.tec_case = v.tec_case;
        if (!f && v.driver_name) { fine.driver_id = v.driver_id || ""; fine.driver_name = v.driver_name; }
        if (!fine.pcn) { ov.err("Add the PCN number."); return; }
        if (f) fine.id = f.id;
        b.disabled = true; b.textContent = "Saving…"; ov.err("");
        call({ action: "save", fine: fine, letters: opt.letters || [], summary: older ? note : (opt.summary || "") }).then(function (r) {
          upsert(r.fine); ov.close(); S.open = r.fine.id; draw();
          if (!f && !r.fine.driver_name && (opt.onJobs || []).length > 1) driver(r.fine, opt.onJobs);
        }).catch(function (e) { ov.err(e.message); b.disabled = false; b.textContent = "Save"; });
      };
    }

    function paid(f) {
      var ov = overlay(head("Mark as paid") +
        '<div class="f-two"><div><label>Amount paid (£)</label><input class="i-amt" inputmode="decimal" value="' + esc(f.amount_due == null ? "" : f.amount_due) + '"></div>' +
        '<div><label>Date paid</label><input type="date" class="i-d" value="' + S.today + '"></div></div>' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Cancel</button><button class="btn primary f-go">Mark paid</button></div>');
      ov.q(".f-go").onclick = function () {
        var b = this; b.disabled = true;
        quickSave(f, { status: "paid", paid_amount: ov.q(".i-amt").value.trim(), paid_on: ov.q(".i-d").value }).then(function () { ov.close(); }).catch(function () { b.disabled = false; });
      };
    }

    function driver(f, onJobs) {
      var v = S.vehicles.filter(function (x) { return x.vrm && f.vrm && x.vrm === f.vrm; })[0];
      var ov = overlay(head("Who was driving?") + '<p class="hint" style="margin-top:0">' + esc(f.vrm || "") + (f.offence_date ? " on " + d8(f.offence_date) : "") + (f.offence_time ? " at " + esc(f.offence_time) : "") + '</p><div class="f-sugg"><p class="hint">Checking jobs that day…</p></div>' +
        '<label>Driver</label><select class="i-drv"><option value="">Not set</option>' + ((S.drivers || []).length ? '<optgroup label="Driver profiles">' + S.drivers.map(function (d) { return '<option value="p:' + esc(d.id) + '"' + (f.driver_id === "p:" + d.id ? " selected" : "") + ">" + esc(d.name) + "</option>"; }).join("") + '</optgroup><optgroup label="Team">' : "") + S.team.map(function (t) { return '<option value="' + t.id + '"' + (f.driver_id === t.id ? " selected" : "") + ">" + esc(t.name) + "</option>"; }).join("") + '<option value="_other">Someone else…</option></select>' +
        '<input class="i-oth" placeholder="Name" hidden style="margin-top:8px" value="' + esc(f.driver_id ? "" : f.driver_name || "") + '">' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Cancel</button><button class="btn primary f-go">Save</button></div>');
      var sel = ov.q(".i-drv"), oth = ov.q(".i-oth");
      if (!f.driver_id && f.driver_name) { sel.value = "_other"; oth.hidden = false; }
      sel.onchange = function () { oth.hidden = sel.value !== "_other"; };
      function sugg(list) {
        var h = "";
        profileMatches(f).forEach(function (d) { h += '<div class="f-opt" data-id="p:' + esc(d.id) + '" data-n="' + esc(d.name) + '"><span><b>' + esc(d.name) + "</b>Had " + esc(f.vrm) + " that day (driver profile)</span></div>"; });
        if (v && v.driver_name) h += '<div class="f-opt" data-id="' + esc(v.driver_id) + '" data-n="' + esc(v.driver_name) + '"><span><b>' + esc(v.driver_name) + "</b>Usually drives " + esc(v.vrm) + "</span></div>";
        (list || []).forEach(function (x) { if (!v || x.id !== v.driver_id) h += '<div class="f-opt" data-id="' + esc(x.id) + '" data-n="' + esc(x.name) + '"><span><b>' + esc(x.name) + "</b>On " + esc(x.jobs.slice(0, 2).join(", ")) + "</span></div>"; });
        ov.q(".f-sugg").innerHTML = h || '<p class="hint" style="margin:0">No one was booked on a job that day — pick from the list.</p>';
        Array.prototype.forEach.call(ov.querySelectorAll(".f-sugg .f-opt"), function (o) { o.onclick = function () { sel.value = o.getAttribute("data-id") || "_other"; if (sel.value === "_other") { oth.hidden = false; oth.value = o.getAttribute("data-n"); } else oth.hidden = true; Array.prototype.forEach.call(ov.querySelectorAll(".f-sugg .f-opt"), function (x) { x.classList.toggle("on", x === o); }); }; });
      }
      if (onJobs) sugg(onJobs); else if (f.offence_date) call({ action: "drivers", date: f.offence_date }).then(function (r) { sugg(r.onJobs); }).catch(function () { sugg([]); }); else sugg([]);
      ov.q(".f-go").onclick = function () {
        var b = this, id = sel.value, name = id === "_other" ? oth.value.trim() : /^p:/.test(id) ? ((S.drivers || []).filter(function (d) { return "p:" + d.id === id; })[0] || {}).name : id ? (S.team.filter(function (t) { return t.id === id; })[0] || {}).name : "";
        b.disabled = true;
        quickSave(f, { driver_id: id === "_other" ? "" : id, driver_name: name || "" }).then(function () { ov.close(); }).catch(function () { b.disabled = false; });
      };
    }

    // ---------- court forms ----------
    function forms(f) {
      var main = tecForm(f);
      var me = S.settings || {};
      var late = f.next_deadline && days(f.next_deadline, S.today) < 0 && (f.stage === "order_recovery" || f.stage === "warrant" || f.stage === "enforcement");
      if (!main) {
        overlay(head("Court forms") + '<div class="f-note">' + esc(S.kinds[f.kind] || "This type of fine") + " isn't handled by the Traffic Enforcement Centre, so there's no TE13 / PE3 for it. " +
          (f.kind === "police" ? "Police fines go through the court named on the notice." : f.kind === "private" ? "Private parking charges are appealed to the company, then POPLA or the IAS." : "Follow the instructions on the letter.") + '</div><div class="f-actions"><button class="btn primary f-x">OK</button></div>');
        return;
      }
      var G = S.grounds[main] || {};
      var ov = overlay(head("Court forms — " + f.pcn) +
        (f.stage !== "order_recovery" && f.stage !== "warrant" && f.stage !== "enforcement" ? '<div class="f-note warn">These forms are only used once the Traffic Enforcement Centre has sent an <b>Order for Recovery</b>. At this stage, pay or challenge it with ' + esc(f.issuer || "the issuer") + " directly.</div>" : "") +
        (!me.first || !me.last ? '<div class="f-note warn">Add your full name in Settings first — it goes on the form. <a href="#" class="f-set">Open Settings</a></div>' : "") +
        '<label>Form</label><div class="f-seg f-which"><button data-w="' + main + '" class="chip on">' + main + '</button><button data-w="TE14" class="chip">TE14 (late)</button></div>' +
        '<div class="f-main"><label>Your ground (pick one)</label>' + Object.keys(G).map(function (k) {
          return '<label class="f-opt"><input type="radio" name="g" value="' + k + '"><span><b>' + k + "</b>" + esc(G[k]) + "</span></label>"; }).join("") +
        (main === "TE13" ? '<div class="f-c" hidden><label>About the appeal</label><select class="i-ap"><option value="noResponse">No response to the appeal</option><option value="notDetermined">Not decided before the charge certificate</option><option value="inFavour">Decided in our favour</option></select><label>Case reference (if known)</label><input class="i-cref"></div>' +
          '<div class="f-d" hidden><div class="f-two"><div><label>Date paid</label><input type="date" class="i-pdate" value="' + esc(f.paid_on || "") + '"></div><div><label>Paid by</label><select class="i-pby"><option value="debit">Debit card</option><option value="credit">Credit card</option><option value="cheque">Cheque</option><option value="cash">Cash</option></select></div></div><label>Receipt reference</label><input class="i-rref"></div>' : "") +
        (late ? '<div class="f-note warn">The deadline on the court order has passed, so send <b>TE14</b> with it as well (switch to TE14 above to fill it in).</div>' : "") + "</div>" +
        '<div class="f-late" hidden><label class="f-opt"><input type="checkbox" class="i-more"><span><b>Asking for more time</b>Tick if the deadline hasn\'t passed yet and you just need longer. Leave unticked if it\'s already late.</span></label>' +
        '<label>Why it\'s late</label><textarea class="i-why" rows="4" placeholder="e.g. The order for recovery went to our old address and only reached us on 20 December."></textarea>' +
        '<p class="hint" style="margin:6px 0 0">Explain why you couldn\'t send it in time — not why you dispute the fine. Send it together with the ' + main + ".</p></div>" +
        '<div class="f-note">' + (main === "PE3" ? "<b>PE3 must be signed in front of a solicitor (Commissioner for Oaths), a court officer or a magistrate</b> before you send it. They may charge a small fee." : "Sign and date it by hand where shown.") +
        ' Then email it to <b>tec@justice.gov.uk</b> or post it to the Traffic Enforcement Centre, Northampton NN1 2LH. Nothing is sent automatically. Only tick a ground that\'s true: it\'s a statement to the court.</div>' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Close</button><button class="btn primary f-go">Fill in form</button></div>');
      var which = main;
      Array.prototype.forEach.call(ov.querySelectorAll(".f-which button"), function (b) {
        b.onclick = function () { which = b.getAttribute("data-w"); Array.prototype.forEach.call(ov.querySelectorAll(".f-which button"), function (x) { x.classList.toggle("on", x === b); }); ov.q(".f-main").hidden = which === "TE14"; ov.q(".f-late").hidden = which !== "TE14"; ov.err(""); };
      });
      Array.prototype.forEach.call(ov.querySelectorAll('input[name="g"]'), function (r) {
        r.onchange = function () {
          Array.prototype.forEach.call(ov.querySelectorAll(".f-main .f-opt"), function (o) { o.classList.toggle("on", o.contains(r) && r.checked); });
          var c = ov.q(".f-c"), d = ov.q(".f-d"); if (c) c.hidden = r.value !== "C"; if (d) d.hidden = r.value !== "D";
        };
      });
      var sl = ov.q(".f-set"); if (sl) sl.onclick = function (e) { e.preventDefault(); ov.close(); settings(); };
      ov.q(".f-go").onclick = function () {
        var b = this, o = {};
        if (which === "TE14") {
          o.reasons = ov.q(".i-why").value.trim(); o.moreTime = ov.q(".i-more").checked;
          if (!o.reasons) { ov.err("Say why it's late — the court needs a reason."); return; }
        } else {
          var g = ov.querySelector('input[name="g"]:checked');
          if (!g) { ov.err("Pick the one ground that applies."); return; }
          o.ground = g.value;
          if (main === "TE13" && g.value === "C") { o.appeal = ov.q(".i-ap").value; o.caseRef = ov.q(".i-cref").value.trim(); }
          if (main === "TE13" && g.value === "D") { o.paidOn = ov.q(".i-pdate").value; o.paidBy = ov.q(".i-pby").value; o.receipt = ov.q(".i-rref").value.trim(); }
        }
        b.disabled = true; b.textContent = "Filling in…"; ov.err("");
        call({ action: "form", id: f.id, form: which, options: o }).then(function (r) {
          savePdf(r.pdf, r.filename);
          b.disabled = false; b.textContent = "Fill in again";
          var h = (f.history || []).concat([{ at: new Date().toISOString(), by: "", what: which + " prepared" + (o.ground ? " (ground " + o.ground + ")" : "") }]);
          f.history = h;
          ov.err("");
          var ok = ov.q(".f-done"); if (!ok) { ok = document.createElement("div"); ok.className = "f-note ok f-done"; ov.q(".f-actions").before(ok); }
          ok.innerHTML = "<b>" + esc(r.filename) + "</b> is ready. Print it, sign it" + (which === "PE3" ? " in front of the solicitor/court officer" : "") + ", then send it to tec@justice.gov.uk.";
        }).catch(function (e) { ov.err(e.message); b.disabled = false; b.textContent = "Fill in form"; });
      };
    }

    // ---------- settings: details for the forms + vehicles ----------
    function settings() {
      var s = S.settings || {}, vs = (S.vehicles || []).slice();
      function f(k, label, ph) { return "<label>" + label + '</label><input data-k="' + k + '" value="' + esc(s[k] || "") + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ">"; }
      var ov = overlay(head("Fines settings") +
        '<p class="hint" style="margin-top:0">These go on the court forms. The fines are addressed to the company, so the forms are signed by an officer of the company (e.g. a director).</p>' +
        '<div class="f-two"><div>' + f("title", "Title", "Mr") + "</div><div>" + f("first", "First name") + "</div></div>" + f("last", "Last name") + f("position", "Position", "Director") +
        f("company", "Company name") + f("line1", "Address line 1") + f("line2", "Address line 2") + '<div class="f-two"><div>' + f("town", "Town") + "</div><div>" + f("postcode", "Postcode") + "</div></div>" + f("email", "Email for the court", "fines@renowize.co.uk") +
        '<h3 style="margin:20px 0 0">Why the letters were missed</h3><p class="hint" style="margin:4px 0 0">Used for the late (TE14) applications. Keep it factual — it\'s a statement to the court.</p>' +
        f("prev_address", "Previous address (where the letters went)") + '<div class="f-two"><div><label>Moved on</label><input type="date" data-k="moved_on" value="' + esc(s.moved_on || "") + '"></div><div><label>First got these letters</label><input type="date" data-k="received_on" value="' + esc(s.received_on || "") + '"></div></div>' +
        '<h3 style="margin:20px 0 0">Email</h3><p class="hint" style="margin:4px 0 0">The app sends from <b>fines@renowize.co.uk</b>' + (S.mail ? "." : " — the mailbox password hasn\'t been saved yet.") + '</p><button class="btn ghost small f-mtest" style="margin-top:8px">Send a test email</button><p class="hint f-mres" style="margin:6px 0 0"></p>' +
        '<h3 style="margin:20px 0 0">Vehicles</h3><p class="hint" style="margin:4px 0 0">Each van and who usually drives it — used to suggest the driver.</p><div class="f-vs"></div>' +
        '<button class="btn ghost small f-vadd" style="margin-top:10px">+ Add vehicle</button>' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Cancel</button><button class="btn primary f-go">Save</button></div>');
      function vdraw() {
        ov.q(".f-vs").innerHTML = vs.map(function (v, i) {
          return '<div class="f-vrow" data-i="' + i + '"><input class="v-r" value="' + esc(v.vrm) + '" placeholder="Reg" autocapitalize="characters" style="max-width:110px"><select class="v-d"><option value="">Usual driver…</option>' +
            S.team.map(function (t) { return '<option value="' + t.id + '"' + (v.driver_id === t.id ? " selected" : "") + ">" + esc(t.name) + "</option>"; }).join("") + '</select><button aria-label="Remove" class="v-x">×</button></div>';
        }).join("");
        Array.prototype.forEach.call(ov.querySelectorAll(".f-vrow"), function (r) {
          var i = Number(r.getAttribute("data-i"));
          r.querySelector(".v-r").oninput = function () { vs[i].vrm = this.value; };
          r.querySelector(".v-d").onchange = function () { vs[i].driver_id = this.value; vs[i].driver_name = this.value ? (S.team.filter(function (t) { return t.id === this.value; }, this)[0] || {}).name : ""; };
          r.querySelector(".v-x").onclick = function () { vs.splice(i, 1); vdraw(); };
        });
      }
      vdraw();
      ov.q(".f-mtest").onclick = function () {
        var b = this, res = ov.q(".f-mres"); b.disabled = true; res.textContent = "Sending…";
        call({ action: "email-test" }).then(function () { res.textContent = "Sent ✓ — check the fines@renowize.co.uk inbox."; }).catch(function (e) {
          res.textContent = /535/.test(e.message) ? "One.com refused the password (535). Check the fines@ mailbox password, then update FINES_SMTP_PASS in Supabase." : e.message; }).then(function () { b.disabled = false; });
      };
      ov.q(".f-vadd").onclick = function () { vs.push({ vrm: "", label: "", driver_id: "", driver_name: "" }); vdraw(); var all = ov.querySelectorAll(".v-r"); all[all.length - 1].focus(); };
      ov.q(".f-go").onclick = function () {
        var b = this, out = {};
        Array.prototype.forEach.call(ov.querySelectorAll("[data-k]"), function (i) { out[i.getAttribute("data-k")] = i.value.trim(); });
        out.county = s.county || ""; out.country = s.country || "United Kingdom"; out.reasons = s.reasons || "";
        b.disabled = true; ov.err("");
        Promise.all([call({ action: "settings", settings: out }), call({ action: "vehicles", vehicles: vs })]).then(function (r) {
          S.settings = r[0].settings; S.vehicles = r[1].vehicles; ov.close();
        }).catch(function (e) { ov.err(e.message); b.disabled = false; });
      };
    }


    // ---------- drivers ----------
    function profileMatches(f) {
      if (!f.vrm) return [];
      return (S.drivers || []).filter(function (d) {
        return (d.vans || []).some(function (v) { return v.vrm === f.vrm && (!f.offence_date || ((!v.from || v.from <= f.offence_date) && (!v.to || v.to >= f.offence_date))); });
      });
    }
    function drivers() {
      var list = JSON.parse(JSON.stringify(S.drivers || []));
      var ov = overlay(head("Drivers") + '<div class="f-dl"></div><button class="btn ghost f-dadd" style="margin-top:12px;width:100%">+ Add a driver</button>' +
        '<div class="f-note" style="margin-top:14px">A fine stays the company\'s with the council (you\'re the registered keeper). Use <b>Recharge to driver</b> on a fine to pass the cost on — for employees, only with their written agreement to deductions.</div>' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Close</button></div>');
      function owed(d) {
        var fs = S.fines.filter(function (f) { return f.recharge === "driver" && (f.driver_id === "p:" + d.id || (f.driver_name || "").toLowerCase() === d.name.toLowerCase()); });
        return { n: fs.length, sum: fs.reduce(function (a, f) { return a + (Number(isOpen(f) ? f.amount_due : f.paid_amount || f.amount_due) || 0); }, 0) };
      }
      function ldraw() {
        ov.q(".f-dl").innerHTML = list.length ? list.map(function (d, i) {
          var o = owed(d);
          return '<div class="f-opt" data-i="' + i + '"><span><b>' + esc(d.name) + "</b>" + esc([{ employee: "Employee", subcontractor: "Subcontractor", other: "Other" }[d.type], (d.vans || []).map(function (v) { return v.vrm; }).join(", "), d.agreement ? "agreement signed" : "no agreement yet"].filter(Boolean).join(" · ")) +
            (o.n ? '<br><span style="color:#9A4A12;font-weight:600">' + o.n + " fine" + (o.n > 1 ? "s" : "") + " to recharge · " + gbp(o.sum) + "</span>" : "") + "</span></div>";
        }).join("") : '<p class="hint" style="margin:0">No drivers yet. Add each person who drives a company van, with the vans and dates — fines then match to them automatically.</p>';
        Array.prototype.forEach.call(ov.querySelectorAll(".f-dl .f-opt"), function (o) { o.onclick = function () { edit(Number(o.getAttribute("data-i"))); }; });
      }
      function save() { return call({ action: "drivers-save", drivers: list }).then(function (r) { S.drivers = r.drivers; list = JSON.parse(JSON.stringify(r.drivers)); ldraw(); relist(); }); }
      function edit(i) {
        var d = i >= 0 ? list[i] : { id: "", name: "", type: "employee", phone: "", email: "", address: "", licence: "", agreement: false, notes: "", vans: [] };
        var vans = (d.vans || []).slice();
        var e = overlay(head(i >= 0 ? d.name : "New driver") +
          '<label>Full name</label><input class="d-n" value="' + esc(d.name) + '">' +
          '<label>Works as</label><div class="f-seg d-t">' + [["employee", "Employee"], ["subcontractor", "Subcontractor"], ["other", "Other"]].map(function (t) { return '<button class="chip' + (d.type === t[0] ? " on" : "") + '" data-t="' + t[0] + '">' + t[1] + "</button>"; }).join("") + "</div>" +
          '<div class="f-two"><div><label>Phone</label><input class="d-p" value="' + esc(d.phone) + '" inputmode="tel"></div><div><label>Email</label><input class="d-e" value="' + esc(d.email) + '" inputmode="email"></div></div>' +
          '<label>Home address</label><input class="d-a" value="' + esc(d.address) + '"><label>Driving licence number</label><input class="d-l" value="' + esc(d.licence) + '" autocapitalize="characters">' +
          '<label>Vans and dates</label><div class="d-vs"></div><button class="btn ghost small d-vadd" style="margin-top:8px">+ Add a van</button>' +
          '<label class="f-opt" style="margin-top:12px"><input type="checkbox" class="d-ag"' + (d.agreement ? " checked" : "") + '><span><b>Driver agreement signed</b>They agreed in writing to pay fines they cause (needed before deducting from wages).</span></label>' +
          '<label>Notes</label><textarea class="d-no" rows="2">' + esc(d.notes) + "</textarea>" +
          '<div class="f-err" hidden></div><div class="f-actions">' + (i >= 0 ? '<button class="btn ghost d-del" style="color:#A4281D">Remove</button>' : '<button class="btn ghost f-x">Cancel</button>') + '<button class="btn primary d-go">Save</button></div>');
        var type = d.type;
        Array.prototype.forEach.call(e.querySelectorAll(".d-t .chip"), function (c) { c.onclick = function () { type = c.getAttribute("data-t"); Array.prototype.forEach.call(e.querySelectorAll(".d-t .chip"), function (x) { x.classList.toggle("on", x === c); }); }; });
        function vdraw() {
          e.q(".d-vs").innerHTML = vans.map(function (v, k) {
            return '<div class="f-vrow" data-k="' + k + '"><input class="v-r" value="' + esc(v.vrm) + '" placeholder="Reg" autocapitalize="characters" style="max-width:100px"><input type="date" class="v-f" value="' + esc(v.from || "") + '" aria-label="From"><input type="date" class="v-t" value="' + esc(v.to || "") + '" aria-label="To (blank = still has it)"><button class="v-x" aria-label="Remove">×</button></div>';
          }).join("") + (vans.length ? '<p class="hint" style="margin:4px 0 0">From – to. Leave "to" empty if they still drive it.</p>' : "");
          Array.prototype.forEach.call(e.querySelectorAll(".d-vs .f-vrow"), function (r) {
            var k = Number(r.getAttribute("data-k"));
            r.querySelector(".v-r").oninput = function () { vans[k].vrm = this.value.replace(/\s+/g, "").toUpperCase(); };
            r.querySelector(".v-f").onchange = function () { vans[k].from = this.value; };
            r.querySelector(".v-t").onchange = function () { vans[k].to = this.value; };
            r.querySelector(".v-x").onclick = function () { vans.splice(k, 1); vdraw(); };
          });
        }
        vdraw();
        e.q(".d-vadd").onclick = function () { vans.push({ vrm: "", from: "", to: "" }); vdraw(); };
        var del = e.q(".d-del"); if (del) del.onclick = function () { if (!confirm("Remove " + d.name + "?")) return; list.splice(i, 1); save().then(function () { e.close(); }).catch(function (x) { e.err(x.message); }); };
        e.q(".d-go").onclick = function () {
          var b = this, n = e.q(".d-n").value.trim();
          if (!n) { e.err("Add their name."); return; }
          var out = { id: d.id, name: n, type: type, phone: e.q(".d-p").value.trim(), email: e.q(".d-e").value.trim(), address: e.q(".d-a").value.trim(), licence: e.q(".d-l").value.trim(),
            agreement: e.q(".d-ag").checked, notes: e.q(".d-no").value.trim(), vans: vans.filter(function (v) { return v.vrm; }) };
          if (i >= 0) list[i] = out; else list.push(out);
          b.disabled = true; save().then(function () { e.close(); }).catch(function (x) { e.err(x.message); b.disabled = false; if (i < 0) list.pop(); });
        };
      }
      ov.q(".f-dadd").onclick = function () { edit(-1); };
      ldraw();
    }

    // ---------- court: prepare and send the late applications ----------
    function defaultReason() {
      var me = S.settings || {};
      var moved = me.moved_on ? new Date(me.moved_on + "T12:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "[month and year]";
      var got = me.received_on ? d8(me.received_on) : "[date]";
      return (me.company || "Renowize Ltd") + " moved from " + (me.prev_address || "[previous address]") + " to " + [me.line1, me.town, me.postcode].filter(Boolean).join(", ") + " in " + moved + ". " +
        "The Notice to Owner and the later letters for this penalty charge were sent to our previous address and did not reach us. " +
        "We first received them on " + got + ", after the time for responding had passed. We have acted promptly since then and ask for permission to file our witness statement out of time.";
    }
    function drawCourt() {
      var me = S.settings || {};
      if (!me.reasons) me.reasons = defaultReason();
      var court = S.fines.filter(function (f) { return isOpen(f) && /order|warrant|enforce/.test(f.stage || ""); });
      var sent = function (f) { return (f.forms || []).filter(function (x) { return x.sent_to; })[0]; };
      var te13 = court.filter(function (f) { return tecForm(f) === "TE13"; }), pe3 = court.filter(function (f) { return tecForm(f) === "PE3"; }), other = court.filter(function (f) { return !tecForm(f); });
      var ready = te13.filter(function (f) { return !sent(f); });
      var miss = [];
      if (!me.first || !me.last) miss.push("your full name"); if (!me.line1 || !me.postcode) miss.push("the company address"); if (!me.prev_address) miss.push("the previous address"); if (!me.received_on) miss.push("when you got the letters");
      if (!S.mailOn) miss.push("the email password (FINES_SMTP_PASS)");
      if (!S.pick) S.pick = {};
      function row(f, can) {
        var s = sent(f);
        return '<label class="f-crow' + (s ? " done" : "") + '">' + (can && !s ? '<input type="checkbox" class="c-pick" data-id="' + f.id + '"' + (S.pick[f.id] !== false ? " checked" : "") + ">" : '<span class="c-sp"></span>') +
          '<span class="c-main"><b>' + esc(f.pcn_missing ? "Ref " + (f.agent_ref || f.pcn) : f.pcn) + "</b> · " + esc(f.issuer || f.agent || "") + "<br>" + plate(f.vrm) + ' <span class="pill f-stage ' + stageCls(f) + '">' + esc(stageName(f.stage)) + "</span>" +
          (s ? ' <span class="pill f-due green">Sent ' + esc(d8(String(s.at).slice(0, 10))) + "</span>" : "") + '</span><span class="c-amt">' + gbp(f.amount_due) + "</span>" +
          '<button class="btn ghost small c-dl" data-id="' + f.id + '" data-f="' + (tecForm(f) || "") + '">PDFs</button></label>';
      }
      el.innerHTML = '<button class="back f-back">← Fines</button><div class="f-top"><div class="f-tt"><h2>Court forms</h2><p class="f-sub">Late applications to the Traffic Enforcement Centre for fines at court or bailiff stage</p></div></div>' +
        '<div class="card f-steps"><b>How this works</b><ol><li>Check the reason below (it goes on every TE14).</li><li>Tick the fines it\'s true for.</li><li>Confirm and send — each fine gets its own email to <b>tec@justice.gov.uk</b> with TE14 + TE13 attached, signed with your typed name. A copy lands in fines@.</li><li>The TEC puts enforcement on hold while it decides; if it agrees, the council has to start again from a new Notice to Owner, without the extra charges.</li></ol></div>' +
        (miss.length ? '<div class="f-note warn">Before sending, add ' + miss.join(", ") + ' in <a href="#" class="c-set">Settings</a>.</div>' : "") +
        '<div class="card"><h3>Reason it\'s late (TE14)</h3><textarea class="c-why" rows="6">' + esc(me.reasons) + '</textarea><div class="f-btnrow"><button class="btn ghost small c-reset">Reset to the standard wording</button><button class="btn ghost small c-save">Save wording</button></div>' +
        '<p class="hint" style="margin:8px 0 0">Ground on the TE13: <b>A — we did not receive the Notice to Owner</b>. Only send it for fines where that\'s true.</p></div>' +
        '<div class="card"><h3>Can be emailed now (TE13 + TE14) · ' + te13.length + "</h3>" + (te13.length ? te13.map(function (f) { return row(f, true); }).join("") : '<p class="hint" style="margin:0">None.</p>') + "</div>" +
        (pe3.length ? '<div class="card"><h3>Sign with a solicitor (PE3 + TE14) · ' + pe3.length + '</h3><p class="hint" style="margin:0 0 6px">London moving traffic, congestion, ULEZ and tunnel fines. These are statutory declarations: sign them in the app <b>with the solicitor next to you</b> (or a court officer / magistrate). Both signatures go onto the official PE3, then send it from here.</p>' +
          pe3.map(function (f) { var sw = (f.forms || []).filter(function (x) { return x.sworn; }).pop(), st = sent(f);
            return '<label class="f-crow' + (st ? " done" : "") + '">' + (!st ? '<input type="checkbox" class="p-pick" data-id="' + f.id + '"' + (S.ppick && S.ppick[f.id] === false ? "" : " checked") + ">" : '<span class="c-sp"></span>') +
              '<span class="c-main"><b>' + esc(f.pcn) + "</b> · " + esc(f.issuer || "") + "<br>" + plate(f.vrm) + ' <span class="pill f-stage ' + stageCls(f) + '">' + esc(stageName(f.stage)) + "</span>" +
              (st ? ' <span class="pill f-due green">Sent ' + esc(d8(String(st.at).slice(0, 10))) + "</span>" : sw ? ' <span class="pill f-due green">Signed · ' + esc(sw.witness) + "</span>" : ' <span class="pill f-due">Not signed</span>') +
              '</span><span class="c-amt">' + gbp(f.amount_due) + "</span>" + (sw ? '<button class="btn ghost small p-dl" data-id="' + f.id + '" data-w="PE3">Signed PE3</button><button class="btn ghost small p-dl" data-id="' + f.id + '" data-w="TE14">TE14</button>' : '<button class="btn ghost small c-dl" data-id="' + f.id + '" data-f="PE3">PDFs</button>') + "</label>"; }).join("") +
          '<div class="f-btnrow" style="margin-top:12px"><button class="btn primary p-sign"' + (miss.filter(function (m) { return m.indexOf("FINES_SMTP") < 0; }).length ? " disabled" : "") + '>Sign with solicitor</button><button class="btn ghost p-send">Send signed to the TEC</button></div><p class="hint p-res" style="margin:8px 0 0"></p></div>' : "") +
        (other.length ? '<div class="card"><h3>Not a Traffic Enforcement Centre fine · ' + other.length + "</h3>" + other.map(function (f) { return row(f, false); }).join("") + "</div>" : "") +
        '<div class="card c-send"><label class="f-opt"><input type="checkbox" class="c-ok"><span><b>I confirm the statements are true for every ticked fine</b>and I\'m authorised to sign them for ' + esc(me.company || "Renowize Ltd") + ".</span></label>" +
        '<button class="btn primary c-go" style="width:100%;margin-top:10px"' + (miss.length || !ready.length ? " disabled" : "") + ">Send to the Traffic Enforcement Centre</button><p class=\"hint c-res\" style=\"margin:8px 0 0\"></p></div>";
      el.querySelector(".f-back").onclick = function () { S.view = "list"; draw(); };
      var cs = el.querySelector(".c-set"); if (cs) cs.onclick = function (e) { e.preventDefault(); settings(); };
      var why = el.querySelector(".c-why");
      el.querySelector(".c-reset").onclick = function () { why.value = defaultReason(); };
      function saveWhy() { var s2 = Object.assign({}, S.settings, { reasons: why.value.trim() }); return call({ action: "settings", settings: s2 }).then(function (r) { S.settings = r.settings; }); }
      el.querySelector(".c-save").onclick = function () { var b = this; b.disabled = true; saveWhy().then(function () { b.textContent = "Saved ✓"; }).catch(function (e) { alert(e.message); }).then(function () { b.disabled = false; }); };
      Array.prototype.forEach.call(el.querySelectorAll(".c-pick"), function (c) { c.onchange = function () { S.pick[c.getAttribute("data-id")] = c.checked; }; });
      Array.prototype.forEach.call(el.querySelectorAll(".c-dl"), function (b) {
        b.onclick = function (e) {
          e.preventDefault(); var f = byId(b.getAttribute("data-id")), main = b.getAttribute("data-f"); if (!main) { alert("No court form for this type of fine."); return; }
          b.disabled = true; b.textContent = "…";
          call({ action: "form", id: f.id, form: main, options: { ground: "A" } }).then(function (r) { savePdf(r.pdf, r.filename); return call({ action: "form", id: f.id, form: "TE14", options: { reasons: why.value.trim() } }); })
            .then(function (r) { savePdf(r.pdf, r.filename); }).catch(function (x) { alert(x.message); }).then(function () { b.disabled = false; b.textContent = "PDFs"; });
        };
      });
      if (!S.ppick) S.ppick = {};
      Array.prototype.forEach.call(el.querySelectorAll(".p-pick"), function (c) { c.onchange = function () { S.ppick[c.getAttribute("data-id")] = c.checked; }; });
      Array.prototype.forEach.call(el.querySelectorAll(".p-dl"), function (b) {
        b.onclick = function (e) { e.preventDefault(); b.disabled = true;
          scall({ action: "file", id: b.getAttribute("data-id"), which: b.getAttribute("data-w") }).then(function (r) { savePdf(r.pdf, r.filename); }).catch(function (x) { alert(x.message); }).then(function () { b.disabled = false; }); };
      });
      var ps = el.querySelector(".p-sign");
      if (ps) ps.onclick = function () {
        var ids = pe3.filter(function (f) { return !sent(f) && S.ppick[f.id] !== false; }).map(function (f) { return f.id; });
        if (!ids.length) { el.querySelector(".p-res").textContent = "Tick at least one fine."; return; }
        if (why.value.trim().length < 80 || /\[/.test(why.value)) { el.querySelector(".p-res").textContent = "Finish the reason first — fill in the parts in [brackets]."; return; }
        saveWhy().then(function () { signSession(ids.map(byId)); });
      };
      var pd = el.querySelector(".p-send");
      if (pd) pd.onclick = function () {
        var res = el.querySelector(".p-res");
        var ids = pe3.filter(function (f) { return !sent(f) && (f.forms || []).some(function (x) { return x.sworn; }); }).map(function (f) { return f.id; });
        if (!ids.length) { res.textContent = "Nothing signed and waiting to send."; return; }
        if (!confirm("Email " + ids.length + " signed PE3 application" + (ids.length > 1 ? "s" : "") + " to the Traffic Enforcement Centre now?")) return;
        pd.disabled = true; var done = [], bad = [];
        var chunks = []; for (var i = 0; i < ids.length; i += 4) chunks.push(ids.slice(i, i + 4));
        chunks.reduce(function (pr, ch) { return pr.then(function () { res.textContent = "Sending… " + done.length + " of " + ids.length; return scall({ action: "send", ids: ch, confirm: true }).then(function (r) { r.results.forEach(function (x) { (x.ok ? done : bad).push(x); }); }); }); }, Promise.resolve())
          .then(function () { return call({ action: "list" }); }).then(function (r) { S.fines = r.fines || S.fines; drawCourt(); var r2 = el.querySelector(".p-res"); if (r2) r2.textContent = done.length + " sent." + (bad.length ? " Not sent: " + bad.map(function (x) { return (x.pcn || "") + " (" + x.error + ")"; }).join("; ") : ""); })
          .catch(function (e) { res.textContent = e.message; pd.disabled = false; });
      };
      el.querySelector(".c-go").onclick = function () {
        var b = this, res = el.querySelector(".c-res");
        var ids = ready.filter(function (f) { return S.pick[f.id] !== false; }).map(function (f) { return f.id; });
        if (!ids.length) { res.textContent = "Tick at least one fine."; return; }
        if (!el.querySelector(".c-ok").checked) { res.textContent = "Tick the confirmation first."; return; }
        if (why.value.trim().length < 80 || /\[/.test(why.value)) { res.textContent = "Finish the reason — fill in the parts in [brackets]."; return; }
        if (!confirm("Send " + ids.length + " application" + (ids.length > 1 ? "s" : "") + " to the Traffic Enforcement Centre now?")) return;
        b.disabled = true;
        var done = [], bad = [], chunks = [];
        for (var i = 0; i < ids.length; i += 4) chunks.push(ids.slice(i, i + 4));
        saveWhy().then(function () {
          return chunks.reduce(function (pr, ch) {
            return pr.then(function () {
              res.textContent = "Sending… " + done.length + " of " + ids.length;
              return call({ action: "court-send", ids: ch, confirm: true, reason: why.value.trim() }).then(function (r) {
                r.results.forEach(function (x) { (x.ok ? done : bad).push(x); });
              });
            });
          }, Promise.resolve());
        }).then(function () { return call({ action: "list" }); }).then(function (r) {
          S.fines = r.fines || S.fines; drawCourt();
          var msg = done.length + " sent." + (bad.length ? " " + bad.length + " not sent: " + bad.map(function (x) { return (x.pcn || "") + " (" + x.error + ")"; }).join("; ") : "");
          var r2 = el.querySelector(".c-res"); if (r2) r2.textContent = msg;
        }).catch(function (e) { res.textContent = e.message; b.disabled = false; });
      };
    }

    // ---------- messages (fines@renowize.co.uk) ----------
    function mailRow(m) {
      var who = m.direction === "in" ? (m.from_name || m.from_addr || "") : "To " + (m.to_addr || "");
      var fs = (m.fine_ids || []).map(byId).filter(Boolean);
      return '<div class="f-mrow' + (m.direction === "in" && !m.is_read ? " unread" : "") + '" data-m="' + m.id + '"><span class="dir ' + m.direction + '" aria-label="' + (m.direction === "in" ? "Received" : "Sent") + '">' + (m.direction === "in" ? "↓" : "↑") + "</span>" +
        '<span class="mm"><span class="mt"><b>' + esc(who) + "</b><small>" + esc(dtt(m.sent_at)) + "</small></span><span class=\"ms\">" + esc(m.subject || "(no subject)") + "</span>" +
        '<span class="mp">' + esc(String(m.body || "").replace(/\s+/g, " ").slice(0, 120)) + "</span>" +
        ((m.attachments || []).length || fs.length ? '<span class="mx">' + ((m.attachments || []).length ? '<span class="pill f-stage s-rej">📎 ' + m.attachments.length + "</span>" : "") + fs.slice(0, 3).map(function (f) { return '<span class="pill f-stage">' + esc(f.pcn_missing ? f.agent_ref || f.pcn : f.pcn) + "</span>"; }).join("") + "</span>" : "") + "</span></div>";
    }
    function drawMail() {
      var all = Array.isArray(S.mail) ? S.mail : [];
      var list = all.filter(function (m) { return (S.box === "all" || m.direction === S.box) && (!S.mailFine || (m.fine_ids || []).indexOf(S.mailFine) >= 0); });
      var q = (S.mq || "").toLowerCase();
      if (q) list = list.filter(function (m) { return [m.subject, m.body, m.from_addr, m.from_name, m.to_addr].join(" ").toLowerCase().indexOf(q) >= 0; });
      var fine = S.mailFine && byId(S.mailFine);
      el.innerHTML = '<button class="back f-back">← Fines</button><div class="f-top"><div class="f-tt"><h2>Messages</h2><p class="f-sub">fines@renowize.co.uk · checked every 10 minutes' + (S.mailAt ? " · last " + esc(dtt(S.mailAt)) : "") + '</p></div><div class="f-acts"><button class="btn ghost f-sync">Check now</button><button class="btn primary f-new">New email</button></div></div>' +
        (fine ? '<div class="f-note">Showing emails for <b>' + esc(fine.pcn) + '</b> · <a href="#" class="f-unf">show all</a></div>' : "") +
        '<div class="f-chips">' + [["all", "All"], ["in", "Inbox" + (S.unread ? " · " + S.unread : "")], ["out", "Sent"]].map(function (c) { return '<button class="chip' + (S.box === c[0] ? " on" : "") + '" data-b="' + c[0] + '">' + c[1] + "</button>"; }).join("") + "</div>" +
        '<input class="search f-mq" placeholder="Search emails" value="' + esc(S.mq || "") + '" style="margin-top:10px">' +
        '<div class="card" style="margin-top:12px;padding:4px 0">' + (list.length ? list.map(mailRow).join("") : '<p class="hint" style="margin:14px 16px">' + (Array.isArray(S.mail) ? "No emails here yet." : "Loading…") + "</p>") + "</div>";
      el.querySelector(".f-back").onclick = function () { S.view = "list"; draw(); };
      var u = el.querySelector(".f-unf"); if (u) u.onclick = function (e) { e.preventDefault(); S.mailFine = null; drawMail(); };
      Array.prototype.forEach.call(el.querySelectorAll("[data-b]"), function (b) { b.onclick = function () { S.box = b.getAttribute("data-b"); drawMail(); }; });
      var mq = el.querySelector(".f-mq"); mq.oninput = function () { S.mq = mq.value; var p = mq.selectionStart; drawMail(); var n = el.querySelector(".f-mq"); n.focus(); n.setSelectionRange(p, p); };
      Array.prototype.forEach.call(el.querySelectorAll(".f-mrow"), function (r) { r.onclick = function () { openMail(r.getAttribute("data-m")); }; });
      el.querySelector(".f-new").onclick = function () { compose({ fine_ids: S.mailFine ? [S.mailFine] : [] }); };
      el.querySelector(".f-sync").onclick = function () {
        var b = this; b.disabled = true; b.textContent = "Checking…";
        mcall({ action: "sync" }).then(function () { return loadMail(); }).catch(function (e) { alert(e.message); }).then(function () { if (S.view === "mail") drawMail(); });
      };
    }
    function openMail(id) {
      var m = (S.mail || []).filter(function (x) { return x.id === id; })[0]; if (!m) return;
      if (m.direction === "in" && !m.is_read) { m.is_read = true; S.unread = Math.max(0, (S.unread || 1) - 1); mcall({ action: "read", id: m.id }).catch(function () {}); }
      var fs = (m.fine_ids || []).map(byId).filter(Boolean);
      var ov = overlay(head(m.subject || "(no subject)") +
        '<div class="f-mhead"><div><b>' + esc(m.direction === "in" ? (m.from_name ? m.from_name + " <" + m.from_addr + ">" : m.from_addr) : "fines@renowize.co.uk") + "</b></div><div>To " + esc(m.to_addr || "") + (m.cc_addr ? " · Cc " + esc(m.cc_addr) : "") + "</div><div>" + esc(dtt(m.sent_at)) + (m.sent_by ? " · sent by " + esc(m.sent_by) : "") + "</div></div>" +
        '<div class="f-mbody">' + esc(m.body || "") + "</div>" +
        ((m.attachments || []).length ? '<label>Attachments</label><div class="f-matt">' + m.attachments.map(function (a) { return a.url ? '<a href="' + esc(a.url) + '" target="_blank" rel="noopener">📎 ' + esc(a.name) + "</a>" : "<span>📎 " + esc(a.name) + (a.skipped ? " (too big to keep)" : "") + "</span>"; }).join("") + "</div>" : "") +
        '<label>Linked fines</label><div class="f-mfines">' + (fs.length ? fs.map(function (f) { return '<button class="chip" data-f="' + f.id + '">' + esc(f.pcn) + (f.issuer ? " · " + esc(f.issuer) : "") + "</button>"; }).join("") : '<span class="hint">Not linked to a fine yet.</span>') + '</div><button class="btn ghost small f-link" style="margin-top:8px">+ Link to a fine</button>' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Close</button>' + (m.direction === "in" ? '<button class="btn primary f-rep">Reply</button>' : '<button class="btn primary f-fwd">Send again / forward</button>') + "</div>");
      Array.prototype.forEach.call(ov.querySelectorAll(".f-mfines [data-f]"), function (b) { b.onclick = function () { ov.close(); S.view = "list"; S.open = b.getAttribute("data-f"); draw(); }; });
      ov.q(".f-link").onclick = function () {
        pickFine("Link this email to a fine", "", null, function (f, pv) {
          return mcall({ action: "link", id: m.id, fine_id: f.id }).then(function (r) { m.fine_ids = r.fine_ids; pv.close(); ov.close(); openMail(m.id); if (S.view === "mail") drawMail(); });
        });
      };
      var rep = ov.q(".f-rep"); if (rep) rep.onclick = function () {
        ov.close();
        compose({ to: m.from_addr, subject: /^re:/i.test(m.subject || "") ? m.subject : "Re: " + (m.subject || ""), fine_ids: m.fine_ids || [],
          text: "\n\n\n--- On " + dtt(m.sent_at) + ", " + (m.from_name || m.from_addr) + " wrote:\n" + String(m.body || "").split("\n").map(function (l) { return "> " + l; }).join("\n").slice(0, 6000) });
      };
      var fw = ov.q(".f-fwd"); if (fw) fw.onclick = function () { ov.close(); compose({ to: "", subject: m.subject, text: m.body, fine_ids: m.fine_ids || [] }); };
    }
    function compose(o) {
      var me = S.settings || {};
      var sig = "\n\n" + [me.first, me.last].filter(Boolean).join(" ") + "\n" + (me.position || "Director") + ", " + (me.company || "Renowize Ltd") + "\nfines@renowize.co.uk";
      var ov = overlay(head("New email") +
        '<label>To</label><input class="m-to" value="' + esc(o.to || "") + '" inputmode="email" placeholder="name@example.com">' +
        '<label>Cc</label><input class="m-cc" inputmode="email" placeholder="optional">' +
        '<label>Subject</label><input class="m-su" value="' + esc(o.subject || "") + '">' +
        '<label>Message</label><textarea class="m-tx" rows="10">' + esc(o.text ? (o.text.charAt(0) === "\n" ? sig + o.text : o.text) : sig) + "</textarea>" +
        '<p class="hint" style="margin:6px 0 0">Sent from fines@renowize.co.uk' + ((o.fine_ids || []).length ? " and saved under the linked fine." : ".") + "</p>" +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Cancel</button><button class="btn primary m-go">Send</button></div>');
      var tx = ov.q(".m-tx"); tx.focus(); tx.setSelectionRange(0, 0);
      ov.q(".m-go").onclick = function () {
        var b = this; b.disabled = true; ov.err("");
        mcall({ action: "send", to: ov.q(".m-to").value, cc: ov.q(".m-cc").value, subject: ov.q(".m-su").value, text: tx.value, fine_ids: o.fine_ids || [] })
          .then(function () { ov.close(); return loadMail(); }).then(function () { if (S.view === "mail") drawMail(); })
          .catch(function (e) { ov.err(e.message); b.disabled = false; });
      };
    }

    // ---------- signing a PE3 with the solicitor present ----------
    function sigPad(box) {
      box.innerHTML = '<canvas class="sig-c" aria-label="Sign here with your finger or mouse"></canvas><div class="sig-bar"><span>Sign above</span><button type="button" class="sig-clear">Clear</button></div>';
      var c = box.querySelector("canvas"), ctx = c.getContext("2d"), drawn = false, last = null;
      function size() { var r = c.getBoundingClientRect(), k = window.devicePixelRatio || 1; c.width = r.width * k; c.height = r.height * k; ctx.scale(k, k); ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#14213D"; }
      setTimeout(size, 30);
      function pt(e) { var r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      c.addEventListener("pointerdown", function (e) { c.setPointerCapture(e.pointerId); last = pt(e); drawn = true; e.preventDefault(); });
      c.addEventListener("pointermove", function (e) { if (!last) return; var p = pt(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; e.preventDefault(); });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) { c.addEventListener(t, function () { last = null; }); });
      box.querySelector(".sig-clear").onclick = function () { ctx.clearRect(0, 0, c.width, c.height); drawn = false; };
      return { empty: function () { return !drawn; }, png: function () { return c.toDataURL("image/png"); } };
    }
    try { S.lastWitness = JSON.parse(localStorage.getItem("rzFinesWitness") || "null"); } catch (x) {}
    function signSession(fines) {
      var me = S.settings || {}, w = S.lastWitness || {};
      var list = fines.map(function (f) { return "<li><b>" + esc(f.pcn) + "</b> · " + esc(f.issuer || "") + " · " + esc(f.vrm || "") + " · " + gbp(f.amount_due) + "</li>"; }).join("");
      var ov = overlay(head("Sign with a solicitor") +
        '<div class="f-note">Do this with the solicitor (or court officer / magistrate) <b>physically next to you</b>. You sign first, then hand them the device.</div>' +
        '<label>Declarations being made (' + fines.length + ')</label><ul class="sig-list">' + list + "</ul>" +
        '<p class="hint" style="margin:6px 0 0">Ground on each PE3: <b>A — we did not receive the Notice to Owner / Penalty Charge Notice</b>. Late reason as on the Court forms page.</p>' +
        '<h3 class="sig-h">1 · ' + esc([me.first, me.last].filter(Boolean).join(" ") || "You") + " (" + esc(me.position || "Director") + ", " + esc(me.company || "Renowize Ltd") + ")</h3>" +
        '<label class="f-opt"><input type="checkbox" class="s-decl"><span><b>I solemnly and sincerely declare</b>that the contents of each declaration listed are true, by virtue of the Statutory Declarations Act 1835, and I\'m authorised to make them for the company.</span></label>' +
        '<div class="sig-box s-d"></div>' +
        '<h3 class="sig-h">2 · Witness</h3>' +
        '<div class="f-two"><div><label>First name</label><input class="w-f" value="' + esc(w.first || "") + '"></div><div><label>Last name</label><input class="w-l" value="' + esc(w.last || "") + '"></div></div>' +
        '<label>Firm (or court)</label><input class="w-firm" value="' + esc(w.firm || "") + '">' +
        '<label>Address line 1</label><input class="w-1" value="' + esc(w.line1 || "") + '"><label>Address line 2</label><input class="w-2" value="' + esc(w.line2 || "") + '">' +
        '<div class="f-two"><div><label>Town</label><input class="w-t" value="' + esc(w.town || "") + '"></div><div><label>Postcode</label><input class="w-p" value="' + esc(w.postcode || "") + '" autocapitalize="characters"></div></div>' +
        '<label>Witnessing as</label><div class="f-seg w-cap"><button class="chip on" data-c="commissioner">Solicitor / Commissioner for Oaths</button><button class="chip" data-c="officer">Court officer</button><button class="chip" data-c="jp">Magistrate</button></div>' +
        '<label class="f-opt" style="margin-top:12px"><input type="checkbox" class="s-wit"><span><b>I witnessed these declarations</b>made in my presence today, and I sign each declaration listed above.</span></label>' +
        '<div class="sig-box s-w"></div>' +
        '<div class="f-err" hidden></div><div class="f-actions"><button class="btn ghost f-x">Cancel</button><button class="btn primary s-go">Create signed forms</button></div>');
      var pd = sigPad(ov.q(".s-d")), pw = sigPad(ov.q(".s-w")), cap = "commissioner";
      Array.prototype.forEach.call(ov.querySelectorAll(".w-cap .chip"), function (b) { b.onclick = function () { cap = b.getAttribute("data-c"); Array.prototype.forEach.call(ov.querySelectorAll(".w-cap .chip"), function (x) { x.classList.toggle("on", x === b); }); }; });
      ov.q(".s-go").onclick = function () {
        var b = this, g = function (c) { return ov.q(c).value.trim(); };
        var wit = { first: g(".w-f"), last: g(".w-l"), firm: g(".w-firm"), line1: g(".w-1"), line2: g(".w-2"), town: g(".w-t"), postcode: g(".w-p"), capacity: cap };
        if (!ov.q(".s-decl").checked || pd.empty()) { ov.err("You need to tick your declaration and sign in box 1."); return; }
        if (!wit.first || !wit.last || !wit.firm || !wit.line1 || !wit.town || !wit.postcode) { ov.err("Add the witness's full name, firm and address."); return; }
        if (!ov.q(".s-wit").checked || pw.empty()) { ov.err("The witness needs to tick their box and sign in box 2."); return; }
        S.lastWitness = wit; try { localStorage.setItem("rzFinesWitness", JSON.stringify(wit)); } catch (x) {}
        wit.sig = pw.png();
        b.disabled = true; b.textContent = "Creating…";
        scall({ action: "sign", ids: fines.map(function (f) { return f.id; }), declarant_sig: pd.png(), witness: wit, declared: true, witnessed: true, reason: (S.settings || {}).reasons })
          .then(function (r) {
            var ok = r.results.filter(function (x) { return x.ok; }), bad = r.results.filter(function (x) { return !x.ok; });
            return call({ action: "list" }).then(function (l) { S.fines = l.fines || S.fines; ov.close(); drawCourt();
              var res = el.querySelector(".p-res"); if (res) res.textContent = ok.length + " signed and saved" + (bad.length ? ". Not signed: " + bad.map(function (x) { return (x.pcn || "") + " (" + x.error + ")"; }).join("; ") : "") + ". Check a signed PDF, then tap Send."; });
          }).catch(function (e) { ov.err(e.message); b.disabled = false; b.textContent = "Create signed forms"; });
      };
    }
    load();
  }

  function scan() {
    var els = document.querySelectorAll(".rz-fines:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
  }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
