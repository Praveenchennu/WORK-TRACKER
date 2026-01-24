document.addEventListener('DOMContentLoaded', () => {
  const WK_KEY = 'wk_workers_v1';
  const AT_KEY = 'wk_attendance_v1';
  const BOSS_NUMBER = '919989877819'; // Fixed boss number

  const newName = document.getElementById('newName');
  const addWorkerBtn = document.getElementById('addWorkerBtn');
  const photoUpdater = document.getElementById('photoUpdater');
  const workersList = document.getElementById('workersList');
  const selectedWorkerName = document.getElementById('selectedWorkerName');
  const historyContainer = document.getElementById('historyContainer');
  const historySummary = document.getElementById('historySummary');
  const historyTotalAmt = document.getElementById('historyTotalAmt');
  const historyAdvance = document.getElementById('historyAdvance');
  const historyNetPayable = document.getElementById('historyNetPayable');
  const whatsappShareBtn = document.getElementById('whatsappShareBtn');
  const clearRecordsBtn = document.getElementById('clearRecordsBtn');

  let updatingWorkerId = null;

  // Weekly Sheet Elements
  const weeklySheetModal = document.getElementById('weeklySheetModal');
  const closeSheetBtn = document.getElementById('closeSheetBtn');
  const sheetWorkerName = document.getElementById('sheetWorkerName');
  const currentWeekRange = document.getElementById('currentWeekRange');
  const prevWeekBtn = document.getElementById('prevWeek');
  const nextWeekBtn = document.getElementById('nextWeek');
  const weeklyDaysContainer = document.getElementById('weeklyDaysContainer');
  const saveSheetBtn = document.getElementById('saveSheetBtn');

  const DAY_RATE = 700;
  let currentMonday = getMonday(new Date());

  let workers = JSON.parse(localStorage.getItem(WK_KEY) || '[]');
  let attendance = JSON.parse(localStorage.getItem(AT_KEY) || '[]');
  let selectedWorkerId = null;

  function saveAll() {
    localStorage.setItem(WK_KEY, JSON.stringify(workers));
    localStorage.setItem(AT_KEY, JSON.stringify(attendance));
  }

  function showSuccessTick() {
    const overlay = document.createElement('div');
    overlay.className = 'success-overlay';
    overlay.innerHTML = `
      <div class="tick-container">
        <svg viewBox="0 0 100 100">
          <path d="M20 50 L45 75 L80 30" />
        </svg>
      </div>
    `;
    document.body.appendChild(overlay);
    setTimeout(() => {
      overlay.style.opacity = '0';
      overlay.style.transition = 'opacity 0.3s';
      setTimeout(() => overlay.remove(), 300);
    }, 1500);
  }

  function renderWorkers(list = workers) {
    workersList.innerHTML = '';
    list.forEach(w => {
      const item = document.createElement('div');
      item.className = 'worker-item';

      const img = document.createElement('img');
      img.src = w.photo || defaultAvatar(w.name);
      img.style.cursor = 'pointer';
      img.title = 'Click to change photo';
      
      img.addEventListener('click', (ev) => {
        ev.stopPropagation();
        updatingWorkerId = w.id;
        photoUpdater.click();
      });

      const nameSpan = document.createElement('div');
      nameSpan.className = 'name';
      nameSpan.textContent = w.name;

      // CLICK WORKER NAME -> OPEN WEEKLY SHEET
      nameSpan.addEventListener('click', () => {
        selectedWorkerId = w.id;
        selectedWorkerName.textContent = w.name;
        renderHistory();
        openWeeklySheet(w.id);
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
        workers = workers.filter(x => x.id !== w.id);
        attendance = attendance.filter(a => a.workerId !== w.id);
        if (selectedWorkerId === w.id) selectedWorkerId = null;
        saveAll();
        renderWorkers();
        showSuccessTick();
      });
 
      item.appendChild(img);
      item.appendChild(nameSpan);
      item.appendChild(editBtn);
      item.appendChild(delBtn);
 
      workersList.appendChild(item);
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
      // Just return if no name, user said no popups
      return;
    }
    let existing = workers.find(w => w.name.toLowerCase() === name.toLowerCase());
    if (existing) {
      // No alert, as per instruction to remove popups
    } else {
      workers.push({ id: String(Date.now()) + Math.random().toString(36).substr(2, 5), name, photo: null });
      saveAll();
      newName.value = '';
      renderWorkers();
      showSuccessTick();
    }
  });

  photoUpdater.addEventListener('change', (ev) => {
    const file = ev.target.files[0];
    if (file && updatingWorkerId) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const w = workers.find(x => x.id === updatingWorkerId);
        if (w) {
          w.photo = e.target.result;
          saveAll();
          renderWorkers();
        }
      };
      reader.readAsDataURL(file);
    }
    photoUpdater.value = '';
    updatingWorkerId = null;
  });

  function getMonday(d) {
    d = new Date(d);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  function formatDate(d) {
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function openWeeklySheet(workerId) {
    const w = workers.find(x => x.id === workerId);
    if (!w) return;
    selectedWorkerId = workerId;
    sheetWorkerName.textContent = w.name;
    renderWeeklyDays();
    weeklySheetModal.style.display = 'flex';
  }

  function renderWeeklyDays() {
    weeklyDaysContainer.innerHTML = '';
    const monday = new Date(currentMonday);
    const days = [];
    const weekStart = new Date(monday);
    const weekEnd = new Date(monday);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    const pad = n => String(n).padStart(2, '0');
    currentWeekRange.textContent = `${pad(weekStart.getDate())}/${pad(weekStart.getMonth()+1)} - ${pad(weekEnd.getDate())}/${pad(weekEnd.getMonth()+1)}`;

    for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(d.getDate() + i);
        const dStr = formatDate(d);
        const record = attendance.find(a => a.workerId === selectedWorkerId && a.date === dStr);
        
        const tr = document.createElement('tr');
        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
        
        tr.innerHTML = `
          <td><input type="checkbox" class="day-check" ${record ? 'checked' : ''} data-date="${dStr}"></td>
          <td>
            <span class="day-label">${dayName}</span>
            <span class="day-date">${pad(d.getDate())}/${pad(d.getMonth()+1)}</span>
          </td>
          <td><input type="number" class="day-under" value="${record ? record.under : 1}" min="1"></td>
          <td class="day-amt">${record ? (record.under * DAY_RATE) : 0}</td>
        `;
        
        const check = tr.querySelector('.day-check');
        const underInput = tr.querySelector('.day-under');
        const amtCell = tr.querySelector('.day-amt');

        const updateRow = () => {
          if (check.checked) {
            const val = parseInt(underInput.value) || 1;
            amtCell.textContent = val * DAY_RATE;
          } else {
            amtCell.textContent = 0;
          }
        };

        check.addEventListener('change', updateRow);
        underInput.addEventListener('input', updateRow);
        
        weeklyDaysContainer.appendChild(tr);
    }
  }

  closeSheetBtn.addEventListener('click', () => {
    weeklySheetModal.style.display = 'none';
  });

  prevWeekBtn.addEventListener('click', () => {
    currentMonday.setDate(currentMonday.getDate() - 7);
    renderWeeklyDays();
  });

  nextWeekBtn.addEventListener('click', () => {
    currentMonday.setDate(currentMonday.getDate() + 7);
    renderWeeklyDays();
  });

  saveSheetBtn.addEventListener('click', () => {
    const rows = weeklyDaysContainer.querySelectorAll('tr');
    rows.forEach(tr => {
      const date = tr.querySelector('.day-check').dataset.date;
      const isPresent = tr.querySelector('.day-check').checked;
      const under = tr.querySelector('.day-under').value;
      
      attendance = attendance.filter(a => !(a.workerId === selectedWorkerId && a.date === date));
      if (isPresent) {
        attendance.push({
          id: String(Date.now()) + Math.random().toString(36).substr(2, 5),
          workerId: selectedWorkerId,
          date,
          under,
          advance: 0 // Weekly advance is handled separately in the total if needed, but per row we set 0 for simplicity
        });
      }
    });
    saveAll();
    renderHistory();
    weeklySheetModal.style.display = 'none';
    showSuccessTick();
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

    const rows = attendance.filter(a => a.workerId === selectedWorkerId).sort((a, b) => a.date.localeCompare(b.date));
    if (rows.length === 0) {
      historyContainer.innerHTML = '<i>No records yet.</i>';
      historySummary.style.display = 'none';
      return;
    }

    const table = document.createElement('table');
    table.innerHTML = `
      <tr>
        <th>Date</th>
        <th>Workers under</th>
      </tr>
    `;

    let totalAmt = 0;
    rows.forEach(r => {
      totalAmt += (parseInt(r.under) || 0) * DAY_RATE;
      const tr = document.createElement('tr');
      const d = new Date(r.date);
      const pad = n => String(n).padStart(2, '0');
      const formattedDate = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
      tr.innerHTML = `
        <td>${formattedDate}</td>
        <td>${r.under}</td>
      `;
      table.appendChild(tr);
    });

    historyContainer.appendChild(table);
    
    // Update summary
    historyTotalAmt.textContent = totalAmt;
    calculateHistoryTotals();
    historySummary.style.display = 'block';
  }

  function calculateHistoryTotals() {
    const total = parseInt(historyTotalAmt.textContent) || 0;
    const adv = parseInt(historyAdvance.value) || 0;
    historyNetPayable.textContent = total - adv;
  }

  historyAdvance.addEventListener('input', calculateHistoryTotals);

  whatsappShareBtn.addEventListener('click', () => {
    const w = workers.find(x => x.id === selectedWorkerId);
    if (!w) return;

    const sortedRows = attendance.filter(a => a.workerId === selectedWorkerId).sort((a, b) => a.date.localeCompare(b.date));
    if (sortedRows.length === 0) return;

    const pad = n => String(n).padStart(2, '0');
    const fmt = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    
    const total = parseInt(historyTotalAmt.textContent) || 0;
    const adv = parseInt(historyAdvance.value) || 0;
    const net = total - adv;

    let totalWorkersCount = 0;
    sortedRows.forEach(r => totalWorkersCount += (parseInt(r.under) || 0));

    // ULTRA-NARROW BOX (26 chars internal, 28 total)
    const LINE = '+--------------------------+';
    const SLINE = '+----------+---------------+';
    
    let msg = '```\n'; // Open monospace
    msg += LINE + '\n';
    msg += `| ${w.name.toUpperCase().padEnd(24, ' ')} |\n`;
    msg += LINE + '\n';
    msg += '| Date     | W    = Amount |\n';
    msg += SLINE + '\n';

    sortedRows.forEach(r => {
      const dRaw = new Date(r.date);
      const pad2 = n => String(n).padStart(2, '0');
      const dStr = `${pad2(dRaw.getDate())}/${pad2(dRaw.getMonth() + 1)}/${String(dRaw.getFullYear()).slice(-2)}`;
      const count = String(r.under).padStart(2, ' ');
      const amt = String(parseInt(r.under) * 700).padStart(7, ' ');
      
      // | 19/01/26 | 2    =  1400  |
      msg += `| ${dStr} | ${count}   = ${amt} |\n`;
    });

    msg += SLINE + '\n';
    
    // | TOTAL:       8     =     5600 |
    msg += `| TOTAL:  ${String(totalWorkersCount).padEnd(2, ' ')}   = ${String(total).padStart(7, ' ')} |\n`;
    if (adv > 0) {
      msg += `| ADVANCE      = ${String(adv).padStart(7, ' ')} |\n`;
    }
    msg += LINE + '\n';
    msg += `| *NET PAYABLE = ${String(net).padStart(7, ' ')} |\n`;
    msg += LINE + '\n';
    msg += '```\n\n'; // Close monospace
    msg += 'ANY PROBLEM CONTACT(SRIHARI) : 9392222949';

    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
    window.open(whatsappUrl, '_blank');
  });

  clearRecordsBtn.addEventListener('click', () => {
    attendance = [];
    saveAll();
    renderHistory();
    showSuccessTick();
  });

  renderWorkers();
  if (workers.length > 0) selectedWorkerId = workers[0].id;
  renderHistory();
});
