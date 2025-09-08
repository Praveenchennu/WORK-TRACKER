document.addEventListener('DOMContentLoaded', () => {
  const WK_KEY = 'wk_workers_v1';
  const AT_KEY = 'wk_attendance_v1';
  const BOSS_NUMBER = '919989877819'; // Fixed boss number

  const newName = document.getElementById('newName');
  const newPhoto = document.getElementById('newPhoto');
  const addWorkerBtn = document.getElementById('addWorkerBtn');
  const workersList = document.getElementById('workersList');
  const searchWorker = document.getElementById('searchWorker');
  const searchBtn = document.getElementById('searchBtn');
  const showAllBtn = document.getElementById('showAllBtn');

  const attWorkerSelect = document.getElementById('attWorkerSelect');
  const attDate = document.getElementById('attDate');
  const attUnder = document.getElementById('attUnder');
  const attAdvance = document.getElementById('attAdvance');
  const addRecordBtn = document.getElementById('addRecordBtn');

  const selectedWorkerName = document.getElementById('selectedWorkerName');
  const historyContainer = document.getElementById('historyContainer');
  const clearRecordsBtn = document.getElementById('clearRecordsBtn');

  let workers = JSON.parse(localStorage.getItem(WK_KEY) || '[]');
  let attendance = JSON.parse(localStorage.getItem(AT_KEY) || '[]');
  let selectedWorkerId = null;

  function saveAll() {
    localStorage.setItem(WK_KEY, JSON.stringify(workers));
    localStorage.setItem(AT_KEY, JSON.stringify(attendance));
  }

  (function setToday() {
    const t = new Date();
    const p = n => String(n).padStart(2, '0');
    attDate.value = `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
  })();

  (function fillUnder() {
    for (let i = 0; i <= 50; i++) {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = i;
      attUnder.appendChild(o);
    }
  })();

  function renderWorkers(list = workers) {
    workersList.innerHTML = '';
    attWorkerSelect.innerHTML = '<option value="">-- Select Worker --</option>';
    list.forEach(w => {
      const item = document.createElement('div');
      item.className = 'worker-item';

      const img = document.createElement('img');
      img.src = w.photo || defaultAvatar(w.name);

      const nameSpan = document.createElement('div');
      nameSpan.className = 'name';
      nameSpan.textContent = w.name;

      // NEW: Show history + send WhatsApp message when clicking a worker name
      nameSpan.addEventListener('click', () => {
        selectedWorkerId = w.id;
        selectedWorkerName.textContent = w.name;
        renderHistory();
        sendWhatsAppSummary(w.id);
      });

      const editBtn = document.createElement('button');
      editBtn.className = 'btn blue';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const newN = prompt('Edit name', w.name);
        if (newN) {
          w.name = newN.trim();
          saveAll();
          renderWorkers();
        }
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'btn remove';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (!confirm('Delete worker and all their records?')) return;
        workers = workers.filter(x => x.id !== w.id);
        attendance = attendance.filter(a => a.workerId !== w.id);
        if (selectedWorkerId === w.id) selectedWorkerId = null;
        saveAll();
        renderWorkers();
        renderHistory();
      });

      item.appendChild(img);
      item.appendChild(nameSpan);
      item.appendChild(editBtn);
      item.appendChild(delBtn);

      workersList.appendChild(item);

      const opt = document.createElement('option');
      opt.value = w.id;
      opt.textContent = w.name;
      attWorkerSelect.appendChild(opt);
    });
  }

  function defaultAvatar(name) {
    const initials = (name || 'U').split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><rect width='100%' height='100%' fill='#e2e8f0'/><text x='50%' y='55%' dominant-baseline='middle' text-anchor='middle' font-size='28' fill='#0b1220' font-family='Arial'>${initials}</text></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }

  addWorkerBtn.addEventListener('click', () => {
    const name = (newName.value || '').trim();
    if (!name) {
      alert('Enter worker name');
      return;
    }
    let existing = workers.find(w => w.name.toLowerCase() === name.toLowerCase());
    const file = newPhoto.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (existing) {
          existing.photo = e.target.result;
        } else {
          workers.push({ id: String(Date.now()) + Math.random().toString(36).substr(2, 5), name, photo: e.target.result });
        }
        saveAll();
        newName.value = '';
        newPhoto.value = '';
        renderWorkers();
        alert('Worker saved.');
      };
      reader.readAsDataURL(file);
    } else {
      if (existing) {
        alert('Worker already exists. To update photo, choose a file and click Add Worker.');
      } else {
        workers.push({ id: String(Date.now()) + Math.random().toString(36).substr(2, 5), name, photo: null });
        saveAll();
        newName.value = '';
        renderWorkers();
        alert('Worker added.');
      }
    }
  });

  searchBtn.addEventListener('click', () => {
    const q = (searchWorker.value || '').trim().toLowerCase();
    if (!q) {
      renderWorkers();
      return;
    }
    const filtered = workers.filter(w => w.name.toLowerCase().includes(q));
    renderWorkers(filtered);
  });

  showAllBtn.addEventListener('click', () => {
    searchWorker.value = '';
    renderWorkers();
  });

  function sendWhatsAppSummary(workerId) {
    const w = workers.find(x => x.id === workerId);
    if (!w) return;

    const rows = attendance.filter(a => a.workerId === workerId).sort((a, b) => a.date.localeCompare(b.date));

    let totalDays = rows.length;
    let totalUnder = 0;
    let totalAdvance = 0;

    const lines = [];
    lines.push(`Name: ${w.name}`);
    lines.push('--- Attendance History ---');

    rows.forEach(r => {
      totalUnder += Number(r.under);
      totalAdvance += Number(r.advance);
      const d = new Date(r.date);
      const pad = n => String(n).padStart(2, '0');
      const formattedDate = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
      lines.push(`Date: ${formattedDate} | Workers under: ${r.under} | Advance: ${r.advance}`);
    });

    lines.push('--------------------------');
    lines.push(`Total days: ${totalDays}`);
    lines.push(`Total workers (sum): ${totalUnder}`);
    lines.push(`Total advance: ${totalAdvance}`);

    const message = encodeURIComponent(lines.join('\n'));
    const url = `https://wa.me/${BOSS_NUMBER}?text=${message}`;
    window.open(url, '_blank');
  }

  addRecordBtn.addEventListener('click', () => {
    const workerId = attWorkerSelect.value;
    if (!workerId) {
      alert('Select a worker from dropdown');
      return;
    }
    const date = attDate.value;
    if (!date) {
      alert('Select a date');
      return;
    }
    const under = attUnder.value;
    const advance = attAdvance.value || '0';

    const existing = attendance.find(a => a.workerId === workerId && a.date === date);
    if (existing) {
      existing.under = under;
      existing.advance = advance;
      alert('Record updated for this date.');
    } else {
      attendance.push({ id: String(Date.now()) + Math.random().toString(36).substr(2, 5), workerId, date, under, advance });
      alert('Record added.');
    }
    saveAll();
    renderHistory();
  });

  function renderHistory() {
    historyContainer.innerHTML = '';
    if (!selectedWorkerId) {
      historyContainer.innerHTML = '<i>Select a worker to view history.</i>';
      return;
    }
    const w = workers.find(x => x.id === selectedWorkerId);
    if (!w) {
      historyContainer.innerHTML = '<i>Worker not found.</i>';
      return;
    }

    const rows = attendance.filter(a => a.workerId === selectedWorkerId).sort((a, b) => b.date.localeCompare(a.date));
    if (rows.length === 0) {
      historyContainer.innerHTML = '<i>No records yet.</i>';
      return;
    }

    const table = document.createElement('table');
    table.innerHTML = `
      <tr>
        <th>Date</th>
        <th>Workers under</th>
        <th>Advance</th>
      </tr>
    `;

    rows.forEach(r => {
      const tr = document.createElement('tr');
      const d = new Date(r.date);
      const pad = n => String(n).padStart(2, '0');
      const formattedDate = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
      tr.innerHTML = `
        <td>${formattedDate}</td>
        <td>${r.under}</td>
        <td>${r.advance}</td>
      `;
      table.appendChild(tr);
    });

    historyContainer.appendChild(table);
  }

  clearRecordsBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to delete all attendance records?')) {
      attendance = [];
      saveAll();
      renderHistory();
    }
  });

  renderWorkers();
  if (workers.length > 0) selectedWorkerId = workers[0].id;
  renderHistory();
});
