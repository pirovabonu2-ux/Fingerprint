let apiUrl = localStorage.getItem('apiUrl') || 'http://localhost:5000';
let lastEventId = null;

const statTotal = document.getElementById('stat-total');
const statGranted = document.getElementById('stat-granted');
const statDenied = document.getElementById('stat-denied');
const latestEventDetails = document.getElementById('latest-event-details');
const logsTdata = document.getElementById('logs-tdata');
const manualRefreshBtn = document.getElementById('manual-refresh');
const setupModal = document.getElementById('setup-modal');
const apiUrlInput = document.getElementById('api-url-input');
const saveUrlBtn = document.getElementById('save-url-btn');

// Show modal if error occurs
function showSetupModal() {
    setupModal.style.display = 'flex';
    apiUrlInput.value = apiUrl;
}

saveUrlBtn.addEventListener('click', () => {
    apiUrl = apiUrlInput.value.trim();
    if(apiUrl.endsWith('/')) apiUrl = apiUrl.slice(0, -1);
    localStorage.setItem('apiUrl', apiUrl);
    setupModal.style.display = 'none';
    fetchData();
});

function formatTime(dateString) {
    const d = new Date(dateString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function isToday(dateString) {
    const d = new Date(dateString);
    const today = new Date();
    return d.getDate() === today.getDate() &&
           d.getMonth() === today.getMonth() &&
           d.getFullYear() === today.getFullYear();
}

async function fetchData() {
    try {
        const res = await fetch(`${apiUrl}/api/attendance`);
        if (!res.ok) throw new Error('Network response was not ok');
        const logs = await res.json();
        
        setupModal.style.display = 'none';
        
        updateDashboard(logs);
    } catch (err) {
        console.error('Fetch error:', err);
        // Only show modal if we have never loaded data
        if(logsTdata.children.length === 0) {
            showSetupModal();
        }
    }
}

function updateDashboard(logs) {
    let todayScans = 0;
    let grantedScans = 0;
    let deniedScans = 0;
    
    logsTdata.innerHTML = '';
    
    logs.forEach((log, index) => {
        // Calculate stats for today
        if (isToday(log.created_at)) {
            todayScans++;
            if (log.status === 'GRANTED') grantedScans++;
            else deniedScans++;
        }
        
        // Populate table
        const tr = document.createElement('tr');
        const nameDisplay = log.status === 'GRANTED' ? (log.full_name || 'Unknown') : 'Unknown';
        
        tr.innerHTML = `
            <td>${formatTime(log.created_at)}</td>
            <td style="font-weight:500;">${nameDisplay}</td>
            <td><code>${log.finger_id}</code></td>
            <td style="color:var(--text-secondary);">${log.device_name}</td>
            <td><span class="badge ${log.status.toLowerCase()}">${log.status}</span></td>
        `;
        logsTdata.appendChild(tr);
        
        // Update latest event if it's the newest log
        if (index === 0 && log.id !== lastEventId) {
            lastEventId = log.id;
            updateLatestEvent(log);
        }
    });
    
    // Animate numbers
    animateValue(statTotal, parseInt(statTotal.innerText), todayScans, 500);
    animateValue(statGranted, parseInt(statGranted.innerText), grantedScans, 500);
    animateValue(statDenied, parseInt(statDenied.innerText), deniedScans, 500);
}

function updateLatestEvent(log) {
    latestEventDetails.classList.remove('event-success', 'event-danger');
    
    // Tiny animation tick
    latestEventDetails.style.opacity = 0;
    
    setTimeout(() => {
        if (log.status === 'GRANTED') {
            latestEventDetails.innerText = `${log.full_name} scanned fingerprint`;
            latestEventDetails.classList.add('event-success');
        } else {
            latestEventDetails.innerText = `Unknown fingerprint detected!`;
            latestEventDetails.classList.add('event-danger');
        }
        latestEventDetails.style.opacity = 1;
    }, 200);
}

function animateValue(obj, start, end, duration) {
    if (start === end) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

manualRefreshBtn.addEventListener('click', () => {
    // Add rotate animation to icon
    const svg = manualRefreshBtn.querySelector('svg');
    svg.style.transition = 'transform 0.5s ease';
    svg.style.transform = `rotate(360deg)`;
    setTimeout(() => { svg.style.transition = 'none'; svg.style.transform = 'rotate(0deg)'; }, 500);
    
    fetchData();
});

// Initial fetch
fetchData();

// Set interval for auto-refresh
setInterval(fetchData, 2000);
