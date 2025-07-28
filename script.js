const addEntryBtn = document.getElementById('add-entry-btn');
const entryFormSection = document.getElementById('entry-form-section');
const entryForm = document.getElementById('entry-form');
const entriesDisplay = document.getElementById('entries-display');
const totalTimeDisplay = document.getElementById('total-time');

let editingEntryId = null;

let currentView = 'week';

let entries = JSON.parse(localStorage.getItem('codingEntries')) || [];

//show/hide form
addEntryBtn.addEventListener('click', () => {
    entryFormSection.classList.toggle('hidden');
})

// Keep track of the current displayed week (start on current week)
let currentWeekStart = getStartOfWeek(new Date());

function startEditEntry(id) {
  const entry = entries.find(e => e.id === id);
  if (!entry) return;

  // Fill form inputs with entry data
  document.getElementById('date').value = entry.date;
  document.getElementById('hours').value = entry.hours;
  document.getElementById('minutes').value = entry.minutes;
  document.getElementById('title').value = entry.title;
  document.getElementById('notes').value = entry.notes;

  // Set satisfaction radio button
  document.querySelectorAll('input[name="satisfaction"]').forEach(radio => {
    radio.checked = (radio.value === entry.satisfaction);
  });

  // Set celebration toggle
  const celebrateBtn = document.getElementById('celebrate-btn');
  if (entry.celebration) {
    celebrateBtn.classList.add('active');
  } else {
    celebrateBtn.classList.remove('active');
  }

  // Show the form
  entryFormSection.classList.remove('hidden');

  // Set editing id
  editingEntryId = id;

  // Change submit button text to "Update Entry"
  document.getElementById('save-entry-btn').textContent = "Update Entry";
}


function getStartOfWeek(date) {
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  const start = new Date(date.setDate(diff));
  start.setHours(0, 0, 0, 0);
  return start;
}

function getEarliestWeekStart() {
  const earliestDate = getEarliestEntryDate();
  return earliestDate ? getStartOfWeek(earliestDate) : null;
}

let chart = null;

function groupEntriesByDate(entries, view, weekStart = null) {
  const grouped = {};
  const now = new Date();

  const referenceDate = weekStart || now;


  entries.forEach(entry => {
    const entryDate = new Date(entry.date);
    let key;

    if (view === 'week') {
      const startOfWeek = new Date(referenceDate);
      startOfWeek.setHours(0, 0, 0, 0);
      // Make sure it's Sunday:
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(endOfWeek.getDate() + 6);

      if (entryDate >= startOfWeek && entryDate <= endOfWeek) {
        key = entryDate.toLocaleDateString(undefined, { weekday: 'short' }); // "Sun", "Mon", etc.
      }
    } 
    // ... keep month/year logic unchanged ...
    else if (view === 'month') {
      if (entryDate.getMonth() === referenceDate.getMonth() && entryDate.getFullYear() === referenceDate.getFullYear())
 {
        key = entryDate.getDate(); // Day of the month
      }
    } else if (view === 'year') {
      if (entryDate.getFullYear() === now.getFullYear()) {
        key = entryDate.toLocaleDateString(undefined, { month: 'short' }); // "Jan", "Feb", etc.
      }
    }

    if (key) {
      grouped[key] = (grouped[key] || 0) + (entry.hours + entry.minutes / 60);
    }
  });

  return grouped;
}


function renderGraph(view = 'week', referenceDate = null) {
  const labelEl = document.getElementById('graph-period-label');
  let groupedData;

  // Use provided referenceDate or default to currentWeekStart
  const baseDate = referenceDate || currentWeekStart;

  if (view === 'week') {
    const startOfWeek = getStartOfWeek(baseDate);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);

    labelEl.textContent = `${startOfWeek.toLocaleDateString()} – ${endOfWeek.toLocaleDateString()}`;
    groupedData = groupEntriesByDate(entries, view, startOfWeek);

  } else if (view === 'month') {
    const currentMonth = new Date(baseDate);
    labelEl.textContent = currentMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    groupedData = groupEntriesByDate(entries, view, currentMonth);

  } else if (view === 'year') {
    const currentYear = new Date(baseDate);
    labelEl.textContent = currentYear.getFullYear();
    groupedData = groupEntriesByDate(entries, view, currentYear);
  }

  // Moved inside the function:
  const labels = Object.keys(groupedData);
  const data = Object.values(groupedData);

  const config = {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Hours Coding',
        data: data,
        backgroundColor: '#4CAF50'
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Hours'
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            label: context => `${context.dataset.label}: ${context.raw.toFixed(2)}h`
          }
        }
      }
    }
  };

  if (chart) {
    chart.destroy();
  }

  const ctx = document.getElementById('time-graph').getContext('2d');
  chart = new Chart(ctx, config);

  if (view === 'week') {
    currentWeekStart = getStartOfWeek(baseDate);
    updatePrevWeekButton();
    updateNextWeekButton();
  } else if (view === 'month') {
    currentMonthDate = new Date(baseDate);
    updatePrevMonthButton();
    updateNextMonthButton();
  } else if (view === 'year') {
    currentYearDate = new Date(baseDate);
    updatePrevYearButton();
    updateNextYearButton();
  }
}


document.querySelectorAll('.graph-view-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentView = btn.getAttribute('data-view');

    if (currentView === 'month') {
      renderGraph('month', currentMonthDate);
      updateNextMonthButton();
    } else if (currentView === 'week') {
      renderGraph('week', currentWeekStart);
      updateNextWeekButton(); 
    } else {
      renderGraph('year', currentWeekStart);
    }

    toggleGraphNavButtons(currentView);
  });
});




function toggleGraphNavButtons(view) {
  const weekBtns = document.getElementById('week-buttons');
  const monthBtns = document.getElementById('month-buttons');

  weekBtns.style.display = view === 'week' ? 'block' : 'none';
  monthBtns.style.display = view === 'month' ? 'block' : 'none';
}


document.getElementById('prev-week-btn').addEventListener('click', () => {
  if (currentView === 'week') {
    currentWeekStart.setDate(currentWeekStart.getDate() - 7);
    renderGraph('week', currentWeekStart);
    updatePrevWeekButton();
    updateNextWeekButton();
  } else if (currentView === 'month') {
    currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);
    renderGraph('month', currentMonthDate);
    updatePrevMonthButton();
    updateNextMonthButton();
  }
});

document.getElementById('next-week-btn').addEventListener('click', () => {
  if (currentView === 'week') {
    const nextWeek = new Date(currentWeekStart);
    nextWeek.setDate(nextWeek.getDate() + 7);
    if (nextWeek <= getStartOfWeek(new Date())) {
      currentWeekStart = nextWeek;
      renderGraph('week', currentWeekStart);
      updateNextWeekButton();
    }
  } else if (currentView === 'month') {
    const today = new Date();
    const nextMonth = new Date(currentMonthDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    if (
      nextMonth.getFullYear() < today.getFullYear() ||
      (nextMonth.getFullYear() === today.getFullYear() &&
        nextMonth.getMonth() <= today.getMonth())
    ) {
      currentMonthDate = nextMonth;
      renderGraph('month', currentMonthDate);
    }
  }
});

function getEarliestEntryDate() {
  if (entries.length === 0) return null;

  const earliest = entries.reduce((earliestSoFar, entry) => {
    const entryDate = new Date(entry.date);
    return entryDate < earliestSoFar ? entryDate : earliestSoFar;
  }, new Date(entries[0].date));

  // Normalize to first of month
  earliest.setDate(1);
  earliest.setHours(0, 0, 0, 0);
  return earliest;
}



function updatePrevWeekButton() {
  const prevWeekBtn = document.getElementById('prev-week-btn');
  const earliestWeek = getEarliestWeekStart();

  if (!earliestWeek) {
    prevWeekBtn.disabled = true;
    return;
  }

  const currentViewingWeek = getStartOfWeek(currentWeekStart);

  if (currentViewingWeek <= earliestWeek) {
    prevWeekBtn.disabled = true;
  } else {
    prevWeekBtn.disabled = false;
  }
}

function updatePrevMonthButton() {
  const prevMonthBtn = document.getElementById('prev-month-btn');
  const earliest = getEarliestEntryDate();
  if (!earliest) {
    prevMonthBtn.disabled = true;
    return;
  }

  const current = new Date(currentMonthDate);
  current.setDate(1);
  current.setHours(0, 0, 0, 0);

  if (current <= earliest) {
    prevMonthBtn.disabled = true;
  } else {
    prevMonthBtn.disabled = false;
  }
}

  function updateNextWeekButton() {
  const nextWeekBtn = document.getElementById('next-week-btn');
  const today = getStartOfWeek(new Date());
  const currentViewingWeek = getStartOfWeek(currentWeekStart);

  nextWeekBtn.disabled = currentViewingWeek.getTime() === today.getTime();
}


updateNextWeekButton();

let currentMonthDate = new Date();

function updateNextMonthButton() {
  const nextMonthBtn = document.getElementById('next-month-btn');
  const today = new Date();

  // Disable if viewing month and year matches current month and year
  if (
    currentMonthDate.getFullYear() === today.getFullYear() &&
    currentMonthDate.getMonth() === today.getMonth()
  ) {
    nextMonthBtn.disabled = true;
  } else {
    nextMonthBtn.disabled = false;
  }
}



document.getElementById('prev-month-btn').addEventListener('click', () => {
  currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);
  renderGraph('month', currentMonthDate);
  updatePrevMonthButton();
  updateNextMonthButton();
});

document.getElementById('next-month-btn').addEventListener('click', () => {
  const today = new Date();
  const nextMonth = new Date(currentMonthDate);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  if (
    nextMonth.getFullYear() < today.getFullYear() ||
    (nextMonth.getFullYear() === today.getFullYear() &&
     nextMonth.getMonth() <= today.getMonth())
  ) {
    currentMonthDate = nextMonth;
    renderGraph('month', currentMonthDate);
    updatePrevMonthButton();
    updateNextMonthButton();
  }
});

updateNextMonthButton();




// Handle form submission
entryForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const moodInput = document.querySelector('input[name="satisfaction"]:checked');
  const mood = moodInput ? moodInput.value : null;

  const celebrationActive = document.getElementById('celebrate-btn').classList.contains('active');

  if (editingEntryId !== null) {
    // Update existing entry
    const index = entries.findIndex(e => e.id === editingEntryId);
    if (index !== -1) {
      entries[index] = {
        id: editingEntryId,
        date: document.getElementById('date').value,
        hours: parseInt(document.getElementById('hours').value) || 0,
        minutes: parseInt(document.getElementById('minutes').value) || 0,
        title: document.getElementById('title').value,
        notes: document.getElementById('notes').value,
        satisfaction: mood,
        celebration: celebrationActive
      };
    }
  } else {
    // Add new entry
    const entry = {
      id: Date.now(),
      date: document.getElementById('date').value,
      hours: parseInt(document.getElementById('hours').value) || 0,
      minutes: parseInt(document.getElementById('minutes').value) || 0,
      title: document.getElementById('title').value,
      notes: document.getElementById('notes').value,
      satisfaction: mood,
      celebration: celebrationActive
    };
    entries.unshift(entry);
  }

  localStorage.setItem('codingEntries', JSON.stringify(entries));

  entryForm.reset();
  entryFormSection.classList.add('hidden');
  editingEntryId = null;
  document.getElementById('save-entry-btn').textContent = "Submit Entry";
  document.querySelectorAll('input[name="satisfaction"]').forEach(r => r.checked = false);
  document.getElementById('celebrate-btn').classList.remove('active');

  displayEntries();
  updateTotalTime();
  currentWeekStart = getStartOfWeek(new Date());
  renderGraph('week');

  updateNextWeekButton();
  updateNextMonthButton();

  toggleGraphNavButtons('week');
});

let entryDisplayLimit = 5;

function displayEntries() {
  const display = document.getElementById('entries-display');
  display.innerHTML = '';

  const visibleEntries = entries.slice(0, entryDisplayLimit);

  visibleEntries.forEach(entry => {
    const entryDiv = document.createElement('div');
    entryDiv.className = 'entry';
    const moodIcons = {
  happy: 'images/happy.png',
  neutral: 'images/neutral.png',
  sad: 'images/sad.png'
};

let moodHTML = '';
if (entry.satisfaction && moodIcons[entry.satisfaction]) {
  moodHTML = `<img src="${moodIcons[entry.satisfaction]}" alt="${entry.satisfaction}" class="mood-icon">`;
}

let celebrationHTML = '';
if (entry.celebration) {
  celebrationHTML = `<img src="images/celebrate.png" alt="Celebration" class="celebrate-icon">`;
}

entryDiv.innerHTML = `
      <h3>${entry.title}</h3>
      <p><strong>Date:</strong> ${entry.date}</p>
      <p><strong>Time:</strong> ${entry.hours}h ${entry.minutes}m</p>
      <p><strong>Satisfaction:</strong> ${moodHTML || '—'}</p>
      ${celebrationHTML ? `<p><strong>Celebrated:</strong> ${celebrationHTML}</p>` : ''}
      <p>${entry.notes}</p>
      <div class="entry-buttons">
      <button class="edit-btn" data-id="${entry.id}">Edit</button>
      <button class="delete-btn" data-id="${entry.id}">Delete</button>
      </div>
    `;

    display.appendChild(entryDiv);
  });

  document.querySelectorAll('.delete-btn').forEach(button => {
    button.addEventListener('click', (e) => {
      const id = parseInt(e.target.getAttribute('data-id'));
      deleteEntry(id);
    });
  });

  // Add event listeners to Edit buttons
  document.getElementById('entries-display').addEventListener('click', function (e) {
  if (e.target.classList.contains('edit-btn')) {
    const id = parseInt(e.target.getAttribute('data-id'));
    startEditEntry(id);
  }
});


  // Toggle buttons based on limits
  const expandBtn = document.getElementById('expand-entries-btn');
  const collapseBtn = document.getElementById('collapse-entries-btn');
  if (entries.length > entryDisplayLimit) {
    expandBtn.classList.remove('hidden');
  } else {
    expandBtn.classList.add('hidden');
  }

  if (entryDisplayLimit > 5) {
    collapseBtn.classList.remove('hidden');
  } else {
    collapseBtn.classList.add('hidden');
  }
}

// Expand/collapse handlers
document.getElementById('expand-entries-btn').addEventListener('click', () => {
  entryDisplayLimit += 5;
  displayEntries();
});

document.getElementById('collapse-entries-btn').addEventListener('click', () => {
  entryDisplayLimit = 5;
  displayEntries();
});


function getEmoji(status) {
  return status === 'happy' ? '😀' : status === 'neutral' ? '😐' : '😞';
}

const celebrateBtn = document.getElementById('celebrate-btn');
celebrateBtn.addEventListener('click', () => {
  celebrateBtn.classList.toggle('active');
});

function deleteEntry(id) {
  if (!confirm('Are you sure you want to delete this entry?')) return;
  entries = entries.filter(e => e.id !== id);
  localStorage.setItem('codingEntries', JSON.stringify(entries));
  displayEntries();
  updateTotalTime();
  renderGraph('week');
}

function updateTotalTime() {
  let totalMinutes = entries.reduce((sum, e) => sum + e.hours * 60 + e.minutes, 0);
  let hours = Math.floor(totalMinutes / 60);
  let minutes = totalMinutes % 60;
  totalTimeDisplay.textContent = `${hours}h ${minutes}m`;
}

// On load
displayEntries();
updateTotalTime();
renderGraph('week');
toggleGraphNavButtons('week');

