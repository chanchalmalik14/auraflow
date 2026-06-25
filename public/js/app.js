document.addEventListener('DOMContentLoaded', () => {
  const leadForm = document.getElementById('leadForm');
  const submitBtn = document.getElementById('submitBtn');
  const leadFormView = document.getElementById('leadFormView');
  const successView = document.getElementById('successView');
  const resetFormBtn = document.getElementById('resetFormBtn');
  const toastContainer = document.getElementById('toastContainer');
  
  // Success page variables
  const successName = document.getElementById('successName');
  const successEmail = document.getElementById('successEmail');
  const successDelivery = document.getElementById('successDelivery');

  // Simple toast function
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-info-circle';
    if (type === 'success') iconClass = 'fa-check-circle';
    if (type === 'danger') iconClass = 'fa-exclamation-circle';
    
    toast.innerHTML = `
      <i class="fa-solid ${iconClass}"></i>
      <span>${message}</span>
    `;
    
    toastContainer.appendChild(toast);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // Basic email validation regex
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Handle Form Submission
  leadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Inputs
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const company = document.getElementById('company').value.trim();
    const requirement = document.getElementById('requirement').value.trim();
    
    // Validation
    if (!fullName) {
      return showToast('Full Name is required.', 'danger');
    }
    if (!email || !isValidEmail(email)) {
      return showToast('Please enter a valid email address.', 'danger');
    }
    if (!phone) {
      return showToast('Phone Number is required.', 'danger');
    }
    if (!requirement) {
      return showToast('Please write your project requirements.', 'danger');
    }
    
    // Disable button, show loading
    submitBtn.disabled = true;
    const originalContent = submitBtn.innerHTML;
    submitBtn.innerHTML = `<span>Submitting...</span> <div class="spinner"></div>`;
    
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: fullName,
          email,
          phone,
          company,
          requirement
        })
      });
      
      const result = await response.json();
      
      if (response.ok) {
        // Show success screen
        successName.textContent = fullName;
        successEmail.textContent = email;
        successDelivery.innerHTML = `<i class="fa-solid fa-circle-nodes"></i> ${result.emailStatus || 'Active'}`;
        
        leadFormView.style.display = 'none';
        successView.style.display = 'block';
        showToast('Lead submitted successfully!', 'success');
      } else {
        showToast(result.error || 'Something went wrong.', 'danger');
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalContent;
      }
    } catch (error) {
      console.error('Error submitting lead:', error);
      showToast('Connection failed. Is the server running?', 'danger');
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalContent;
    }
  });

  // Handle Form Reset
  resetFormBtn.addEventListener('click', () => {
    leadForm.reset();
    leadFormView.style.display = 'block';
    successView.style.display = 'none';
    submitBtn.disabled = false;
    submitBtn.innerHTML = `<span>Submit Request</span> <i class="fa-solid fa-paper-plane"></i>`;
  });
});
