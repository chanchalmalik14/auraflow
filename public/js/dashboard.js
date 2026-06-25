let currentTab = 'analytics';
let allLeads = [];
let allEmails = [];
let selectedEmailId = null;

document.addEventListener('DOMContentLoaded', () => {
  // Theme Toggle Logic
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  
  // Set initial theme
  if (localStorage.getItem('theme') === 'light') {
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
    themeIcon.className = 'fa-solid fa-moon';
  }

  themeToggle.addEventListener('click', () => {
    if (document.body.classList.contains('dark-theme')) {
      document.body.classList.remove('dark-theme');
      document.body.classList.add('light-theme');
      themeIcon.className = 'fa-solid fa-moon';
      localStorage.setItem('theme', 'light');
      showToast('Theme set to Light Mode', 'info');
    } else {
      document.body.classList.remove('light-theme');
      document.body.classList.add('dark-theme');
      themeIcon.className = 'fa-solid fa-sun';
      localStorage.setItem('theme', 'dark');
      showToast('Theme set to Dark Mode', 'info');
    }
  });

  // Load initial dashboard details
  refreshAll();
});

// Toast message helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let iconClass = 'fa-info-circle';
  if (type === 'success') iconClass = 'fa-check-circle';
  if (type === 'danger') iconClass = 'fa-exclamation-circle';
  
  toast.innerHTML = `
    <i class="fa-solid ${iconClass}"></i>
    <span>${message}</span>
  `;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4500);
}

// Switch dashboard navigation tabs
function switchTab(tabName) {
  currentTab = tabName;
  
  // Update nav buttons active classes
  document.querySelectorAll('.nav-link').forEach(btn => {
    btn.classList.remove('active');
  });
  const activeBtn = document.getElementById(`tab-btn-${tabName}`);
  if (activeBtn) activeBtn.classList.add('active');
  
  // Toggle visibility of views
  document.querySelectorAll('.tab-view').forEach(view => {
    view.classList.remove('active');
  });
  const activeView = document.getElementById(`tab-${tabName}`);
  if (activeView) activeView.classList.add('active');
  
  // Configure heading and visibility of metric grid
  const viewTitle = document.getElementById('view-title');
  const viewSubtitle = document.getElementById('view-subtitle');
  const statsGrid = document.getElementById('statsGrid');
  
  if (tabName === 'analytics') {
    viewTitle.textContent = 'Command Center';
    viewSubtitle.textContent = 'Real-time automation analytics and email tracking dashboard.';
    statsGrid.style.display = 'grid';
  } else if (tabName === 'leads') {
    viewTitle.textContent = 'Leads Directory';
    viewSubtitle.textContent = 'Browse, filter, and monitor lead pipeline engagement statuses.';
    statsGrid.style.display = 'grid';
  } else if (tabName === 'inbox') {
    viewTitle.textContent = 'Virtual Inbox';
    viewSubtitle.textContent = 'Developer sandboxed inbox simulating outgoing emails for quick validation.';
    statsGrid.style.display = 'none'; // Hide metrics in inbox panel for cleaner split-screen
  }
  
  // Trigger update
  refreshAll();
}

// Fetch all metrics and populate views
async function refreshAll() {
  const refreshBtn = document.getElementById('refreshBtn');
  const originalHtml = refreshBtn.innerHTML;
  refreshBtn.disabled = true;
  refreshBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Loading`;
  
  try {
    await Promise.all([
      fetchAnalytics(),
      fetchLeads(),
      fetchEmails()
    ]);
  } catch (error) {
    console.error('Error refreshing metrics:', error);
    showToast('Failed to load live metrics from backend.', 'danger');
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.innerHTML = originalHtml;
  }
}

// Fetch general stats numbers
async function fetchAnalytics() {
  const res = await fetch('/api/analytics');
  if (!res.ok) throw new Error('Analytics failed');
  const data = await res.json();
  
  // Set UI elements
  document.getElementById('stat-leads').textContent = data.totalLeads;
  document.getElementById('stat-sent').textContent = data.emailsSent;
  document.getElementById('stat-opened').textContent = data.emailsOpened;
  document.getElementById('stat-clicked').textContent = data.linksClicked;
  
  document.getElementById('stat-open-rate').textContent = `${data.openRate}%`;
  document.getElementById('open-progress').style.width = `${data.openRate}%`;
  
  document.getElementById('stat-click-rate').textContent = `${data.clickRate}%`;
  document.getElementById('click-progress').style.width = `${data.clickRate}%`;
}

// Fetch and render Leads directory
async function fetchLeads() {
  const res = await fetch('/api/leads');
  if (!res.ok) throw new Error('Leads fetch failed');
  allLeads = await res.json();
  
  // We need to fetch email statuses to know their delivery state (sent, opened, clicked)
  const emailRes = await fetch('/api/emails');
  const emails = emailRes.ok ? await emailRes.json() : [];
  
  filterLeadsTable(emails);
  updateActivityFeed(emails);
}

// Filter leads table based on search input
function filterLeadsTable(emailsList) {
  const tableBody = document.getElementById('leadsTableBody');
  const searchQuery = document.getElementById('tableSearch').value.toLowerCase();
  
  const emails = emailsList || allEmails;
  
  const filtered = allLeads.filter(lead => {
    return (
      lead.name.toLowerCase().includes(searchQuery) ||
      lead.email.toLowerCase().includes(searchQuery) ||
      lead.company.toLowerCase().includes(searchQuery) ||
      lead.requirement.toLowerCase().includes(searchQuery)
    );
  });
  
  document.getElementById('leadsTableCount').textContent = `Showing ${filtered.length} of ${allLeads.length} leads`;
  
  if (filtered.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: var(--text-muted); padding: 40px;">
          No matching leads found.
        </td>
      </tr>
    `;
    return;
  }
  
  tableBody.innerHTML = filtered.map(lead => {
    // Find matching email status
    const matchingEmail = emails.find(e => e.leadId === lead.id);
    let statusBadge = '<span class="badge badge-sent">Sent</span>';
    
    if (matchingEmail) {
      if (matchingEmail.clicks > 0) {
        statusBadge = `<span class="badge badge-clicked" title="Clicked ${matchingEmail.clicks} times">Clicked (${matchingEmail.clicks})</span>`;
      } else if (matchingEmail.opened) {
        statusBadge = '<span class="badge badge-opened">Opened</span>';
      }
    }
    
    const formattedDate = new Date(lead.createdAt).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    return `
      <tr>
        <td>
          <div class="lead-name-cell">${escapeHtml(lead.name)}</div>
          <div class="lead-email-cell">
            <i class="fa-regular fa-envelope"></i> ${escapeHtml(lead.email)} &bull; <i class="fa-solid fa-phone" style="font-size: 11px;"></i> ${escapeHtml(lead.phone)}
          </div>
        </td>
        <td>
          <div style="font-weight: 500; color: var(--text-primary);">${escapeHtml(lead.company) || '<em style="color:var(--text-muted)">None</em>'}</div>
        </td>
        <td>
          <div style="max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${escapeHtml(lead.requirement)}">
            ${escapeHtml(lead.requirement)}
          </div>
        </td>
        <td>${statusBadge}</td>
        <td>
          <div style="font-size: 13px;">${formattedDate}</div>
        </td>
      </tr>
    `;
  }).join('');
}

// Fetch and render email lists in Outbox Virtual Inbox
async function fetchEmails() {
  const res = await fetch('/api/emails');
  if (!res.ok) throw new Error('Emails fetch failed');
  allEmails = await res.json();
  
  // Set inbox counter
  const badge = document.getElementById('inbox-badge');
  if (allEmails.length > 0) {
    badge.textContent = allEmails.length;
    badge.style.display = 'inline-block';
  } else {
    badge.style.display = 'none';
  }
  
  renderEmailList();
}

// Render the scrolling outbox list
function renderEmailList() {
  const listBody = document.getElementById('emailListBody');
  
  if (allEmails.length === 0) {
    listBody.innerHTML = `
      <div style="text-align: center; color: var(--text-muted); padding: 40px;">
        <i class="fa-solid fa-inbox" style="font-size: 24px; margin-bottom: 12px; display:block;"></i>
        No emails sent yet
      </div>
    `;
    return;
  }
  
  listBody.innerHTML = allEmails.map(email => {
    const formattedDate = new Date(email.sentAt).toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit'
    });
    
    const activeClass = selectedEmailId === email.id ? 'active' : '';
    
    // Status markers
    let statusText = '';
    if (email.clicks > 0) {
      statusText = '<span style="color: var(--success); font-size: 11px;"><i class="fa-solid fa-mouse-pointer"></i> Clicked</span>';
    } else if (email.opened) {
      statusText = '<span style="color: var(--warning); font-size: 11px;"><i class="fa-solid fa-envelope-open"></i> Opened</span>';
    } else {
      statusText = '<span style="color: var(--text-muted); font-size: 11px;"><i class="fa-solid fa-paper-plane"></i> Sent</span>';
    }
    
    return `
      <div class="email-item ${activeClass}" onclick="selectEmail('${email.id}')">
        <div class="email-meta">
          <span>To: ${escapeHtml(email.recipient)}</span>
          <span>${formattedDate}</span>
        </div>
        <div class="email-sender">${escapeHtml(email.subject)}</div>
        <div class="email-badge-row">
          ${statusText}
        </div>
      </div>
    `;
  }).join('');
  
  // Re-render selected email if it's currently open
  if (selectedEmailId) {
    const email = allEmails.find(e => e.id === selectedEmailId);
    if (email) {
      renderEmailPreview(email);
    }
  }
}

// Select an email and load it into preview iframe
function selectEmail(id) {
  selectedEmailId = id;
  
  // Update list styling immediately
  document.querySelectorAll('.email-item').forEach(el => el.classList.remove('active'));
  
  // Find email
  const email = allEmails.find(e => e.id === id);
  if (email) {
    renderEmailPreview(email);
    renderEmailList(); // Re-render list to show active item border
    
    // Auto trigger metric reload in 1.5 seconds to capture the tracking pixel execution
    setTimeout(() => {
      fetchAnalytics();
      fetchLeads();
    }, 1500);
  }
}

// Render selected email headers and payload
function renderEmailPreview(email) {
  const previewPanel = document.getElementById('emailPreviewPanel');
  
  const formattedDate = new Date(email.sentAt).toLocaleString();
  
  let trackingStatus = '';
  if (email.opened) {
    trackingStatus += `<span class="badge badge-opened" style="margin-right:8px;">Opened At: ${new Date(email.openedAt).toLocaleTimeString()}</span>`;
  }
  if (email.clicks > 0) {
    trackingStatus += `<span class="badge badge-clicked">Clicked Link At: ${new Date(email.clickedAt).toLocaleTimeString()}</span>`;
  }
  
  previewPanel.innerHTML = `
    <div class="preview-header">
      <div>
        <h2 class="preview-subject">${escapeHtml(email.subject)}</h2>
        <div class="preview-from">From: <span>AuraFlow AI Automation</span></div>
        <div class="preview-to">To: ${escapeHtml(email.recipient)} &bull; ${formattedDate}</div>
      </div>
      <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
        ${trackingStatus || '<span class="badge badge-sent">Simulating delivery status</span>'}
      </div>
    </div>
    
    <div class="preview-body-container" id="previewBodyContainer">
      <!-- Iframe will be injected here -->
    </div>
  `;
  
  // Inject sandboxed iframe
  const previewContainer = document.getElementById('previewBodyContainer');
  const iframe = document.createElement('iframe');
  iframe.className = 'email-iframe';
  
  previewContainer.appendChild(iframe);
  
  // Write contents to iframe doc, prompting browser request to the image tracking pixel
  const doc = iframe.contentWindow || iframe.contentDocument.document || iframe.contentDocument;
  doc.document.open();
  doc.document.write(email.body);
  doc.document.close();
}

// Generate the timelines log from lead and email states
function updateActivityFeed(emails) {
  const feed = document.getElementById('activityFeed');
  const events = [];
  
  allLeads.forEach(lead => {
    // Lead Submission Event
    events.push({
      type: 'lead',
      title: 'New Lead Captured',
      desc: `${lead.name} (${lead.company || 'Personal'}) submitted requirement.`,
      timestamp: new Date(lead.createdAt),
      icon: '<i class="fa-solid fa-user-plus" style="color: var(--primary)"></i>'
    });
    
    // Find matching email
    const email = emails.find(e => e.leadId === lead.id);
    if (email) {
      // Email Sent Event
      events.push({
        type: 'sent',
        title: 'Outbound Email Sent',
        desc: `Dynamic proposal email dispatched to ${email.recipient}.`,
        timestamp: new Date(email.sentAt),
        icon: '<i class="fa-solid fa-paper-plane" style="color: var(--text-muted)"></i>'
      });
      
      // Email Opened Event
      if (email.opened) {
        events.push({
          type: 'open',
          title: 'Email Opened',
          desc: `Lead ${lead.name} opened the tracking email.`,
          timestamp: new Date(email.openedAt),
          icon: '<i class="fa-solid fa-envelope-open" style="color: var(--warning)"></i>'
        });
      }
      
      // Link Clicked Event
      if (email.clicks > 0) {
        events.push({
          type: 'click',
          title: 'Link URL Clicked',
          desc: `Lead ${lead.name} clicked target demo URL (${email.clicks} total hits).`,
          timestamp: new Date(email.clickedAt),
          icon: '<i class="fa-solid fa-mouse-pointer" style="color: var(--success)"></i>'
        });
      }
    }
  });
  
  // Sort events by timestamp descending
  events.sort((a, b) => b.timestamp - a.timestamp);
  
  // Limit to latest 8 events
  const latestEvents = events.slice(0, 8);
  
  if (latestEvents.length === 0) {
    feed.innerHTML = `
      <li class="no-email-selected" style="padding: 20px 0;">
        <div style="font-size: 30px; margin-bottom: 12px; color: var(--text-muted);"><i class="fa-solid fa-bolt"></i></div>
        <div>No system actions logged. Form submits trigger logs instantly.</div>
      </li>
    `;
    return;
  }
  
  feed.innerHTML = latestEvents.map(ev => {
    const timeString = formatTimeAgo(ev.timestamp);
    return `
      <li class="activity-item">
        <div class="activity-icon">${ev.icon}</div>
        <div class="activity-content">
          <div class="activity-title">${ev.title}</div>
          <div class="activity-desc">${ev.desc}</div>
        </div>
        <div class="activity-time">${timeString}</div>
      </li>
    `;
  }).join('');
}

// Helpers
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  if (seconds < 5) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
