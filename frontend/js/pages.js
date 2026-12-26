const pageName = location.pathname.split('/').pop();

const previewBanner = '<div class="preview-banner"><strong>Preview mode</strong><span>Backend data is not connected yet. No AI predictions or saved records are shown as real results.</span></div>';

function setContent(html) {
  document.getElementById('appContent').innerHTML = html;
}

function dashboard() {
  appShell.init('dashboard','Dashboard');
  setContent(`${previewBanner}<div class="page-content">
    <div class="page-header"><div><h2>Good morning, Alex</h2><p>Overview of your inspection workspace</p></div><a class="btn btn-primary" href="create-inspection.html">＋ New Inspection</a></div>
    <div class="stats-grid">
      <div class="stat-card"><span>Total inspections</span><strong>12</strong><small>Preview data</small></div>
      <div class="stat-card"><span>Completed</span><strong>8</strong><small>Preview data</small></div>
      <div class="stat-card"><span>Pending</span><strong>4</strong><small>Preview data</small></div>
      <div class="stat-card"><span>Detected defects</span><strong>26</strong><small>Preview data</small></div>
    </div>
    <div class="dashboard-grid">
      <section class="card"><div class="card-header"><h3>Recent inspections</h3><a href="history.html" style="color:#1b66d9;font-size:11px;font-weight:800">View all</a></div><div class="table-wrap"><table><thead><tr><th>Inspection</th><th>Domain</th><th>Date</th><th>Status</th></tr></thead><tbody><tr><td>West Bridge Survey</td><td>Road &amp; Bridge</td><td>18 Dec 2026</td><td><span class="status completed">Completed</span></td></tr><tr><td>Solar Array Block C</td><td>Solar Panel</td><td>17 Dec 2026</td><td><span class="status in-progress">In progress</span></td></tr><tr><td>North Dam Wall</td><td>Dam Inspection</td><td>14 Dec 2026</td><td><span class="status pending">Pending</span></td></tr></tbody></table></div></section>
      <section class="card"><div class="card-header"><h3>Domain summary</h3></div><div class="domain-summary"><div class="domain-row"><strong>Road &amp; Bridge</strong><span>4</span><div class="domain-bar"><i style="width:80%"></i></div></div><div class="domain-row"><strong>Solar Panel</strong><span>3</span><div class="domain-bar"><i style="width:60%"></i></div></div><div class="domain-row"><strong>Building</strong><span>3</span><div class="domain-bar"><i style="width:60%"></i></div></div><div class="domain-row"><strong>Dam</strong><span>2</span><div class="domain-bar"><i style="width:40%"></i></div></div></div></section>
    </div>
  </div>`);
  if (AeroInspectApi.isAuthenticated()) {
    AeroInspectApi.get('/dashboard').then((data) => {
      document.querySelector('.preview-banner')?.remove();
      const values = [data.totalInspections, data.completedInspections, data.pendingInspections, data.totalDetectedDefects];
      document.querySelectorAll('.stats-grid .stat-card').forEach((card, index) => {
        card.querySelector('strong').textContent = values[index];
        card.querySelector('small').textContent = 'Live account data';
      });
      const tbody = document.querySelector('.dashboard-grid table tbody');
      tbody.replaceChildren();
      data.recentInspections.forEach((inspection) => {
        const row = document.createElement('tr');
        const date = inspection.inspectionDate || new Date(inspection.createdAt).toLocaleDateString();
        const state = inspection.status.toLowerCase().replace('_', '-');
        [inspection.title, inspection.domain, date].forEach((value) => {
          const cell = document.createElement('td');
          cell.textContent = value || '—';
          row.appendChild(cell);
        });
        const statusCell = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = `status ${state}`;
        badge.textContent = inspection.status.replace('_', ' ');
        statusCell.appendChild(badge);
        row.appendChild(statusCell);
        tbody.appendChild(row);
      });
    }).catch((error) => {
      const banner = document.querySelector('.preview-banner');
      if (banner) banner.lastElementChild.textContent = `Live data unavailable: ${error.message}. Showing labelled preview values.`;
    });
  }
}

function createInspection() {
  appShell.init('create','Create Inspection');
  setContent(`${previewBanner}<div class="page-content"><div class="page-header"><div><h2>New inspection</h2><p>Define the inspection context and target domain</p></div></div>
    <form class="card form-card" id="inspectionForm"><div class="form-section"><div class="form-grid">
      <div class="form-group"><label for="title">Inspection title</label><input class="field" id="title" required placeholder="e.g. West Bridge Survey"><span class="field-error"></span></div>
      <div class="form-group"><label for="domain">Inspection domain</label><select id="domain" required><option value="">Loading domains…</option></select><span class="field-error"></span></div>
      <div class="form-group"><label for="location">Location</label><input class="field" id="location" required placeholder="Site or address"><span class="field-error"></span></div>
      <div class="form-group"><label for="date">Inspection date</label><input class="field" id="date" type="date" required><span class="field-error"></span></div>
      <div class="form-group"><label for="priority">Priority</label><select id="priority"><option>Normal</option><option>Low</option><option>High</option><option>Critical</option></select></div>
      <div class="form-group"><label for="description">Description</label><textarea id="description" placeholder="Add operational context or known concerns"></textarea></div>
      <div class="domain-info" id="domainInfo"></div>
    </div></div><div class="alert error" id="createAlert" style="margin:0 22px 16px"></div><div class="form-actions"><a class="btn btn-secondary" href="dashboard.html">Cancel</a><button class="btn btn-primary" type="submit">Create &amp; Continue</button></div></form></div>`);
  const domainSelect = document.getElementById('domain');
  const domainDescriptions = new Map();
  AeroInspectApi.get('/domains').then((domains) => {
    domainSelect.replaceChildren(new Option('Select a domain', ''));
    domains.forEach((domain) => {
      const option = new Option(domain.name, domain.id);
      option.dataset.modelAvailable = String(domain.modelAvailable);
      domainSelect.add(option);
      domainDescriptions.set(domain.id, domain.description);
    });
  }).catch((error) => {
    domainSelect.replaceChildren(new Option('Could not load domains', ''));
    domainSelect.disabled = true;
    const alert = document.getElementById('createAlert');
    alert.textContent = `Unable to load inspection domains: ${error.message}`;
    alert.classList.add('visible');
  });
  document.getElementById('domain').addEventListener('change',(event)=>{
    const info=document.getElementById('domainInfo'); const value=event.target.value;
    if(!value){info.classList.remove('visible');return}
    const selected = event.target.selectedOptions[0];
    info.replaceChildren();
    const status = document.createElement('strong');
    status.textContent = selected.dataset.modelAvailable === 'true' ? 'AI model available' : 'AI model unavailable';
    const description = document.createElement('p');
    description.textContent = domainDescriptions.get(value) || '';
    info.append(status, description);
    info.classList.add('visible');
  });
  document.getElementById('inspectionForm').addEventListener('submit',async (event)=>{
    event.preventDefault(); let valid=true;
    ['title','domain','location','date'].forEach(id=>{const input=document.getElementById(id);if(!input.value.trim()){input.classList.add('invalid');valid=false}else input.classList.remove('invalid')});
    if(!valid)return;
    const alert = document.getElementById('createAlert');
    alert.className = 'alert error';
    if (!AeroInspectApi.isAuthenticated()) {
      alert.textContent = 'Sign in before creating an inspection.';
      alert.classList.add('visible');
      return;
    }
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const inspection = await AeroInspectApi.post('/inspections', {
        title: document.getElementById('title').value.trim(),
        domain: domainSelect.value,
        location: document.getElementById('location').value.trim(),
        inspectionDate: document.getElementById('date').value,
        priority: document.getElementById('priority').value.toUpperCase(),
        description: document.getElementById('description').value.trim()
      });
      sessionStorage.setItem('aeroinspect_current_inspection', String(inspection.id));
      window.location.href = 'upload.html';
    } catch (error) {
      alert.textContent = error.message;
      alert.classList.add('visible');
      button.disabled = false;
    }
  });
}

function upload() {
  appShell.init('create','Upload Images');
  setContent(`${previewBanner}<div class="page-content"><div class="page-header"><div><h2>Upload inspection images</h2><p>JPG, JPEG and PNG files only · Maximum 10 MB per image</p></div></div>
    <section class="card upload-card"><div class="dropzone" id="dropzone"><div><div class="dropzone-icon">↑</div><h3>Drop images here</h3><p>or browse files from this device</p><button class="btn btn-secondary" id="browseButton" type="button">Browse files</button><input id="fileInput" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple hidden></div></div><div class="alert error" id="uploadAlert" style="margin:0 22px 16px"></div><div class="preview-grid" id="previewGrid"></div><div class="upload-actions"><div class="progress" id="progress"><i id="progressBar"></i></div><button class="btn btn-primary" id="detectButton" type="button" disabled>Start AI Detection</button></div></section></div>`);
  const input=document.getElementById('fileInput'), drop=document.getElementById('dropzone'), grid=document.getElementById('previewGrid'), alert=document.getElementById('uploadAlert'), detect=document.getElementById('detectButton'), progress=document.getElementById('progress'), bar=document.getElementById('progressBar');
  const files=[];
  function render(){grid.innerHTML='';files.forEach((file,index)=>{const url=URL.createObjectURL(file);const item=document.createElement('div');item.className='preview-item';item.innerHTML=`<img src="${url}" alt=""><button class="remove-image" type="button" aria-label="Remove ${file.name}">×</button><span>${file.name}</span>`;item.querySelector('button').addEventListener('click',()=>{files.splice(index,1);render()});grid.appendChild(item)});detect.disabled=!files.length;}
  function addFiles(list){alert.className='alert error';for(const file of list){if(!['image/jpeg','image/png'].includes(file.type)){alert.textContent='Unsupported file type. Use JPG, JPEG or PNG.';alert.classList.add('visible');continue}if(file.size>10*1024*1024){alert.textContent=`${file.name} exceeds the 10 MB limit.`;alert.classList.add('visible');continue}alert.classList.remove('visible');files.push(file)}render()}
  document.getElementById('browseButton').onclick=()=>input.click();input.onchange=()=>addFiles(input.files);
  ['dragenter','dragover'].forEach(name=>drop.addEventListener(name,e=>{e.preventDefault();drop.classList.add('dragging')}));
  ['dragleave','drop'].forEach(name=>drop.addEventListener(name,e=>{e.preventDefault();drop.classList.remove('dragging')}));
  drop.addEventListener('drop',e=>addFiles(e.dataTransfer.files));
  detect.addEventListener('click',async ()=>{
    const inspectionId = sessionStorage.getItem('aeroinspect_current_inspection');
    if (!AeroInspectApi.isAuthenticated() || !inspectionId) {
      alert.textContent = 'Create an inspection and sign in before uploading images.';
      alert.className = 'alert error visible';
      return;
    }
    detect.disabled = true;
    detect.textContent = 'Uploading…';
    alert.className = 'alert';
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('files', file));
      await AeroInspectApi.post(`/inspections/${inspectionId}/images`, formData);
      progress.classList.add('visible');
      bar.style.width = '100%';
      const detection = await AeroInspectApi.post(`/inspections/${inspectionId}/detect`, {});
      sessionStorage.setItem('aeroinspect_detection_message', detection.message || '');
      window.location.href = 'results.html';
    } catch (error) {
      alert.textContent = error.message;
      alert.className = 'alert error visible';
      detect.disabled = false;
      detect.textContent = 'Start AI Detection';
    }
  });
}

function results() {
  appShell.init('create','Detection Results');
  setContent(`${previewBanner}<div class="page-content"><div class="page-header"><div><h2 id="resultTitle">Detection results</h2><p id="resultSubtitle">No real predictions are available</p></div><a class="btn btn-primary no-print" href="report.html">Generate Report</a></div><div class="alert error visible" id="resultMessage" style="margin-bottom:18px">AI detection is not currently supported. No model is configured for this domain, so no defect predictions can be displayed.</div><div class="dashboard-grid"><section class="card" style="min-height:420px;display:grid;place-items:center;color:#8796a6;text-align:center"><div><div style="font-size:44px">◇</div><strong>No processed image preview</strong><p style="font-size:12px">Original images have been uploaded. A processed image appears only after model inference.</p></div></section><section class="card"><div class="card-header"><h3>Inspection summary</h3></div><div style="padding:18px"><div class="domain-row"><strong>Detected defects</strong><span>Unavailable</span></div><div class="domain-row"><strong>Highest severity</strong><span>Unavailable</span></div><div class="domain-row"><strong>Model status</strong><span>Not configured</span></div></div></section></div></div>`);
  const inspectionId = sessionStorage.getItem('aeroinspect_current_inspection');
  if (AeroInspectApi.isAuthenticated() && inspectionId) {
    Promise.all([
      AeroInspectApi.get(`/inspections/${inspectionId}`),
      AeroInspectApi.get(`/inspections/${inspectionId}/detections`)
    ]).then(([inspection, detections]) => {
      document.querySelector('.preview-banner')?.remove();
      document.getElementById('resultTitle').textContent = inspection.title;
      document.getElementById('resultSubtitle').textContent = `Inspection ${inspection.id} · ${inspection.domain}`;
      document.getElementById('resultMessage').textContent = sessionStorage.getItem('aeroinspect_detection_message') || 'No detections were returned.';
      document.querySelectorAll('.dashboard-grid .domain-row span').forEach((value, index) => {
        value.textContent = index === 0 ? String(detections.length) : index === 1 ? 'Not assessed' : 'Unavailable';
      });
    }).catch((error) => {
      document.getElementById('resultMessage').textContent = `Unable to load inspection results: ${error.message}`;
    });
  }
}

function history() {
  appShell.init('history','Inspection History');
  setContent(`${previewBanner}<div class="page-content"><div class="page-header"><div><h2>Inspection history</h2><p>Search and review previous inspections</p></div><a class="btn btn-primary" href="create-inspection.html">＋ New Inspection</a></div><div class="filters"><input class="field" id="historySearch" placeholder="Search title or location"><select id="domainFilter"><option value="">All domains</option><option>Building Inspection</option><option>Dam Inspection</option><option>Solar Panel Inspection</option><option>Road &amp; Bridge Inspection</option></select><select id="statusFilter"><option value="">All statuses</option><option>Completed</option><option>Pending</option><option>In progress</option></select></div><section class="card"><div class="table-wrap"><table><thead><tr><th>Inspection</th><th>Domain</th><th>Location</th><th>Date</th><th>Priority</th><th>Status</th><th></th></tr></thead><tbody id="historyRows"><tr data-title="West Bridge Survey" data-domain="Road &amp; Bridge Inspection" data-status="Completed"><td>West Bridge Survey</td><td>Road &amp; Bridge</td><td>West Junction</td><td>18 Dec 2026</td><td>High</td><td><span class="status completed">Completed</span></td><td><a href="inspection-details.html" style="color:#1b66d9;font-weight:800">View</a></td></tr><tr data-title="Solar Array Block C" data-domain="Solar Panel Inspection" data-status="In progress"><td>Solar Array Block C</td><td>Solar Panel</td><td>North Plant</td><td>17 Dec 2026</td><td>Normal</td><td><span class="status in-progress">In progress</span></td><td><a href="inspection-details.html" style="color:#1b66d9;font-weight:800">View</a></td></tr><tr data-title="North Dam Wall" data-domain="Dam Inspection" data-status="Pending"><td>North Dam Wall</td><td>Dam</td><td>Reservoir 3</td><td>14 Dec 2026</td><td>Critical</td><td><span class="status pending">Pending</span></td><td><a href="inspection-details.html" style="color:#1b66d9;font-weight:800">View</a></td></tr></tbody></table></div></section></div>`);
  function filterRows(){
    const search=document.getElementById('historySearch').value.toLowerCase();
    const domain=document.getElementById('domainFilter').value;
    const status=document.getElementById('statusFilter').value;
    document.querySelectorAll('#historyRows tr').forEach(row=>{
      const matches=(!search||row.dataset.title.toLowerCase().includes(search)||row.textContent.toLowerCase().includes(search))
        &&(!domain||row.dataset.domain===domain)&&(!status||row.dataset.status===status);
      row.style.display=matches?'':'none';
    });
  }
  ['historySearch','domainFilter','statusFilter'].forEach(id=>document.getElementById(id).addEventListener(id==='historySearch'?'input':'change',filterRows));
  if (AeroInspectApi.isAuthenticated()) {
    Promise.all([AeroInspectApi.get('/inspections'), AeroInspectApi.get('/domains')]).then(([inspections, domains]) => {
      document.querySelector('.preview-banner')?.remove();
      const names = new Map(domains.map((domain) => [domain.id, domain.name]));
      const domainFilter = document.getElementById('domainFilter');
      domains.forEach((domain) => domainFilter.add(new Option(domain.name, domain.name)));
      const tbody = document.getElementById('historyRows');
      tbody.replaceChildren();
      inspections.forEach((inspection) => {
        const row = document.createElement('tr');
        const domainName = names.get(inspection.domain) || inspection.domain;
        const statusName = inspection.status.replaceAll('_', ' ');
        row.dataset.title = inspection.title;
        row.dataset.domain = domainName;
        row.dataset.status = statusName;
        const values = [inspection.title, domainName, inspection.location || '—',
          inspection.inspectionDate || new Date(inspection.createdAt).toLocaleDateString(), inspection.priority];
        values.forEach((value) => {
          const cell = document.createElement('td');
          cell.textContent = value;
          row.appendChild(cell);
        });
        const statusCell = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = `status ${inspection.status.toLowerCase().replace('_', '-')}`;
        badge.textContent = statusName;
        statusCell.appendChild(badge);
        row.appendChild(statusCell);
        const actionCell = document.createElement('td');
        const link = document.createElement('a');
        link.href = `inspection-details.html?id=${encodeURIComponent(inspection.id)}`;
        link.textContent = 'View';
        link.style.cssText = 'color:#1b66d9;font-weight:800';
        actionCell.appendChild(link);
        row.appendChild(actionCell);
        tbody.appendChild(row);
      });
      filterRows();
    }).catch((error) => {
      const banner = document.querySelector('.preview-banner');
      if (banner) banner.lastElementChild.textContent = `Live data unavailable: ${error.message}. Showing labelled preview rows.`;
    });
  }
}

function details() {
  appShell.init('history','Inspection Details');
  setContent(`${previewBanner}<div class="page-content"><div class="page-header"><div><h2>West Bridge Survey</h2><p>Inspection AI-000001 · Preview record</p></div><a class="btn btn-primary no-print" href="report.html">View Report</a></div><div class="dashboard-grid"><section class="card"><div class="card-header"><h3>Inspection information</h3><span class="status completed">Completed</span></div><div style="padding:18px"><div class="domain-row"><strong>Domain</strong><span>Road &amp; Bridge</span></div><div class="domain-row"><strong>Location</strong><span>West Junction</span></div><div class="domain-row"><strong>Date</strong><span>18 Dec 2026</span></div><div class="domain-row"><strong>Priority</strong><span>High</span></div></div></section><section class="card"><div class="card-header"><h3>Detection status</h3></div><div style="padding:18px" class="alert error visible">No AI model is currently configured for this domain. Detection results are unavailable.</div></section></div></div>`);
}

function report() {
  appShell.init('history','Inspection Report');
  setContent(`${previewBanner}<div class="page-content"><div class="page-header"><div><h2>West Bridge Survey</h2><p>Report preview · Inspection AI-000001</p></div><div class="no-print"><button class="btn btn-secondary" id="printReport">Print</button></div></div><section class="card" style="max-width:900px"><div style="padding:28px"><div style="display:flex;justify-content:space-between;border-bottom:1px solid #e4eaf0;padding-bottom:20px"><strong style="font-size:22px;color:#07182f">Aero<span style="color:#1b66d9">Inspect</span></strong><span style="color:#7d8c9b;font-size:11px">Generated report preview</span></div><div class="form-grid" style="margin-top:24px"><div class="domain-row"><strong>Inspection ID</strong><span>AI-000001</span></div><div class="domain-row"><strong>Domain</strong><span>Road &amp; Bridge</span></div><div class="domain-row"><strong>Location</strong><span>West Junction</span></div><div class="domain-row"><strong>Inspection date</strong><span>18 Dec 2026</span></div></div><div class="alert error visible" style="margin-top:22px">Actual report data and detections are unavailable until the backend and AI service are integrated.</div><h3 style="margin-top:28px">Summary</h3><p style="color:#66768a;font-size:13px;line-height:1.7">This preview demonstrates the report structure. It contains no AI-generated defect findings and must not be used as an inspection decision record.</p></div></section></div>`);
  document.getElementById('printReport').addEventListener('click',()=>window.print());
}

function profile() {
  appShell.init('profile','Profile');
  setContent(`${previewBanner}<div class="page-content"><div class="page-header"><div><h2>User profile</h2><p>Manage account information</p></div></div><form class="card form-card" id="profileForm"><div class="form-section"><div class="form-grid"><div class="form-group"><label for="profileName">Full name</label><input class="field" id="profileName" value="AeroInspect User"></div><div class="form-group"><label for="profileEmail">Email</label><input class="field" id="profileEmail" type="email" value="operator@aeroinspect.local"></div><div class="form-group"><label for="profilePhone">Phone</label><input class="field" id="profilePhone" type="tel" value="+1 555 000 0000"></div></div></div><div class="form-actions"><button class="btn btn-secondary" id="logoutButton" type="button">Logout</button><button class="btn btn-primary" type="submit">Save changes</button></div></form></div>`);
  document.getElementById('profileForm').addEventListener('submit',(event)=>{event.preventDefault();AeroInspectApi.put('/users/profile',{name:document.getElementById('profileName').value,email:document.getElementById('profileEmail').value,phone:document.getElementById('profilePhone').value}).catch(error=>alert(error.message))});
  document.getElementById('logoutButton').addEventListener('click',()=>{AeroInspectApi.logout();location.href='login.html'});
}

if (pageName === 'dashboard.html') dashboard();
else if (pageName === 'create-inspection.html') createInspection();
else if (pageName === 'upload.html') upload();
else if (pageName === 'results.html') results();
else if (pageName === 'history.html') history();
else if (pageName === 'inspection-details.html') details();
else if (pageName === 'report.html') report();
else if (pageName === 'profile.html') profile();
