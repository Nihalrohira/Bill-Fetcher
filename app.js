/**
 * Mahavitaran Bill Fetcher - Core Application Controller (Dynamic Date Refactor)
 * Handles light-mode state, dynamic year dropdown population (current to 10 years ago),
 * custom older year input toggle, present-year month filtering, BigInt calculation logic,
 * hidden redirects, and profiles CRUD.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Main Form Elements
  const consumerNumInput = document.getElementById('consumerNumber');
  const billingUnitInput = document.getElementById('billingUnit');
  const billYearSelect = document.getElementById('billYear');
  const customYearContainer = document.getElementById('customYearContainer');
  const customYearInput = document.getElementById('customYear');
  const billMonthSelect = document.getElementById('billMonth');
  const generateBtn = document.getElementById('generateBtn');
  const validationError = document.getElementById('validationError');

  // Hidden Block-Bypasser Redirection Anchor
  const hiddenRedirectLink = document.getElementById('hiddenRedirectLink');

  // Generated Output Elements
  const successCard = document.getElementById('successCard');
  const generatedUrlText = document.getElementById('generatedUrlText');
  const manualUrlLink = document.getElementById('manualUrlLink');

  // Save Connection Profile Panel Elements
  const saveProfileNameInput = document.getElementById('saveProfileName');
  const saveProfileBtn = document.getElementById('saveProfileBtn');
  const savedAccountsContainer = document.getElementById('savedAccountsList');
  const noAccountsPlaceholder = document.getElementById('noAccountsPlaceholder');
  const savedCountBadge = document.getElementById('savedCount');

  // Application State
  let savedProfiles = JSON.parse(localStorage.getItem('mahavitaran_saved_profiles')) || [];

  // --- Dynamic Year and Month Selection Logic ---
  const currentYear = new Date().getFullYear(); // Present year (e.g. 2026)
  const currentMonthIndex = new Date().getMonth(); // Present month index (0 for Jan, 4 for May)

  // Months dictionary mapping values to display labels
  const MONTHS = [
    { value: "01", label: "01 - January" },
    { value: "02", label: "02 - February" },
    { value: "03", label: "03 - March" },
    { value: "04", label: "04 - April" },
    { value: "05", label: "05 - May" },
    { value: "06", label: "06 - June" },
    { value: "07", label: "07 - July" },
    { value: "08", label: "08 - August" },
    { value: "09", label: "09 - September" },
    { value: "10", label: "10 - October" },
    { value: "11", label: "11 - November" },
    { value: "12", label: "12 - December" }
  ];

  // Initialize
  populateYearDropdown();
  populateMonthDropdown();
  renderSavedProfiles();

  // 1. Dynamically Populate Year Select (Current down to 10 years ago, no future, plus custom option)
  function populateYearDropdown() {
    billYearSelect.innerHTML = '<option value="" disabled selected>Choose Year</option>';
    
    // Count down from currentYear to currentYear - 10
    const startYear = currentYear;
    const endYear = currentYear - 10;
    
    for (let y = startYear; y >= endYear; y--) {
      const opt = document.createElement('option');
      opt.value = String(y);
      opt.textContent = String(y);
      billYearSelect.appendChild(opt);
    }
    
    // Final Older Year Option
    const optOlder = document.createElement('option');
    optOlder.value = "older";
    optOlder.textContent = "Enter Older Year...";
    billYearSelect.appendChild(optOlder);
  }

  // 2. Dynamically Filter/Populate Month Dropdown based on Year selection
  function populateMonthDropdown() {
    const yearVal = billYearSelect.value;
    let activeYear = null;

    if (yearVal === "older") {
      activeYear = parseInt(customYearInput.value, 10);
    } else if (yearVal) {
      activeYear = parseInt(yearVal, 10);
    }

    const previousMonthSelection = billMonthSelect.value;
    billMonthSelect.innerHTML = '<option value="" disabled selected>Choose Month</option>';

    // Condition A: Selected or Typed Year is exactly equal to the present year
    if (activeYear === currentYear) {
      // Only show up to the current present month
      for (let i = 0; i <= currentMonthIndex; i++) {
        const m = MONTHS[i];
        const opt = document.createElement('option');
        opt.value = m.value;
        opt.textContent = m.label;
        billMonthSelect.appendChild(opt);
      }
    } 
    // Condition B: Selected/typed Year is strictly less than present (or not yet entered)
    else {
      // Show all 12 months
      MONTHS.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.value;
        opt.textContent = m.label;
        billMonthSelect.appendChild(opt);
      });
    }

    // Restore previous selection if it is still valid in the new options list
    if (previousMonthSelection) {
      const isOptionAvailable = Array.from(billMonthSelect.options).some(opt => opt.value === previousMonthSelection);
      if (isOptionAvailable) {
        billMonthSelect.value = previousMonthSelection;
      }
    }
  }

  // --- Form Events & Logic ---

  // Strict Numeric Filtering
  function restrictToDigits(e, maxLen) {
    e.target.value = e.target.value.replace(/\D/g, '');
    if (e.target.value.length > maxLen) {
      e.target.value = e.target.value.slice(0, maxLen);
    }
  }

  consumerNumInput.addEventListener('input', (e) => restrictToDigits(e, 12));
  billingUnitInput.addEventListener('input', (e) => restrictToDigits(e, 4));

  // Year Selection Dropdown Listener
  billYearSelect.addEventListener('change', () => {
    if (billYearSelect.value === "older") {
      customYearContainer.classList.remove('hidden');
      customYearInput.value = '';
      customYearInput.focus();
    } else {
      customYearContainer.classList.add('hidden');
      customYearInput.value = '';
    }
    populateMonthDropdown();
  });

  // Custom Year Numeric input Listener
  customYearInput.addEventListener('input', (e) => {
    restrictToDigits(e, 4);
    populateMonthDropdown();
  });

  // Month select Change Listener
  billMonthSelect.addEventListener('change', () => {
    // Clear validation error if any values change
    validationError.classList.add('hidden');
  });

  // --- Main Button Behavior & Logic ---
  generateBtn.addEventListener('click', () => {
    const consumer = consumerNumInput.value;
    const bu = billingUnitInput.value;
    const month = billMonthSelect.value;
    const yearVal = billYearSelect.value;

    // Resolve Year (Select or Custom)
    let chosenYear = "";
    if (yearVal === "older") {
      chosenYear = customYearInput.value;
    } else if (yearVal) {
      chosenYear = yearVal;
    }

    // Validation Suite: Consumer (12 digits), BU (4 digits), Month picked, Year fully 4 digits
    const isConsumerValid = consumer.length === 12;
    const isBuValid = bu.length === 4;
    const isMonthValid = month !== '';
    const isYearValid = chosenYear.length === 4;

    const isValid = isConsumerValid && isBuValid && isMonthValid && isYearValid;

    if (!isValid) {
      validationError.classList.remove('hidden');
      successCard.classList.add('hidden');
      validationError.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    validationError.classList.add('hidden');

    // Extract last 2 digits of the chosen year
    const yearShort = chosenYear.slice(-2); // e.g. "2026" -> "26"
    const yymm = `${yearShort}${month}`; // e.g. "2605"

    // Concatenate (YYMM + BU + Consumer No)
    const concatenatedString = `${yymm}${bu}${consumer}`;

    try {
      // Secure conversion using JavaScript BigInt to prevent precision losses on 20 digits
      const hexCode = BigInt(concatenatedString).toString(16).toUpperCase();
      const finalUrl = `https://billpdf.mahadiscom.in/BD?k=${hexCode}`;

      // Update Screen Output Displays
      generatedUrlText.textContent = finalUrl;
      manualUrlLink.href = finalUrl;
      successCard.classList.remove('hidden');
      
      // Programmatic Pop-up Blocker Bypass (DOM Anchor trigger)
      hiddenRedirectLink.href = finalUrl;
      hiddenRedirectLink.click();

      successCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.error(err);
      validationError.textContent = "Calculation error. Please check your inputs.";
      validationError.classList.remove('hidden');
    }
  });

  // --- Save Profile Feature ---
  saveProfileBtn.addEventListener('click', () => {
    const labelName = saveProfileNameInput.value.trim();
    const consumer = consumerNumInput.value;
    const bu = billingUnitInput.value;
    const month = billMonthSelect.value;
    const yearVal = billYearSelect.value;

    let chosenYear = "";
    if (yearVal === "older") {
      chosenYear = customYearInput.value;
    } else if (yearVal) {
      chosenYear = yearVal;
    }

    // Check if label is empty
    if (!labelName) {
      saveProfileNameInput.focus();
      return;
    }

    // Save profile object
    const newProfile = {
      name: labelName,
      consumer: consumer,
      bu: bu,
      month: month,
      year: chosenYear
    };

    savedProfiles.push(newProfile);
    localStorage.setItem('mahavitaran_saved_profiles', JSON.stringify(savedProfiles));

    // Clear label input field
    saveProfileNameInput.value = '';

    // Re-render
    renderSavedProfiles();

    // 3-Second Temporary Button State Revert
    const originalText = "Save Profile";
    saveProfileBtn.innerText = "✅ Saved successfully!";
    saveProfileBtn.setAttribute('disabled', 'true');
    saveProfileBtn.classList.remove('bg-blue-50', 'text-blue-700', 'hover:bg-blue-100');
    saveProfileBtn.classList.add('bg-emerald-50', 'text-emerald-700', 'border-emerald-200');

    setTimeout(() => {
      saveProfileBtn.innerText = originalText;
      saveProfileBtn.removeAttribute('disabled');
      saveProfileBtn.classList.remove('bg-emerald-50', 'text-emerald-700', 'border-emerald-200');
      saveProfileBtn.classList.add('bg-blue-50', 'text-blue-700', 'hover:bg-blue-100');
    }, 3000);
  });

  // Render Saved Profiles list
  function renderSavedProfiles() {
    savedAccountsContainer.innerHTML = '';
    
    if (savedCountBadge) {
      savedCountBadge.textContent = savedProfiles.length;
    }

    if (savedProfiles.length === 0) {
      noAccountsPlaceholder.classList.remove('hidden');
      return;
    }

    noAccountsPlaceholder.classList.add('hidden');

    savedProfiles.forEach((profile, index) => {
      const item = document.createElement('div');
      item.className = 'profile-item group p-3.5 rounded-xl flex items-center justify-between cursor-pointer';
      
      item.innerHTML = `
        <div class="flex-1 min-w-0 pr-2">
          <div class="font-display font-bold text-gray-900 text-sm truncate flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0"></span>
            ${escapeHtml(profile.name)}
          </div>
          <div class="text-xs text-gray-500 mt-1 font-mono flex flex-wrap gap-x-3 gap-y-0.5">
            <span>BU: <strong class="text-gray-700">${escapeHtml(profile.bu || '—')}</strong></span>
            <span>No: <strong class="text-gray-700">${escapeHtml(profile.consumer || '—')}</strong></span>
            <span>Year: <strong class="text-gray-700">${escapeHtml(profile.year || '—')}</strong></span>
          </div>
        </div>
        <button class="delete-btn opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-600 hover:bg-gray-200 rounded-md transition-all duration-200" title="Delete Profile">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
        </button>
      `;

      item.addEventListener('click', (e) => {
        if (e.target.closest('.delete-btn')) {
          e.stopPropagation();
          deleteProfile(index);
          return;
        }
        prefillForm(profile);
      });

      savedAccountsContainer.appendChild(item);
    });
  }

  // Auto-populates either standard year dropdown or custom text year input on click
  function prefillForm(profile) {
    consumerNumInput.value = profile.consumer || '';
    billingUnitInput.value = profile.bu || '';
    
    const profileYear = profile.year || '';
    if (profileYear) {
      const yearStr = String(profileYear);
      const isOptionPresent = Array.from(billYearSelect.options).some(opt => opt.value === yearStr);
      
      if (isOptionPresent) {
        billYearSelect.value = yearStr;
        customYearContainer.classList.add('hidden');
        customYearInput.value = '';
      } else {
        billYearSelect.value = "older";
        customYearContainer.classList.remove('hidden');
        customYearInput.value = yearStr;
      }
    } else {
      billYearSelect.value = '';
      customYearContainer.classList.add('hidden');
      customYearInput.value = '';
    }

    // Update Month dropdown options based on Year first
    populateMonthDropdown();
    
    // Apply month selection
    billMonthSelect.value = profile.month || '';

    validationError.classList.add('hidden');
  }

  function deleteProfile(index) {
    savedProfiles.splice(index, 1);
    localStorage.setItem('mahavitaran_saved_profiles', JSON.stringify(savedProfiles));
    renderSavedProfiles();
  }

  // Escape HTML XSS Helper
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.innerText = str;
    return div.innerHTML;
  }
});
