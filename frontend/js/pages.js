const pageName = location.pathname.split('/').pop();

function setContent(html) {
  document.getElementById('appContent').innerHTML = html;
}

function showPageError(message) {
  const alert = document.getElementById('pageAlert');
  if (!alert) return;
  alert.textContent = message;
  alert.classList.add('visible');
}

function inspectionDate(inspection) {
  return inspection.inspectionDate || (inspection.createdAt
    ? new Date(inspection.createdAt).toLocaleDateString()
    : '—');
}

function dashboard() {
  appShell.init('dashboard','Dashboard');
  setContent(`<div class="page-content">
    <div class="page-header"><div><h2>Inspection workspace</h2><p>Your saved inspection activity</p></div><a class="btn btn-primary" href="create-inspection.html">＋ New Inspection</a></div>
    <div class="stats-grid">
      <div class="stat-card"><span>Total inspections</span><strong id="totalInspections">—</strong><small>Live account data</small></div>
      <div class="stat-card"><span>Completed</span><strong id="completedInspections">—</strong><small>Live account data</small></div>
      <div class="stat-card"><span>Pending</span><strong id="pendingInspections">—</strong><small>Live account data</small></div>
      <div class="stat-card"><span>Detected defects</span><strong id="totalDefects">—</strong><small>YOLO results</small></div>
    </div>
    <div class="dashboard-grid">
      <section class="card"><div class="card-header"><h3>Recent inspections</h3><a href="history.html" style="color:#1b66d9;font-size:11px;font-weight:800">View all</a></div><div class="table-wrap"><table><thead><tr><th>Inspection</th><th>Domain</th><th>Date</th><th>Status</th></tr></thead><tbody id="recentInspections"><tr><td colspan="4">Loading your inspections…</td></tr></tbody></table></div></section>
      <section class="card"><div class="card-header"><h3>Domain summary</h3></div><div class="domain-summary" id="domainSummary"><p>Loading domain totals…</p></div></section>
    </div>
    <div class="alert error" id="pageAlert"></div>
  </div>`);
  Promise.all([AeroInspectApi.get('/dashboard'), AeroInspectApi.get('/domains'), AeroInspectApi.get('/inspections')]).then(([data, domains, inspections]) => {
    document.getElementById('totalInspections').textContent = data.totalInspections;
    document.getElementById('completedInspections').textContent = data.completedInspections;
    document.getElementById('pendingInspections').textContent = data.pendingInspections;
    document.getElementById('totalDefects').textContent = data.totalDetectedDefects;
    const rows = document.getElementById('recentInspections');
    rows.replaceChildren();
    if (!data.recentInspections.length) {
      rows.innerHTML = '<tr><td colspan="4">No inspections yet. Create one to get started.</td></tr>';
    } else {
      data.recentInspections.forEach((inspection) => {
        const row = document.createElement('tr');
        [inspection.title, inspection.domain, inspectionDate(inspection)].forEach((value) => {
          const cell = document.createElement('td');
          cell.textContent = value || '—';
          row.appendChild(cell);
        });
        const statusCell = document.createElement('td');
        const badge = document.createElement('span');
        badge.className = `status ${inspection.status.toLowerCase().replaceAll('_', '-')}`;
        badge.textContent = inspection.status.replaceAll('_', ' ');
        statusCell.appendChild(badge);
        row.appendChild(statusCell);
        rows.appendChild(row);
      });
    }
    const counts = new Map();
    inspections.forEach((inspection) => counts.set(inspection.domain, (counts.get(inspection.domain) || 0) + 1));
    const summary = document.getElementById('domainSummary');
    summary.replaceChildren();
    domains.forEach((domain) => {
      const row = document.createElement('div');
      row.className = 'domain-row';
      const name = document.createElement('strong');
      name.textContent = domain.name;
      const count = document.createElement('span');
      count.textContent = counts.get(domain.id) || 0;
      row.append(name, count);
      summary.appendChild(row);
    });
  }).catch((error) => showPageError(error.message));
}

function createInspection() {
  appShell.init('create','Create Inspection');
  setContent(`<div class="page-content"><div class="page-header"><div><h2>New inspection</h2><p>Define the inspection context and target domain</p></div></div>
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
  setContent(`<div class="page-content"><div class="page-header"><div><h2>Upload inspection images</h2><p>JPG, JPEG and PNG files only · Maximum 10 MB per image</p></div></div>
    <section class="card upload-card"><div class="dropzone" id="dropzone"><div><div class="dropzone-icon">↑</div><h3>Drop images here</h3><p>or browse files from this device</p><button class="btn btn-secondary" id="browseButton" type="button">Browse files</button><input id="fileInput" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple hidden></div></div><div class="alert error" id="uploadAlert" style="margin:0 22px 16px"></div><div class="preview-grid" id="previewGrid"></div><div class="upload-actions"><div class="progress" id="progress"><i id="progressBar"></i></div><button class="btn btn-primary" id="detectButton" type="button" disabled>Start AI Detection</button></div></section></div>`);
  const input=document.getElementById('fileInput'), drop=document.getElementById('dropzone'), grid=document.getElementById('previewGrid'), alert=document.getElementById('uploadAlert'), detect=document.getElementById('detectButton'), progress=document.getElementById('progress'), bar=document.getElementById('progressBar');
  const files=[];
  function render(){grid.querySelectorAll('img').forEach((image)=>URL.revokeObjectURL(image.src));grid.replaceChildren();files.forEach((file,index)=>{const url=URL.createObjectURL(file);const item=document.createElement('div');item.className='preview-item';const image=document.createElement('img');image.src=url;image.alt=file.name;const remove=document.createElement('button');remove.className='remove-image';remove.type='button';remove.setAttribute('aria-label',`Remove ${file.name}`);remove.textContent='×';remove.addEventListener('click',()=>{files.splice(index,1);render()});const name=document.createElement('span');name.textContent=file.name;item.append(image,remove,name);grid.appendChild(item)});detect.disabled=!files.length;}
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
  setContent(`<div class="page-content"><div class="page-header"><div><h2 id="resultTitle">Detection results</h2><p id="resultSubtitle">Loading inspection…</p></div><a class="btn btn-primary no-print" id="reportLink" href="report.html">Generate Report</a></div><div class="alert error" id="resultMessage" style="margin-bottom:18px"></div><div class="dashboard-grid"><section class="card" style="min-height:220px"><div class="card-header"><h3>YOLO detections</h3></div><div class="table-wrap"><table><thead><tr><th>Class</th><th>Confidence</th><th>Severity</th><th>Bounding box</th></tr></thead><tbody id="detectionRows"><tr><td colspan="4">Loading results…</td></tr></tbody></table></div></section><section class="card"><div class="card-header"><h3>Inspection summary</h3></div><div style="padding:18px"><div class="domain-row"><strong>Detected defects</strong><span id="detectionCount">—</span></div><div class="domain-row"><strong>Model</strong><span>YOLO</span></div><div class="domain-row"><strong>Assessment status</strong><span id="assessmentStatus">Loading</span></div></div></section></div></div>`);
  const inspectionId = sessionStorage.getItem('aeroinspect_current_inspection');
  if (AeroInspectApi.isAuthenticated() && inspectionId) {
    Promise.all([
      AeroInspectApi.get(`/inspections/${inspectionId}`),
      AeroInspectApi.get(`/inspections/${inspectionId}/detections`)
    ]).then(([inspection, detections]) => {
      document.getElementById('resultTitle').textContent = inspection.title;
      document.getElementById('resultSubtitle').textContent = `Inspection ${inspection.id} · ${inspection.domain}`;
      document.getElementById('reportLink').href = `report.html?id=${encodeURIComponent(inspection.id)}`;
      document.getElementById('detectionCount').textContent = detections.length;
      const status = inspection.status.replaceAll('_', ' ');
      document.getElementById('assessmentStatus').textContent = status;
      const message = sessionStorage.getItem('aeroinspect_detection_message') || 'No detections were returned.';
      const resultMessage = document.getElementById('resultMessage');
      resultMessage.textContent = message;
      resultMessage.classList.toggle('visible', inspection.status === 'FAILED');
      const rows = document.getElementById('detectionRows');
      rows.replaceChildren();
      if (!detections.length) {
        rows.innerHTML = `<tr><td colspan="4">${inspection.status === 'COMPLETED' ? 'YOLO found no detections.' : 'No detection results are available.'}</td></tr>`;
      } else {
        detections.forEach((detection) => {
          const row = document.createElement('tr');
          [detection.defectClass, `${(detection.confidence * 100).toFixed(1)}%`, detection.severity || 'UNASSESSED', detection.boundingBox].forEach((value) => {
            const cell = document.createElement('td');
            cell.textContent = value;
            row.appendChild(cell);
          });
          rows.appendChild(row);
        });
      }
    }).catch((error) => {
      document.getElementById('resultMessage').textContent = `Unable to load inspection results: ${error.message}`;
      document.getElementById('resultMessage').classList.add('visible');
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

function renderHistory() {
  appShell.init('history', 'Inspection History');
  setContent(`<div class="page-content"><div class="page-header"><div><h2>Inspection history</h2><p>Search and review your saved inspections</p></div><a class="btn btn-primary" href="create-inspection.html">＋ New Inspection</a></div><div class="filters"><input class="field" id="historySearch" placeholder="Search title or location"><select id="domainFilter"><option value="">All domains</option></select><select id="statusFilter"><option value="">All statuses</option><option value="COMPLETED">Completed</option><option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option><option value="FAILED">Failed</option></select></div><section class="card"><div class="table-wrap"><table><thead><tr><th>Inspection</th><th>Domain</th><th>Location</th><th>Date</th><th>Priority</th><th>Status</th><th></th></tr></thead><tbody id="historyRows"><tr><td colspan="7">Loading inspections…</td></tr></tbody></table></div></section><div class="alert error" id="pageAlert"></div></div>`);
  const filterRows = () => {
    const search = document.getElementById('historySearch').value.toLowerCase();
    const domain = document.getElementById('domainFilter').value;
    const status = document.getElementById('statusFilter').value;
    document.querySelectorAll('#historyRows tr[data-title]').forEach((row) => {
      row.hidden = (!row.textContent.toLowerCase().includes(search))
        || (Boolean(domain) && row.dataset.domain !== domain)
        || (Boolean(status) && row.dataset.status !== status);
    });
  };
  ['historySearch', 'domainFilter', 'statusFilter'].forEach((id) => {
    document.getElementById(id).addEventListener(id === 'historySearch' ? 'input' : 'change', filterRows);
  });
  Promise.all([AeroInspectApi.get('/inspections'), AeroInspectApi.get('/domains')]).then(([inspections, domains]) => {
    const names = new Map(domains.map((domain) => [domain.id, domain.name]));
    const domainFilter = document.getElementById('domainFilter');
    domains.forEach((domain) => domainFilter.add(new Option(domain.name, domain.id)));
    const rows = document.getElementById('historyRows');
    rows.replaceChildren();
    if (!inspections.length) {
      rows.innerHTML = '<tr><td colspan="7">No inspections yet. Create one to get started.</td></tr>';
      return;
    }
    inspections.forEach((inspection) => {
      const row = document.createElement('tr');
      const domainName = names.get(inspection.domain) || inspection.domain;
      row.dataset.title = inspection.title;
      row.dataset.domain = inspection.domain;
      row.dataset.status = inspection.status;
      [inspection.title, domainName, inspection.location || '—', inspectionDate(inspection), inspection.priority].forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      });
      const statusCell = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `status ${inspection.status.toLowerCase().replaceAll('_', '-')}`;
      badge.textContent = inspection.status.replaceAll('_', ' ');
      statusCell.appendChild(badge);
      row.appendChild(statusCell);
      const actionCell = document.createElement('td');
      const link = document.createElement('a');
      link.href = `inspection-details.html?id=${encodeURIComponent(inspection.id)}`;
      link.textContent = 'View';
      actionCell.appendChild(link);
      row.appendChild(actionCell);
      rows.appendChild(row);
    });
  }).catch((error) => showPageError(error.message));
}

function renderDetails() {
  appShell.init('history', 'Inspection Details');
  setContent(`<div class="page-content"><div class="page-header"><div><h2 id="detailTitle">Inspection details</h2><p id="detailSubtitle">Loading inspection…</p></div><a class="btn btn-primary no-print" id="detailReport" href="report.html">View Report</a></div><div class="dashboard-grid"><section class="card"><div class="card-header"><h3>Inspection information</h3><span class="status" id="detailStatus"></span></div><div style="padding:18px"><div class="domain-row"><strong>Domain</strong><span id="detailDomain">—</span></div><div class="domain-row"><strong>Location</strong><span id="detailLocation">—</span></div><div class="domain-row"><strong>Date</strong><span id="detailDate">—</span></div><div class="domain-row"><strong>Priority</strong><span id="detailPriority">—</span></div><div class="domain-row"><strong>Description</strong><span id="detailDescription">—</span></div></div></section><section class="card"><div class="card-header"><h3>YOLO detection status</h3></div><div style="padding:18px" id="detailDetection">Loading detection results…</div></section></div><div class="alert error" id="pageAlert"></div></div>`);
  const id = new URLSearchParams(location.search).get('id') || sessionStorage.getItem('aeroinspect_current_inspection');
  if (!id) return showPageError('Select an inspection from history to view its details.');
  Promise.all([AeroInspectApi.get(`/inspections/${encodeURIComponent(id)}`), AeroInspectApi.get(`/inspections/${encodeURIComponent(id)}/detections`)]).then(([inspection, detections]) => {
    document.getElementById('detailTitle').textContent = inspection.title;
    document.getElementById('detailSubtitle').textContent = `Inspection ${inspection.id}`;
    document.getElementById('detailReport').href = `report.html?id=${encodeURIComponent(inspection.id)}`;
    const status = document.getElementById('detailStatus');
    status.className = `status ${inspection.status.toLowerCase().replaceAll('_', '-')}`;
    status.textContent = inspection.status.replaceAll('_', ' ');
    document.getElementById('detailDomain').textContent = inspection.domain;
    document.getElementById('detailLocation').textContent = inspection.location || '—';
    document.getElementById('detailDate').textContent = inspectionDate(inspection);
    document.getElementById('detailPriority').textContent = inspection.priority;
    document.getElementById('detailDescription').textContent = inspection.description || '—';
    document.getElementById('detailDetection').textContent = inspection.status === 'COMPLETED'
      ? `${detections.length} YOLO detection${detections.length === 1 ? '' : 's'} saved.`
      : inspection.status === 'FAILED' ? 'YOLO inference failed. Verify the configured weights and service, then retry.' : 'No completed YOLO run yet.';
  }).catch((error) => showPageError(error.message));
}

function renderReport() {
  appShell.init('history', 'Inspection Report');
  setContent(`<div class="page-content"><div class="page-header"><div><h2 id="reportTitle">Inspection report</h2><p id="reportSubtitle">Loading saved report…</p></div><div class="no-print"><button class="btn btn-secondary" id="printReport">Print</button></div></div><section class="card" style="max-width:900px"><div style="padding:28px"><div style="display:flex;justify-content:space-between;border-bottom:1px solid #e4eaf0;padding-bottom:20px"><strong style="font-size:22px;color:#07182f">Aero<span style="color:#1b66d9">Inspect</span></strong><span style="color:#7d8c9b;font-size:11px">Inspection report</span></div><div class="form-grid" style="margin-top:24px"><div class="domain-row"><strong>Inspection ID</strong><span id="reportId">—</span></div><div class="domain-row"><strong>Domain</strong><span id="reportDomain">—</span></div><div class="domain-row"><strong>Location</strong><span id="reportLocation">—</span></div><div class="domain-row"><strong>Inspection date</strong><span id="reportDate">—</span></div><div class="domain-row"><strong>Status</strong><span id="reportStatus">—</span></div><div class="domain-row"><strong>Uploaded images</strong><span id="reportImageCount">—</span></div></div><div class="alert error" id="reportAlert" style="margin-top:22px"></div><h3 style="margin-top:28px">YOLO findings</h3><p id="reportSummary" style="color:#66768a;font-size:13px;line-height:1.7">Loading findings…</p><div class="table-wrap"><table><thead><tr><th>Detected class</th><th>Confidence</th><th>Severity</th><th>Bounding box</th></tr></thead><tbody id="reportDetections"></tbody></table></div></div></section></div>`);
  document.getElementById('printReport').addEventListener('click', () => window.print());
  const id = new URLSearchParams(location.search).get('id') || sessionStorage.getItem('aeroinspect_current_inspection');
  if (!id) {
    const alert = document.getElementById('reportAlert');
    alert.textContent = 'Select an inspection from history to view its report.';
    alert.classList.add('visible');
    return;
  }
  AeroInspectApi.get(`/inspections/${encodeURIComponent(id)}/report`).then((data) => {
    document.getElementById('reportTitle').textContent = data.title;
    document.getElementById('reportSubtitle').textContent = `Report for inspection ${data.inspectionId}`;
    document.getElementById('reportId').textContent = data.inspectionId;
    document.getElementById('reportDomain').textContent = data.domain;
    document.getElementById('reportLocation').textContent = data.location || '—';
    document.getElementById('reportDate').textContent = data.inspectionDate || '—';
    document.getElementById('reportStatus').textContent = data.status.replaceAll('_', ' ');
    document.getElementById('reportImageCount').textContent = data.imageCount;
    document.getElementById('reportSummary').textContent = data.aiStatus;
    const rows = document.getElementById('reportDetections');
    if (!data.detections.length) rows.innerHTML = '<tr><td colspan="4">No saved detections.</td></tr>';
    data.detections.forEach((detection) => {
      const row = document.createElement('tr');
      [detection.defectClass, `${(detection.confidence * 100).toFixed(1)}%`, detection.severity || 'UNASSESSED', detection.boundingBox].forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      });
      rows.appendChild(row);
    });
    if (data.status === 'FAILED') {
      const alert = document.getElementById('reportAlert');
      alert.textContent = 'YOLO inference did not complete; this report contains no AI findings.';
      alert.classList.add('visible');
    }
  }).catch((error) => {
    const alert = document.getElementById('reportAlert');
    alert.textContent = error.message;
    alert.classList.add('visible');
  });
}

function renderProfile() {
  appShell.init('profile', 'Profile');
  setContent(`<div class="page-content"><div class="page-header"><div><h2>User profile</h2><p>Manage account information</p></div></div><form class="card form-card" id="profileForm"><div class="form-section"><div class="form-grid"><div class="form-group"><label for="profileName">Full name</label><input class="field" id="profileName" required maxlength="100"></div><div class="form-group"><label for="profileEmail">Email</label><input class="field" id="profileEmail" type="email" readonly></div><div class="form-group"><label for="profilePhone">Phone</label><input class="field" id="profilePhone" type="tel" maxlength="30"></div></div></div><div class="alert error" id="pageAlert"></div><div class="form-actions"><button class="btn btn-secondary" id="logoutButton" type="button">Logout</button><button class="btn btn-primary" type="submit">Save changes</button></div></form></div>`);
  AeroInspectApi.get('/users/profile').then((user) => {
    document.getElementById('profileName').value = user.name || '';
    document.getElementById('profileEmail').value = user.email || '';
    document.getElementById('profilePhone').value = user.phone || '';
  }).catch((error) => showPageError(error.message));
  document.getElementById('logoutButton').addEventListener('click', () => {
    AeroInspectApi.logout();
    location.href = 'login.html';
  });
  document.getElementById('profileForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const user = await AeroInspectApi.put('/users/profile', {
        name: document.getElementById('profileName').value.trim(),
        phone: document.getElementById('profilePhone').value.trim()
      });
      document.getElementById('profileName').value = user.name;
      const alert = document.getElementById('pageAlert');
      alert.className = 'alert success visible';
      alert.textContent = 'Profile saved.';
    } catch (error) {
      showPageError(error.message);
    } finally {
      button.disabled = false;
    }
  });
}

if (!AeroInspectApi.isAuthenticated()) {
  window.location.replace('login.html');
} else if (pageName === 'dashboard.html') dashboard();
else if (pageName === 'create-inspection.html') createInspection();
else if (pageName === 'upload.html') upload();
else if (pageName === 'results.html') results();
else if (pageName === 'history.html') renderHistory();
else if (pageName === 'inspection-details.html') renderDetails();
else if (pageName === 'report.html') renderReport();
else if (pageName === 'profile.html') renderProfile();
