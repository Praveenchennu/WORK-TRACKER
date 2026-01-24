document.addEventListener('DOMContentLoaded', () => {
  // elements
  const dateInput = document.getElementById('date');
  const billsContainer = document.getElementById('billsContainer');
  const addBill = document.getElementById('addBill');
  const siteContainer = document.getElementById('siteCancelContainer');
  const addSite = document.getElementById('addSite');
  const sendWA = document.getElementById('sendWA');
  const copyMsg = document.getElementById('copyMsg');
  const preview = document.getElementById('preview');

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

  // default date
  (function setToday(){
    const t = new Date();
    const pad = n => String(n).padStart(2,'0');
    dateInput.value = `${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`;
  })();

  // utility to build options
  function buildOptions(min, max) {
    let frag = document.createDocumentFragment();
    for (let i=min;i<=max;i++){
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = i;
      frag.appendChild(opt);
    }
    return frag;
  }

  function addBillRow(defaultBill=40, defaultBoys=1) {
    const row = document.createElement('div');
    row.className = 'row';
    const billSel = document.createElement('select');
    billSel.className = 'billNo';
    billSel.appendChild(buildOptions(0,250));
    billSel.value = defaultBill;
    const eq = document.createElement('span'); eq.textContent = ' = ';
    const boysSel = document.createElement('select');
    boysSel.className = 'boys';
    boysSel.appendChild(buildOptions(1,100));
    boysSel.value = defaultBoys;
    const boysText = document.createElement('span'); boysText.textContent = ' boys';
    const removeBtn = document.createElement('button');
    removeBtn.className='btn remove';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', ()=>{ row.remove(); updatePreview(); });
    [billSel, eq, boysSel, boysText, removeBtn].forEach(n => row.appendChild(n));
    [billSel, boysSel].forEach(el => el.addEventListener('input', updatePreview));
    billsContainer.appendChild(row);
    updatePreview();
  }

  function addSiteRow(defaultName='', defaultBoys=1) {
    const row = document.createElement('div'); row.className='row';
    const nameInput = document.createElement('input'); nameInput.type='text'; nameInput.placeholder='Site name';
    nameInput.value = defaultName;
    const eq = document.createElement('span'); eq.textContent = ' site cancel = ';
    const boysSel = document.createElement('select'); boysSel.appendChild(buildOptions(1,100)); boysSel.value = defaultBoys;
    const boysText = document.createElement('span'); boysText.textContent = ' boys';
    const removeBtn = document.createElement('button'); removeBtn.className='btn remove'; removeBtn.textContent='Remove';
    removeBtn.addEventListener('click', ()=>{ row.remove(); updatePreview(); });
    [nameInput, eq, boysSel, boysText, removeBtn].forEach(n => row.appendChild(n));
    [nameInput, boysSel].forEach(el => el.addEventListener('input', updatePreview));
    siteContainer.appendChild(row);
    updatePreview();
  }

  addBill.addEventListener('click', ()=> addBillRow());
  addSite.addEventListener('click', ()=> addSiteRow());

  // start with one bill row
  addBillRow(40,8);

  function pad2(n){ return String(n).padStart(2,'0'); }
  function buildMessage(){
    const dStr = dateInput.value ? ( () => {
      const d = new Date(dateInput.value);
      return `${pad2(d.getDate())}-${pad2(d.getMonth()+1)}-${d.getFullYear()}`;
    })() : 'Not selected';
    const lines = [];
    lines.push(`Date: ${dStr}`);
    // bills
    const rows = billsContainer.querySelectorAll('.row');
    rows.forEach(r => {
      const bill = r.querySelector('.billNo').value;
      const boys = r.querySelector('.boys').value;
      lines.push(`Bill no ${bill} = ${boys} boys`);
    });
    // site cancels
    const srows = siteContainer.querySelectorAll('.row');
    srows.forEach(r => {
      const name = r.querySelector('input[type="text"]').value.trim() || 'Unknown';
      const boys = r.querySelector('select').value;
      lines.push(`${name} site cancel = ${boys} boys`);
    });
    return lines.join('\n');
  }

  function updatePreview(){
    preview.value = buildMessage();
  }

  [dateInput, billsContainer, siteContainer].forEach(el => {
    el.addEventListener('input', updatePreview, true);
  });

  copyMsg.addEventListener('click', async ()=> {
    updatePreview();
    try {
      await navigator.clipboard.writeText(preview.value);
      showSuccessTick();
    } catch {
      preview.select();
      document.execCommand('copy');
      showSuccessTick();
    }
  });

  sendWA.addEventListener('click', ()=> {
    updatePreview();
    
    const boss = document.querySelector('input[name="boss"]:checked').value;

    // Fixed boss numbers (replace with your actual registered numbers)
    let bossNumber = '';
    if (boss === 'srihari') {
      bossNumber = '919898877719';  // Example: CH.SRIHARI's registered WhatsApp number
    } else if (boss === 'praveen') {
      bossNumber = '919999999999';  // Example: CH.PRAVEEN's registered WhatsApp number
    }

    const message = preview.value;
    const whatsappURL = `https://wa.me/${bossNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappURL, '_blank');
  });

  // initial preview
  updatePreview();
});
