// Germplasm Explorer 2.0 — app logic (Build Part 1)
const $ = s => document.querySelector(s);
const NR = "Not recorded";
const STORAGE_LABEL = {10:"Seed collection",11:"Short term",12:"Medium term",13:"Long term",20:"Field collection",30:"In vitro",40:"Cryopreserved",99:"Other"};

function esc(x){ return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
function val(x){ return (x === null || x === undefined || x === "") ? NR : esc(x); }
function siteVal(r){ return (!r.collsite || r.collsite === "Unknown") ? NR : esc(r.collsite); }
function sampstatVal(r){
  if(!r.sampstat) return NR;
  return (r.sampstat_code ? r.sampstat_code + " — " : "") + esc(r.sampstat);
}
function storageVal(r){
  if(!r.storage) return NR;
  const codes = (r.storage_code && r.storage_code.length) ? " (MCPD " + r.storage_code.join(", ") + ")" : "";
  return esc(r.storage) + codes;
}
function acqVal(r){
  if(!r.acqdate) return NR;
  if(/^\d{8}$/.test(r.acqdate)){
    const months=["January","February","March","April","May","June","July","August","September","October","November","December"];
    return parseInt(r.acqdate.slice(6,8),10) + " " + months[parseInt(r.acqdate.slice(4,6),10)-1] + " " + r.acqdate.slice(0,4);
  }
  return esc(r.acqdate);
}
function sciName(r){
  let s = r.genus + " " + r.species;
  if(r.spauthor) s += " " + r.spauthor;
  if(r.subtaxa) s += " " + r.subtaxa;
  return s;
}
function hasRes(r){ return r.resistance_evidence && r.resistance_evidence.length > 0; }
function hasCoords(r){ return r.latitude !== null && r.latitude !== undefined && r.longitude !== null && r.longitude !== undefined; }

// ---------- stats line ----------
(function(){
  const total = ACCESSIONS.length;
  const pins = ACCESSIONS.filter(hasCoords).length;
  const res = ACCESSIONS.filter(hasRes).length;
  const countries = new Set(ACCESSIONS.map(r=>r.origcty).filter(Boolean)).size;
  $("#statsline").textContent = total + " accessions · " + countries + " countries of origin · " + pins + " mapped collecting sites · " + res + " with published resistance evidence";
})();

// ---------- filters ----------
const countries = [...new Set(ACCESSIONS.map(r=>r.origcty).filter(Boolean))].sort();
countries.forEach(c=>{ const o=document.createElement("option"); o.textContent=c; $("#f-country").appendChild(o); });
const insts = [...new Set(ACCESSIONS.map(r=>r.instcode))].sort();
insts.forEach(c=>{ const o=document.createElement("option"); o.textContent=c; $("#f-inst").appendChild(o); });

function currentList(){
  const q = $("#q").value.trim().toLowerCase();
  const lin = $("#f-lineage").value, ctry = $("#f-country").value, inst = $("#f-inst").value;
  const onlyCoords = $("#f-coords").checked, onlyRes = $("#f-res").checked;
  let list = ACCESSIONS.filter(r=>{
    if(lin && r.lineage !== lin) return false;
    if(ctry && r.origcty !== ctry) return false;
    if(inst && r.instcode !== inst) return false;
    if(onlyCoords && !hasCoords(r)) return false;
    if(onlyRes && !hasRes(r)) return false;
    if(q){
      const hay = [r.accenumb, r.accename||"", r.origcty||"", r.collsite||"", r.id, r.genus||"", r.species||"", r.instcode||"", r.lineage||"", (r.alternate_ids||[]).join(" ")].join(" ").toLowerCase();
      if(!hay.includes(q)) return false;
    }
    return true;
  });
  const sort = $("#f-sort").value;
  if(sort === "pdci") list.sort((a,b)=>(b.pdci||0)-(a.pdci||0));
  else if(sort === "country") list.sort((a,b)=>String(a.origcty||"").localeCompare(String(b.origcty||"")));
  else list.sort((a,b)=>a.accenumb.localeCompare(b.accenumb, undefined, {numeric:true}));
  return list;
}

function renderCards(){
  const list = currentList();
  $("#count").textContent = "Showing " + list.length + " of " + ACCESSIONS.length + " accessions";
  $("#cards").innerHTML = list.map(r=>`
    <div class="card" onclick="openDetail('${r.id}')">
      <h3>${esc(r.accenumb)}</h3>
      <div class="sci">${esc(sciName(r))}</div>
      <div class="row"><strong>Origin:</strong> ${val(r.origcty)}</div>
      <div class="row"><strong>Site:</strong> ${siteVal(r)}</div>
      <div class="row"><strong>PDCI:</strong> ${r.pdci === null ? NR : r.pdci + " / 10"}</div>
      <div>
        <span class="badge">${esc(r.lineage || "")}</span>
        <span class="badge">${esc(r.instcode)}</span>
        ${hasCoords(r) ? '<span class="badge">📍 mapped</span>' : ''}
        ${hasRes(r) ? '<span class="badge res">Resistance evidence</span>' : ''}
      </div>
    </div>`).join("") || '<p>No accessions match these filters. <button type="button" class="reset-empty">Reset filters</button></p>';
  const emptyBtn = document.querySelector(".reset-empty");
  if(emptyBtn) emptyBtn.addEventListener("click", resetFilters);
}
window.resetFilters = function(){
  $("#q").value = "";
  $("#f-lineage").value = ""; $("#f-country").value = ""; $("#f-inst").value = "";
  $("#f-sort").value = "acc";
  $("#f-coords").checked = false; $("#f-res").checked = false;
  renderCards();
};
document.getElementById("f-reset").addEventListener("click", resetFilters);
document.getElementById("cards").addEventListener("click", function(e){
  if(e.target.closest(".reset-empty")) resetFilters();
});
["q","f-lineage","f-country","f-inst","f-sort","f-coords","f-res"].forEach(id=>{
  document.getElementById(id).addEventListener("input", renderCards);
  document.getElementById(id).addEventListener("change", renderCards);
});
renderCards();

// ---------- detail modal ----------
function row(label, value){ return `<tr><th>${label}</th><td>${value}</td></tr>`; }
window.openDetail = function(id){
  const r = ACCESSIONS.find(x=>x.id===id);
  if(!r) return;
  let resHtml = '<tr><th>Resistance evidence</th><td>Not tested / unknown — no published evidence for this accession</td></tr>';
  if(hasRes(r)){
    resHtml = '<tr><th>Resistance evidence</th><td>' + r.resistance_evidence.map(ev=>
      `<strong>${esc(ev.gene)}</strong> — ${esc(ev.disease)}${ev.chromosome ? ", chromosome " + esc(ev.chromosome) : ""}<br><em>${esc(ev.paper)}</em> · DOI: ${esc(ev.doi)}`
    ).join("<br><br>") + '</td></tr>';
  }
  $("#modal-box").innerHTML = `
    <button class="close" onclick="closeDetail()">✕</button>
    <h2>${esc(r.accenumb)}</h2>
    <p style="margin:0 0 12px"><em>${esc(sciName(r))}</em> · Record ${esc(r.id)} · Set: ${r.set === "additional" ? "Additional (Saudi-origin wheat landraces)" : "Core (from the 46-accession pangenome panel)"}</p>
    <table>
      ${row("Holding institute", val(r.instname) + " (" + val(r.instcode) + ")")}
      ${row("Accession number", val(r.accenumb))}
      ${row("Other identifiers", (r.alternate_ids && r.alternate_ids.length) ? esc(r.alternate_ids.join(", ")) : NR)}
      ${row("Accession name", val(r.accename))}
      ${row("Crop name", val(r.cropname))}
      ${row("Country of origin", val(r.origcty))}
      ${row("Biological status (MCPD)", sampstatVal(r))}
      ${row("Collecting site", siteVal(r))}
      ${row("Collecting number", val(r.collnumb))}
      ${row("Latitude", r.latitude === null || r.latitude === undefined ? NR : r.latitude)}
      ${row("Longitude", r.longitude === null || r.longitude === undefined ? NR : r.longitude)}
      ${row("Elevation", r.elevation === null || r.elevation === undefined ? NR : r.elevation + " m")}
      ${row("Collecting date", val(r.colldate))}
      ${row("Donor institute code", val(r.donorcode))}
      ${row("Donor number", val(r.donornumb))}
      ${row("Acquisition date", acqVal(r))}
      ${row("Storage", storageVal(r))}
      ${row("MLS status (ITPGRFA)", val(r.mlsstat))}
      ${row("Safety duplication site", val(r.duplsite))}
      ${row("Lineage (Nature 2024)", val(r.lineage))}
      ${row("In the 46-accession pangenome panel", r.pangenome_assembly ? "Yes" : "No")}
      ${row("PDCI", r.pdci === null ? NR : r.pdci + " / 10")}
      ${resHtml}
      ${r.notes ? row("Notes", esc(r.notes)) : ""}
      ${row("Genesys record", `<a href="${esc(r.genesys_url)}" target="_blank" rel="noopener">Open on Genesys</a>`)}
      ${row("Persistent identifier", r.puid_doi && r.puid_doi.startsWith("10.") ? "DOI: " + esc(r.puid_doi) : (r.puid_doi ? `<a href="${esc(r.puid_doi)}" target="_blank" rel="noopener">${esc(r.puid_doi)}</a>` : NR))}
      ${row("Data accessed", val(r.data_accessed))}
    </table>`;
  $("#modal").classList.add("open");
};
window.closeDetail = function(){ $("#modal").classList.remove("open"); };
$("#modal").addEventListener("click", e=>{ if(e.target.id==="modal") closeDetail(); });

// ---------- map ----------
let mapDone = false;
function initMap(){
  if(mapDone) return; mapDone = true;
  const map = L.map("map").setView([39, 55], 4);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap contributors" }).addTo(map);
  ACCESSIONS.filter(hasCoords).forEach(r=>{
    L.marker([r.latitude, r.longitude]).addTo(map)
      .bindPopup(`<strong>${esc(r.accenumb)}</strong><br>${esc(r.origcty || "")}<br>${siteVal(r)}<br><a href="#" onclick="openDetail('${r.id}');return false;">View record</a>`);
  });
}

// ---------- resistance view ----------
$("#res-list").innerHTML = ACCESSIONS.filter(hasRes).map(r=>`
  <div class="gene-card">
    <h3>${esc(r.accenumb)} <span style="font-size:14px;color:var(--muted)">(${esc(r.origcty || "")} · ${esc(r.instcode)})</span></h3>
    ${r.resistance_evidence.map(ev=>`<p><strong>${esc(ev.gene)}</strong> — ${esc(ev.disease)}${ev.chromosome ? " · chromosome " + esc(ev.chromosome) : ""}<br><em>${esc(ev.paper)}</em> · DOI: ${esc(ev.doi)}</p>`).join("")}
    <p><a href="#" onclick="openDetail('${r.id}');return false;">Open the full record</a></p>
  </div>`).join("");

// ---------- gene corner ----------
$("#gene-list").innerHTML = GENES.map(g=>`
  <div class="gene-card">
    <h3>${esc(g.gene)}</h3>
    <p><strong>Disease:</strong> ${esc(g.disease)}</p>
    <p><strong>Cloned by:</strong> ${esc(g.lab)}</p>
    <p><strong>Source:</strong> ${esc(g.source)}</p>
    <p><strong>Chromosome in wheat:</strong> ${esc(g.chromosome_wheat)}</p>
    <p><strong>Protein:</strong> ${esc(g.protein)}</p>
    <p><strong>Temperature:</strong> ${esc(g.temperature)}</p>
    <p><strong>Paper:</strong> <em>${esc(g.paper)}</em> · DOI: ${esc(g.doi)}</p>
  </div>`).join("");

// ---------- compare ----------
(function(){
  const opts = ACCESSIONS.slice().sort((a,b)=>a.accenumb.localeCompare(b.accenumb, undefined, {numeric:true}))
    .map(r=>`<option value="${r.id}">${esc(r.accenumb)} (${esc(r.origcty || "origin not recorded")})</option>`).join("");
  $("#cmp-a").innerHTML = opts; $("#cmp-b").innerHTML = opts; $("#cmp-c").innerHTML = '<option value="">— none —</option>' + opts;
  if(ACCESSIONS.length > 1){ $("#cmp-a").value = ACCESSIONS[0].id; $("#cmp-b").value = ACCESSIONS[1].id; }
  function resText(r){
    if(!hasRes(r)) return "Not tested / unknown";
    return r.resistance_evidence.map(ev=>ev.gene + " (" + ev.disease + ")").join("; ");
  }
  function renderCmp(){
    const ids = [$("#cmp-a").value, $("#cmp-b").value, $("#cmp-c").value].filter(Boolean);
    const recs = ids.map(id=>ACCESSIONS.find(r=>r.id===id)).filter(Boolean);
    if(recs.length < 2){ $("#cmp-table").innerHTML = "<p>Select at least two accessions.</p>"; return; }
    const fields = [
      ["Accession number", r=>"<strong>" + esc(r.accenumb) + "</strong>"],
      ["Scientific name", r=>esc(sciName(r))],
      ["Country of origin", r=>val(r.origcty)],
      ["Collecting site", r=>siteVal(r)],
      ["Coordinates", r=>hasCoords(r) ? r.latitude + ", " + r.longitude : NR],
      ["Elevation", r=>(r.elevation === null || r.elevation === undefined) ? NR : r.elevation + " m"],
      ["Lineage", r=>val(r.lineage)],
      ["Holding institute", r=>val(r.instname) + " (" + val(r.instcode) + ")"],
      ["Donor", r=>(r.donorcode && r.donornumb) ? esc(r.donorcode) + " / " + esc(r.donornumb) : (r.donorcode ? esc(r.donorcode) : (r.donornumb ? esc(r.donornumb) : NR))],
      ["Biological status (MCPD)", r=>sampstatVal(r)],
      ["Storage", r=>storageVal(r)],
      ["PDCI", r=>r.pdci === null ? NR : r.pdci + " / 10"],
      ["Resistance evidence", r=>resText(r)]
    ];
    $("#cmp-table").innerHTML = "<table><tr><th>Field</th>" + recs.map(r=>"<th>" + esc(r.accenumb) + "</th>").join("") + "</tr>" +
      fields.map(([label, fn])=>"<tr><th>" + label + "</th>" + recs.map(r=>"<td>" + fn(r) + "</td>").join("") + "</tr>").join("") + "</table>";
  }
  ["cmp-a","cmp-b","cmp-c"].forEach(id=>document.getElementById(id).addEventListener("change", renderCmp));
  renderCmp();
})();

// ---------- stats ----------
(function(){
  function countBy(keyFn){
    const m = {};
    ACCESSIONS.forEach(r=>{ const k = keyFn(r); if(k) m[k] = (m[k]||0)+1; });
    return Object.entries(m).sort((a,b)=>b[1]-a[1]);
  }
  function bar(label, n, max){
    const pct = Math.round(100*n/max);
    return `<div style="margin:5px 0"><span style="display:inline-block;width:190px">${esc(label)}</span><span style="display:inline-block;vertical-align:middle;height:14px;background:var(--green);border-radius:4px;width:${Math.max(pct,2)}%"></span> <strong>${n}</strong></div>`;
  }
  const byLin = countBy(r=>r.lineage), byCtry = countBy(r=>r.origcty), byInst = countBy(r=>r.instcode);
  const pdcis = ACCESSIONS.map(r=>r.pdci).filter(x=>x !== null && x !== undefined);
  const avg = (pdcis.reduce((a,b)=>a+b,0)/pdcis.length).toFixed(2);
  const elevs = ACCESSIONS.map(r=>r.elevation).filter(x=>x !== null && x !== undefined);
  const maxLin = Math.max(...byLin.map(x=>x[1])), maxC = Math.max(...byCtry.map(x=>x[1]));
  $("#stats-body").innerHTML = `
    <table>
      ${row("Accessions in this app", ACCESSIONS.length)}
      ${row("With coordinates (mapped)", ACCESSIONS.filter(hasCoords).length)}
      ${row("With published resistance evidence", ACCESSIONS.filter(hasRes).length)}
      ${row("PDCI — average / range", avg + " / " + Math.min(...pdcis) + "–" + Math.max(...pdcis))}
      ${row("Elevation — range of recorded sites", Math.min(...elevs) + " m to " + Math.max(...elevs) + " m")}
    </table>
    <h3 style="color:var(--green-dark)">By lineage (Nature 2024)</h3>
    ${byLin.map(([k,v])=>bar("Lineage " + k, v, maxLin)).join("")}
    <h3 style="color:var(--green-dark)">By country of origin</h3>
    ${byCtry.map(([k,v])=>bar(k, v, maxC)).join("")}
    <h3 style="color:var(--green-dark)">By holding institute</h3>
    ${byInst.map(([k,v])=>bar(k, v, ACCESSIONS.length)).join("")}`;
})();

// ---------- navigation ----------
document.querySelectorAll("nav button").forEach(b=>{
  b.addEventListener("click", ()=>{
    document.querySelectorAll("nav button").forEach(x=>x.classList.remove("active"));
    b.classList.add("active");
    document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
    document.getElementById(b.dataset.view).classList.add("active");
    if(b.dataset.view === "mapview") setTimeout(initMap, 60);
  });
});
