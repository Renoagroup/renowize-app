/* Renowize field app — app language (v1): English, Bulgarian (Български), Turkish (Türkçe)
   The app's own words (buttons, labels, messages) are translated once by Wiz on the server and shared by everyone,
   so after the first use it's instant. Customer-facing things (job descriptions, invoices, reports, Write with Wiz)
   stay in English; Wiz answers questions in the person's language. Owners set each person's language in
   Manage → Language; anyone can also ask Wiz to "switch to Bulgarian / Turkish / English". */
(function () {
  var LANGS = { en: "English", bg: "Български", tr: "Türkçe" };
  var UI = new Set(["Listening…", "Thinking…", "Wiz is speaking. Tap to interrupt.", "Tap the circle to talk.", "End", "Talk to Wiz", "Allow microphone access for this site to talk to Wiz.", "This browser can't record audio. Try Chrome or Safari.", "Wiz couldn't hear that. Try again.", "Voice isn't switched on yet.", "Didn't catch that — try again.", "Couldn't hear that just now — try again.", "That was a bit long — try a shorter question.", "\" selected>", "\">Loading…", "\">No jobs assigned to you right now.", "\">No questions yet.", "\">Remove line", "\">Resume", "#E3DED3", "#E6EEF6", "#ECECEC", "#FBE3E0", "#FFF1D6", "% trade", "&&(0,l.jsx)(", "'+r.title+'", "'s login?", "(uploaded ✓)", "(you)", ")&&(0,l.jsxs)(", ")+new Date(e.endedAt).toLocaleString(", "), T.toPayOverdue > 0 ?", "),children:", "),children:[(0,l.jsx)(", "),children:e.qb?.invoice?", ").replace(/[&", ").replace(/_/g,", ").split(", ")[0].replace(/-/g,", "+ (job ? job.ref :", "+ (msgs.length ? \"Reply…\" : \"Ask Wiz anything…\") +", "+ Add advice", "+ Add item", "+ Add receipt", "+ After", "+ Before", "+ D.toPay.length +", "+ I.house +", "+ Log a day", "+ Progress", "+ String(x.getDate()).padStart(2,", "+ d(x.due) +", "+ e.break_mins +", "+ gbp(a.balance) +", "+ gbp(inv.total) +", "+ gbp(l.amount) +", "+ gbp(l.price) +", "+ groups[g[0]].length +", "+ job.ref :", "+ l.qty +", "+ list() +", "+ o.number :", "+ pad(ra.getHours()) +", "+ pad(ra.getMinutes()) :", "+ r.supplier +", "+ r.unit :", "+ rid() +", "+ s.slice(30, 90) +", "+ v.toLocaleString(", "+ x.number +", "+(xe.done?", "+A(N.end):", "+e.endedBy:", "+encodeURIComponent(i.trim()),", "+h.open_count+", "+k(h.accepted_at):", "+new Date(e.endedAt).toLocaleString(", ", tab: owner ?", ",(0,l.jsx)(", ",(0,l.jsxs)(", ",alt:", ",children:", ",children:(0,l.jsx)(", ",children:[", ",children:[(0,l.jsx)(", ",children:[N.ref,", ",children:[de(k.startAt),", ",children:[r.type,", ",children:[xe.label,(0,l.jsx)(", ",children:new Date().toLocaleDateString(", ",children:u?(0,l.jsx)(", ",children:xe.done?", ",disabled:!i,onClick:p,children:", ",done:!0,sub:h&&h.created_at?k(h.created_at):", ",e.endedAt?(e.startedAt?", ",hour:", ",inputMode:", ",k.hasCard&&(0,l.jsx)(", ",k.instructions,", ",k.quoted?", ",minute:", ",month:", ",n.name,", ",new Date(k.at).toLocaleString(", ",new Date(u.at).toLocaleDateString(", ",onClick:c,children:", ",onClick:d,children:", ",onClick:r,children:", ",onClick:s,children:", ",placeholder:", ",qty:1,price:", ",u.by,", ",u.endAt?new Date(u.endAt).toLocaleTimeString(", ",u.text,", ",viewBox:", ",year:", ". Estimates and invoices raised from job sheets go straight into QuickBooks, and their PDFs can be pulled back into the app.", ". It never shares anyone's location, only the status.", "2-digit", "6-month workmanship warranty", ": need ~", ": s).replace(/[&", ":e.repeatMonths+", ">Low", ">Normal", "? Its amount becomes £0 but it stays on record.", "? You can resume them here.", "A job title and a client are needed to create the sheet.", "ACCEPTED", "ANTHROPIC_API_KEY", "Accept", "Accepted", "Access code", "Access, parking, who to ask for, anything the team should know…", "Access, preferred contact, account terms…", "Account", "Add", "Add 20% VAT", "Add B&Q TradePoint, Wickes TradePro and your merchants with account numbers, discount rates and how to use them at the till.", "Add a bank account", "Add a client with contact details and their site addresses — ready to pick on future jobs and estimates.", "Add a note…", "Add a to-do", "Add a trade account — account number, discount and how the team uses it, with the trade card photo.", "Add account", "Add address", "Add advice", "Add client", "Add line", "Add line items first", "Add line items first — the client needs something to approve.", "Add material", "Add materials to quote lines", "Add receipt", "Add supplier", "Add the missing bits, then end the job", "Add to address book", "Add to van", "Add user", "Add your venues, estate agents and landlords — new job sheets pick them from this list.", "Added by", "Address book", "Adds it to QuickBooks so payments can be assigned to it.", "Advisory works", "After", "Afternoon", "All", "All clear", "All days (", "All jobs", "All materials must be bought through the company trade accounts below so the discount applies and the purchase reconciles in QuickBooks — no personal cards.", "Also pays other invoices", "Amount", "Amount received (£)", "Amounts include VAT, as recorded in QuickBooks. Bills only show if you record supplier bills in QuickBooks.", "Answers can be wrong — double-check anything safety-critical.", "Anyone", "App not ready — reopen the job.", "App not ready — try again.", "Apple Maps", "Approval link created — copy it and send to the client", "Approve", "Approved", "Arrived", "ArrowLeft", "ArrowRight", "Ask", "Ask Wiz", "Ask about a job", "Ask about this job", "Ask again here — no app update needed.", "Assign team (optional)", "Assigned to", "Assistant", "Attach the invoice PDF", "Back", "Backup", "Backup downloaded — keep it somewhere safe", "Backup failed", "Backup incl. photos", "Bank accounts", "Before", "Best way to fix a weeping compression joint?", "Bill", "Bills to pay", "Booked → On the way (arrival window) → On site → Done", "Booking & team", "Booking (optional)", "Branch / contact", "Branch, rep name, phone", "Break", "Break (mins)", "Buy on the company account — account no.", "By person", "By project", "Calendar", "Call", "Cancel", "Change my PIN", "Charge-out (with markup)", "Charge-out:", "Chase overdue invoices", "Chasers send from your One.com mailbox. In Supabase open Edge Functions → Secrets and add:", "Check for an answer", "Check the start and finish times.", "Checking prices…", "Checking the connection…", "Checking…", "Choose a PIN (4+ digits)", "Choose from client list", "Choose from gallery", "Clear", "Client", "Client & site", "Client approval", "Client contact details are held by the office — call the office if you need the client reached.", "Client documents", "Client notes & instructions", "Client or company name", "Client removed", "Client sees: on the way, arriving around", "Client sign-off", "Client tracking", "Clients", "Client’s full name", "Close", "Company access", "Company account no.", "Company account:", "Completed ·", "Completion Report", "Completion report", "Confirm day", "Connect QuickBooks", "Connect the company file — estimates & invoices", "Connect your email first", "Connected", "Connection problem.", "Contractor", "Contractor — sees assigned jobs only", "Contractors", "Copied", "Copy link", "Copy the link:", "Cost (paid to suppliers)", "Cost each £ (optional)", "Cost, 30 days", "Could not create the link — has the quote-links database setup been run?", "Could not delete the lead", "Could not enable notifications — has the notifications setup been run?", "Could not load job", "Could not read one of the images", "Could not save the receipts", "Could not update the lead - has the leads database setup been run?", "Couldn't check the PIN — try again.", "Couldn't check the sign-off.", "Couldn't create the PDF.", "Couldn't delete.", "Couldn't load advisory works.", "Couldn't load finances.", "Couldn't load hours.", "Couldn't load.", "Couldn't save the rate.", "Couldn't save the sign-off.", "Couldn't save — check your signal and try again.", "Couldn't save.", "Couldn't update.", "Couldn't work it out.", "Couldn’t load advisory works — check your connection and reopen the report.", "Couldn’t load the signature — check your connection and reopen the report.", "Couldn’t read that photo.", "Create a link the client opens on their phone — the quote laid out with your branding and one green", "Create an API key at platform.claude.com → Settings → API keys.", "Create approval link", "Create estimate", "Create first quote", "Create job", "Create owner login", "Create the", "Create the first owner login — you can add business partners and contractors afterwards in Manage → Team.", "Create tracking link", "Create your first quote and it becomes the job's record — photos, materials, bookings and invoicing all live on it.", "Created", "Customer email", "DAY DONE", "DONE", "Date", "Date received", "Day worked", "Days", "Days and hours the team have logged — approve, mark paid, set rates", "Default markup saved", "Default materials markup", "Default payment method", "Delete", "Delete invoice", "Delete photo", "Delete receipt", "Delete this advice", "Delete this advice?", "Delete this day", "Delete this day?", "Delete this lead?", "Delete this payment", "Delete this payment? The invoice will show as unpaid again.", "Delete this to-do?", "Deleting…", "Description", "Description of works", "Directions to site", "Directions ›", "Discount / trade card", "Doesn't repeat", "Done by", "Don’t chase", "Download", "Download backup", "Download estimate PDF", "Download invoice PDF", "Due", "Due date", "During our visit we noted the following recommendations. They are not part of the completed works — we’d be happy to quote for any of them.", "During the works", "Edit", "Edit advice", "Edit client", "Edit day", "Edit invoice", "Edit item", "Edit supplier", "Edit user", "Email", "End date", "Engineers", "Engineers on this job", "Engineers only see jobs assigned to them. The overseeing owner is the job's point of contact.", "Enquiries from the renowize.co.uk quote form land here the moment they're sent.", "Enter", "Enter the Renowize access code to unlock this device. You only do this once per phone - after that it is just your name and PIN.", "Escape", "Estimate", "Estimate in QB ✓", "Estimate labour and materials for a bathroom refit", "Estimated", "Estimated cost", "Estimated cost (optional, £)", "Evening", "Every 3 months", "Every 6 months", "Every month", "Every year", "Export CSV", "Failed:", "Fault finding, methods, materials and prices.", "Fault finding, methods, materials — add a photo", "Fault finding, methods, quotes, pricing and client messages.", "Fetching", "Field App", "Finance", "Finish", "First name is fine", "For", "For me", "For quotes & invoices", "For security, sign out and sign back in with your PIN once to unlock this on this phone.", "Fri", "From your Start day / End day taps. Tap one to check the break and save it.", "Fully paid", "General question", "Get client signature", "Give the client a live link — like a food-delivery tracker for their job:", "Google Maps", "Hide", "Hide answer", "High", "High priority", "Home", "Hours", "How many", "How this app works", "How to get the discount:", "How to use the discount", "I can see", "I confirm the work described above has been completed to my satisfaction.", "I've connected — re-check", "IMG", "In Supabase open Edge Functions → Secrets and add", "Install the app to your Home Screen first, then enable notifications", "Invoice", "Invoice date", "Invoiced", "Invoiced vs received", "Issued", "Item", "Job", "Job (optional)", "Job description", "Job profit", "Job title", "Jobs", "Labour", "Labour cost", "Labour ·", "Language", "Last 4 digits of the account number (optional)", "Last month", "Last week", "Lead deleted", "Leads", "Leave blank to keep their PIN", "Line items (labour & fixed prices)", "Lines", "Link copied — paste it into WhatsApp or email", "Live on site", "Loading Renowize… (v9)", "Loading every invoice…", "Loading from QuickBooks…", "Loading…", "Log a day", "Login removed", "M3 7h11v9H3zM14 10h4l3 3v3h-7z", "M9 3.5h6v3H9zM9 12h6M9 15.8h4", "Main address", "Manage", "Margin on materials", "Mark contacted", "Mark done", "Mark not done", "Mark paid", "Markup %", "Material expense sync follows once estimates & invoices are proven live - log these in QuickBooks for now.", "Materials", "Message", "Message on invoice", "Mon", "Morning", "My hours", "My van", "Name", "Needs attention", "Net position", "New", "New PIN (4+ digits)", "New address — it will be saved to the address book", "New chat", "New client", "New clients are saved to the client list automatically.", "New estimate", "New job", "New supplier", "New user", "Next visit", "No account set", "No bank accounts — add one under Bank accounts", "No clients", "No connection — check signal and try again.", "No connection.", "No contact details on this job.", "No date", "No description yet.", "No discount card uploaded for", "No engineer logins yet — add them under Manage → Team.", "No figures yet.", "No hourly rate set for", "No job", "No job sheets yet.", "No jobs assigned to you yet.", "No jobs with figures yet.", "No leads yet.", "No materials logged yet. Log each purchase — supplier, cost and markup — and pull them into the quote when ready.", "No method set", "No name", "No payments recorded in this period.", "No photos on this job yet — add some above first.", "No photos ticked — updating keeps the", "No photos yet — capture before, during and after shots for the record.", "No saved addresses yet.", "No suppliers yet.", "No unpaid supplier bills in QuickBooks.", "Not connected yet", "Not signed yet — get the client’s signature on the job first and it will appear here.", "Notes", "Notes (optional)", "Nothing booked", "Nothing else booked in the next 7 days.", "Nothing is sent until you approve it", "Nothing logged for this period yet. Tap “Log a day” after each day on site.", "Nothing matches that filter.", "Nothing matches this filter.", "Nothing on the list — add something above.", "Nothing outstanding — every invoice is paid.", "Nothing published yet.", "Nothing to chase right now. Overdue invoices appear here at 7, 14 and 30 days past due.", "Notifications", "Notifications off for this phone", "Notifications on for this phone ✓", "Notifications were not allowed on this phone", "ON SITE", "ON THE WAY", "Offline — showing the last synced data. Changes won't save until you're back online.", "On iPhone: add the app to your Home Screen first (Share → Add to Home Screen), then open it from there and turn notifications on.", "On site", "One line about the work — keep client details out", "Only", "Open a completed job and use its Website showcase panel to put it on the site.", "Open ↗", "Opened by client", "Optional", "Other / one-off", "Other site (type it below)", "Outstanding", "Overdue", "Overseen by (owner)", "Owner", "Owner — full access, can assign jobs", "Owner-only", "Owner:", "Owners", "Owners see every job, assign work, and handle invoicing. Contractors only see jobs assigned to them, and never see client phone numbers or emails.", "PDF", "PDF links are short-lived — download it now rather than saving the link.", "PDF ready below — share it straight to WhatsApp or save it", "PIN (4+ digits)", "Paid", "Paid into", "Part paid", "Paused", "Payment", "Payment method", "Payments", "Phone", "Photo", "Photo limit reached for this job (8)", "Photos", "Photos to publish", "Photos too large to save - try fewer at once", "Pick a tag, then take a photo or add from your gallery — Before and After shots go into the client's completion report.", "Pick the account payments go into by default when you record them in the app. You can still choose a different one each time.", "Planned maintenance: when this job is marked Complete, the next visit is created and booked automatically.", "Please describe the advice.", "Polish with Wiz", "Polishing…", "Prepared for", "Preparing backup", "Preparing…", "Previously:", "Price check: 10 sheets of 12.5mm plasterboard", "Price the materials", "Price the parts", "Price up materials for a basin and tap swap", "Print / Save as PDF", "Priority", "Profit", "Progress", "Public blurb (optional)", "Public title", "Publish failed - has the website-link database setup been run?", "Publish to website", "Purchases logged in QB ✓", "Put this job in the Projects section of renowize.co.uk. Only what you choose here goes public — no client names, addresses or prices.", "Qty", "Queried", "Query", "Questions", "Quick actions", "QuickBooks", "QuickBooks didn't accept that.", "QuickBooks sync:", "Quote", "Quote & pricing", "Quote accepted by", "Quoted (ex VAT)", "RENOWIZE", "Rate", "Rate missing:", "Re-check", "Ready to confirm", "Receipt", "Receipt limit reached for this job (20)", "Receipts", "Received", "Recommended", "Record a payment", "Record payment", "Reference (optional)", "Refresh", "Remind me", "Remove", "Remove card", "Remove from van", "Remove from website", "Remove material", "Remove this project from the website?", "Removed from the website", "Renowize Property Services", "Repeats", "Replace screenshot", "Review", "Role", "SMTP_PASS", "SMTP_USER", "SafeContractor accredited", "Sat", "Save", "Save %", "Save changes", "Save client", "Save material", "Save sign-off", "Save supplier", "Save the client first, then reopen to add their full list of site addresses.", "Save to QuickBooks", "Save user", "Saves when you tap away. The team sees this near the top of the job.", "Saving…", "Scope of work, access notes…", "Scope of works", "Search clients…", "Search jobs, clients, refs…", "Search saved addresses or type a new one", "Select all", "Send chaser", "Send me a test email", "Sending from", "Sending…", "Sent to", "Service line", "Session", "Set the app language for each person — English, Български, Türkçe", "Set up the app", "Setup key", "Share / save", "Share sign-off PDF", "Shared list for owners — tick off, add notes, set reminders", "Shopping list", "Shopping list copied.", "Show", "Show answer", "Show customer", "Show this at the till — brighten your screen if the barcode won't scan.", "Showing", "Sign above with your finger", "Sign in", "Sign out", "Sign out and back in with your PIN once to use the assistant on this phone.", "Sign out and back in with your PIN to see job profit.", "Sign out and back in with your PIN to use Wiz.", "Sign out and back in with your PIN.", "Sign out now", "Sign-off", "Signed by", "Signed in as", "Site", "Site / address", "Site address", "Site diary", "Site:", "Snap every receipt as you buy — gallery or camera. They stay on the job for the cost record.", "Something went wrong.", "Spotted something else that needs doing? Note it here to show the customer — it’s also added to their completion report.", "Start", "Start date", "Start estimate", "Start time (optional)", "Start time (owners only — will drive the start reminders)", "Started", "Status", "Stop suggesting chasers for", "Street, postcode", "Subject", "Submitted", "Subtotal", "Sun", "Supplier", "Supplier name", "Supplier removed", "Suppliers", "Take photo", "Tap to review and start estimates", "Team", "Team & logins", "Team hours", "Team questions", "Test sent to", "Text-only line", "The transformation", "Their signature is printed on the completion report.", "Then come back and tap Refresh. You can review the drafts below in the meantime.", "These are recommendations from our visit and are not included in the current works.", "They'll use this to sign in", "Thinking…", "This client's sites and properties — they come up first in the address search on new jobs and estimates.", "This day has been", "This month", "This payment also covers other invoices — deleting it removes it from all of them. Continue?", "This phone gets Renowize notifications — new leads, assigned jobs, start reminders and quote acceptances.", "This week", "Thu", "Tick at least one photo to publish", "Timesheets", "To", "To switch it on", "To-do", "Today", "Today logged ✓ —", "Tomorrow", "Total", "Tracking link created — copy and send it to the client", "Tracking update failed — try again", "Trade account number", "Trade card preview", "Trade discount %", "Trip switch keeps going — how do I find the fault?", "Try again", "Tue", "Turn off on this phone", "Turn on notifications", "Turn this into a quote", "Undo", "Unit (optional)", "Unknown", "Unlock", "Unpaid", "Unpaid (", "Upcoming", "Update on website", "Updates itself when the job is started, ended, or a site day is logged.", "Upload screenshot", "Urgent", "Using saved details for", "Usually from (optional)", "VAT 20%", "Van", "Van restock", "Van stock", "Vans", "View discount card", "Void", "Void invoice", "Void keeps the invoice number on record at £0 (best for anything already sent). Delete removes it completely.", "Voiding…", "Warn me below", "Waze", "Website projects", "Website showcase", "Wed", "Week of", "We’re happy to provide a full quote for any of them.", "What are we working on?", "What are you creating?", "What do you advise?", "What do you want to query? (they'll see this note)", "What each engineer has on their van — stock and low items", "What needs doing", "What to buy here, payment terms…", "What tools will I need?", "What's being done on this job…", "When someone fills in the website's quote form, it appears here.", "When the office assigns you a job it will appear here and on your calendar.", "When the work is finished, hand the phone to the client to sign.", "Where payments go", "Who", "Who's working?", "With photo", "Wiz", "Wiz couldn't do that.", "Work record", "Work started", "Working it out…", "Working out each job’s profit…", "Works", "Works completed", "Write a polite chaser for an overdue invoice", "Write with Wiz", "Writing…", "Wrong PIN — try again.", "Wrong access code - check with the office", "Yesterday", "You're offline — PIN sign-in needs signal.", "Your name", "[data-copy]", "[data-d]", "[data-f]", "[data-inv]", "[data-k]", "[data-pay]", "[data-person]", "[data-rm]", "[data-share]", "[data-sugg]", "[data-t]", "[data-u]", "[data-who]", "].filter(Boolean).map(esc).join(", "_blank", "already on the site.", "application/pdf", "button. The moment they accept, this job flips to Approved by itself.", "calgrid caldays", "card authcard", "e.g. 12.5mm plasterboard 2.4m", "e.g. B&Q TradePoint", "e.g. Bar area refurbishment", "e.g. Cagkan", "e.g. Quote the account number at the trade desk, or show the barcode below at the till before paying", "en-GB", "for this client", "from QuickBooks completely? This can't be undone.", "from site", "from the client list? Existing job sheets keep their details.", "from the van?", "image/jpeg", "image/png", "image/webp", "input[data-rate]", "jobs ·", "mailto:", "match that search", "meta block", "meta live", "new lead", "on site ✓", "ph-x inline", "pill disc", "pline mat", "quoted ·", "ref big", "reportbar noprint", "row static", "row static linkrow", "row static linkrow dashjob", "row-meta attn-note", "row-top listhead", "s van stock so it can say \"you", "saved address", "sb_publishable_QjDAu-AOsRuIrxc9iCUD8A_OmjgE5D0", "sheet-opt cancel", "textarea[data-wiz]:not([data-wiz-ready])", "with the invoice PDF attached.", "· due", "· issued", "· labour", "· live from QuickBooks · updated", "· materials", "· ref", "— New client (enter below) —", "— None —", "— Not set —", "— ask an owner if something needs changing.", "— below the minimum you set", "— discount card", "— tap to tick", "— that mailbox’s password", "— the address to send from, e.g. accounts@renowize.co.uk", "— their hours aren’t costed yet (Manage → Timesheets).", "’s details.", "← All jobs", "← Back to job", "← Manage", "■ End day", "■ End job", "▶ Start day on site", "▶ Start job"]);
  var lang = "en";
  try { lang = localStorage.getItem("rz-lang") || "en"; } catch (e) {}
  var map = {};
  function cacheKey() { return "rz-i18n:" + lang; }
  try { map = JSON.parse(localStorage.getItem(cacheKey()) || "{}"); } catch (e) {}
  var queue = new Set(), asked = new Set(), timer = null, inflight = false; // asked: never re-request a word this session

  function uid() {
    try { var t = localStorage.getItem("rz-team-token"); var b = t.split(".")[0].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(atob(b)).uid; } catch (e) { return null; }
  }
  function tr(node) {
    var raw = node.__rzOrig != null ? node.__rzOrig : node.nodeValue;
    var t = raw.trim();
    if (!t || !UI.has(t)) return;
    if (map[t]) {
      if (node.__rzOrig == null) node.__rzOrig = raw;
      var out = raw.replace(t, map[t]);
      if (node.nodeValue !== out) node.nodeValue = out;
    } else if (!asked.has(t)) queue.add(t);
  }
  function trAttr(el, a) {
    var key = "__rzOrig_" + a;
    var raw = el[key] != null ? el[key] : el.getAttribute(a);
    if (!raw) return;
    var t = raw.trim();
    if (!UI.has(t)) return;
    if (map[t]) { if (el[key] == null) el[key] = raw; if (el.getAttribute(a) !== map[t]) el.setAttribute(a, map[t]); }
    else if (!asked.has(t)) queue.add(t);
  }
  function walk(root) {
    if (lang === "en" || !root) return;
    if (root.nodeType === 3) { tr(root); return; }
    if (root.nodeType !== 1) return;
    if (root.closest && root.closest(".a-msgs,.rp-text,script,style,textarea")) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n; while ((n = w.nextNode())) { var p = n.parentNode; if (p && (p.tagName === "SCRIPT" || p.tagName === "STYLE" || p.tagName === "TEXTAREA")) continue; tr(n); }
    var els = root.querySelectorAll ? root.querySelectorAll("[placeholder],[aria-label],[title]") : [];
    for (var i = 0; i < els.length; i++) { trAttr(els[i], "placeholder"); trAttr(els[i], "aria-label"); trAttr(els[i], "title"); }
    if (root.getAttribute) { trAttr(root, "placeholder"); trAttr(root, "aria-label"); }
    if (queue.size && !timer) timer = setTimeout(fetchMissing, 400);
  }
  function fetchMissing() {
    timer = null;
    if (inflight || !queue.size || !window.__rzInvoke) return;
    var token = window.__rzToken && window.__rzToken(uid());
    if (!token) return;
    var batch = Array.from(queue).slice(0, 120);
    batch.forEach(function (s) { queue.delete(s); asked.add(s); });
    inflight = true;
    window.__rzInvoke("team", { action: "i18n", token: token, lang: lang, strings: batch }).then(function (r) {
      if (r && r.success && r.pending && !Object.keys(r.map || {}).length) notice(lang === "bg" ? "Преводът ще се появи, когато Wiz бъде включен." : "Çeviri, Wiz açıldığında görünecek.");
      if (r && r.success && r.map && Object.keys(r.map).length) {
        Object.assign(map, r.map);
        try { localStorage.setItem(cacheKey(), JSON.stringify(map)); } catch (e) {}
        walk(document.body);
      }
    }).catch(function () {}).then(function () { inflight = false; if (queue.size) timer = setTimeout(fetchMissing, 400); });
  }

  var told = false;
  function notice(msg) {
    if (told) return; told = true;
    var d = document.createElement("div");
    d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:96;max-width:min(92vw,440px);background:#1F2A36;color:#fff;border-radius:14px;padding:12px 14px;font:500 14px 'Instrument Sans',system-ui,sans-serif;box-shadow:0 10px 30px rgba(20,30,40,.3);text-align:center";
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 8000);
  }
  function warm() {
    if (lang === "en" || !window.__rzInvoke) return;
    var flag = "rz-i18n-warm:" + lang;
    try { if (localStorage.getItem(flag)) return; } catch (e) {}
    var token = window.__rzToken && window.__rzToken(uid());
    if (!token) return;
    var all = Array.from(UI).filter(function (s) { return !map[s]; }), batches = [];
    for (var i = 0; i < all.length; i += 120) batches.push(all.slice(i, i + 120));
    var got = 0, failed = false;
    batches.reduce(function (p, b) {
      return p.then(function () {
        if (failed) return;
        return window.__rzInvoke("team", { action: "i18n", token: token, lang: lang, strings: b }).then(function (r) {
          if (!r || !r.success) { failed = true; return; }
          var n = Object.keys(r.map || {}).length;
          if (!n && r.pending) { failed = true; return; }
          got += n; Object.assign(map, r.map);
          try { localStorage.setItem(cacheKey(), JSON.stringify(map)); } catch (e) {}
          walk(document.body);
        });
      });
    }, Promise.resolve()).then(function () {
      if (failed && !got) notice(lang === "bg" ? "Преводът ще се появи, когато Wiz бъде включен." : lang === "tr" ? "Çeviri, Wiz açıldığında görünecek." : "");
      else try { localStorage.setItem(flag, "1"); } catch (e) {}
    }).catch(function () {});
  }
  window.__rzLang = function () { return lang; };
  window.__rzSetLang = function (code, userId) {
    if (!LANGS[code]) return Promise.reject(new Error("Language not available."));
    var token = window.__rzToken && window.__rzToken(uid());
    if (!token && !userId) { try { localStorage.setItem("rz-lang-sync", "1"); } catch (e) {} }
    var p = token ? window.__rzInvoke("team", { action: "lang-set", token: token, lang: code, userId: userId || undefined }) : Promise.resolve({ success: true });
    return p.then(function (r) {
      if (r && r.success === false) throw new Error(r.error || "Couldn't change language.");
      if (!userId || userId === uid()) { try { localStorage.setItem("rz-lang", code); } catch (e) {} setTimeout(function () { location.reload(); }, 300); }
      return r;
    });
  };

  // pick up a language an owner set for this person (checked once per app open)
  setTimeout(function () {
    var token = window.__rzToken && window.__rzToken(uid());
    if (!token || !window.__rzInvoke) return;
    var pending = null; try { pending = localStorage.getItem("rz-lang-sync"); } catch (e) {}
    if (pending) {
      window.__rzInvoke("team", { action: "lang-set", token: token, lang: lang }).then(function (r) {
        if (r && r.success) try { localStorage.removeItem("rz-lang-sync"); } catch (e) {}
      }).catch(function () {});
      warm();
      return;
    }
    window.__rzInvoke("team", { action: "whoami", token: token }).then(function (r) {
      if (r && r.success && r.lang && r.lang !== lang) { try { localStorage.setItem("rz-lang", r.lang); } catch (e) {} location.reload(); return; }
      warm();
    }).catch(function () {});
  }, 2500);

  if (lang !== "en") {
    document.documentElement.lang = lang;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") { var n = m.target; if (n.__rzOrig != null && n.nodeValue !== n.__rzOrig && !Object.values(map).includes(n.nodeValue.trim())) n.__rzOrig = null; tr(n); }
        else if (m.type === "attributes") trAttr(m.target, m.attributeName);
        else m.addedNodes.forEach(walk);
      });
      if (queue.size && !timer) timer = setTimeout(fetchMissing, 400);
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label"] });
    document.addEventListener("DOMContentLoaded", function () { walk(document.body); });
    if (document.body) walk(document.body);
  }

  // ---------- Manage → Language ----------
  var css = ".rz-lang .lg-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #E7E1D5}.rz-lang .lg-row:first-child{border-top:0}" +
    ".rz-lang .lg-row .n{font-weight:600;color:#1E3A5C}.rz-lang .lg-row .m{font-size:.8rem;color:#5C6E81}.rz-lang select{width:auto;min-width:150px}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  function opts(sel) { return Object.keys(LANGS).map(function (k) { return '<option value="' + k + '"' + (k === sel ? " selected" : "") + '>' + LANGS[k] + '</option>'; }).join(""); }
  function mount(el) {
    var me = el.getAttribute("data-uid"), owner = el.getAttribute("data-role") === "owner";
    var token = window.__rzToken && window.__rzToken(me);
    if (!token) { window.__rzRelogin(el, "Language"); return; }
    var html = '<h2>Language</h2><div class="card"><div class="lg-row"><div><div class="n">My language</div><div class="m">Buttons and labels on this phone. Wiz will answer in it too.</div></div>' +
      '<select class="lg-me" aria-label="My language">' + opts(lang) + '</select></div></div>';
    el.innerHTML = html + (owner ? '<p class="hint">Loading the team…</p>' : "");
    el.querySelector(".lg-me").onchange = function () { window.__rzSetLang(this.value).catch(function (e) { alert(e.message); }); };
    if (!owner) return;
    window.__rzInvoke("team", { action: "langs", token: token }).then(function (r) {
      if (!r || !r.success) throw new Error((r && r.error) || "Couldn't load.");
      el.innerHTML = html + '<h3 style="margin:18px 0 6px">Team</h3><div class="card">' + r.team.filter(function (u) { return u.id !== me; }).map(function (u) {
        return '<div class="lg-row"><div><div class="n">' + (u.name || "").replace(/</g, "&lt;") + '</div><div class="m">' + (u.role === "owner" ? "Owner" : "Contractor") + '</div></div>' +
          '<select data-u="' + u.id + '" aria-label="Language">' + opts(r.langs[u.id] || "en") + '</select></div>';
      }).join("") + '</div><p class="hint">Their phone switches next time they open the app. Job descriptions, invoices and reports always stay in English for customers.</p>';
      el.querySelector(".lg-me").onchange = function () { window.__rzSetLang(this.value).catch(function (e) { alert(e.message); }); };
      Array.prototype.forEach.call(el.querySelectorAll("select[data-u]"), function (s) {
        s.onchange = function () { window.__rzSetLang(s.value, s.getAttribute("data-u")).catch(function (e) { alert(e.message); }); };
      });
    }).catch(function (e) { var p = el.querySelector(".hint"); if (p) p.textContent = e.message; });
  }
  new MutationObserver(function () {
    var els = document.querySelectorAll(".rz-lang:not([data-ready])");
    for (var i = 0; i < els.length; i++) { els[i].setAttribute("data-ready", "1"); mount(els[i]); }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
