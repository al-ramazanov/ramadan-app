const TOTAL_DAYS = 30;
const TOTAL_QURAN_PAGES = 604;
const STORAGE_KEY = 'ramadan_pwa_tracker_v2';

const PRAYERS = [
  { id: 'fajr', name: 'Фаджр', time: 'Утренний' },
  { id: 'dhuhr', name: 'Зухр', time: 'Обеденный' },
  { id: 'asr', name: 'Аср', time: 'Послеполуденный' },
  { id: 'maghrib', name: 'Магриб', time: 'Вечерний' },
  { id: 'isha', name: 'Иша', time: 'Ночной' },
  { id: 'taraweeh', name: 'Таравих', time: 'Ночной дополнительный' }
];

const EXTRAS = [
  { id: 'zikr', name: 'Утренний и вечерний зикр' },
  { id: 'sadaqah', name: 'Садака' },
  { id: 'suhoor_iftar', name: 'Сухур / Ифтар' }
];

let currentDay = 1;
let state = loadState();

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    return JSON.parse(saved);
  }
  const days = {};
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    days[d] = createEmptyDay();
  }
  return {
    dailyGoal: null,
    days
  };
}

function createEmptyDay() {
  const prayersState = {};
  PRAYERS.forEach(p => {
    prayersState[p.id] = { done: false, mosque: false };
  });
  const extrasState = {};
  EXTRAS.forEach(e => {
    extrasState[e.id] = false;
  });
  return {
    quranPages: 0,
    prayers: prayersState,
    extras: extrasState
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getTotalPagesRead() {
  let total = 0;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    total += state.days[d].quranPages || 0;
  }
  return total;
}

function calculateDayPercent(dayObj) {
  let completedTasks = 0;
  const totalTasks = PRAYERS.length + EXTRAS.length;

  PRAYERS.forEach(p => {
    if (dayObj.prayers[p.id]?.done) completedTasks++;
  });
  EXTRAS.forEach(e => {
    if (dayObj.extras[e.id]) completedTasks++;
  });

  const tasksRatio = completedTasks / totalTasks;

  if (state.dailyGoal && state.dailyGoal > 0) {
    const quranRatio = Math.min(dayObj.quranPages / state.dailyGoal, 1);
    return Math.round((quranRatio * 0.25 + tasksRatio * 0.75) * 100);
  }

  return Math.round(tasksRatio * 100);
}

function renderDaysScroller() {
  const scroller = document.getElementById('days-scroller');
  scroller.innerHTML = '';

  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const btn = document.createElement('button');
    const percent = calculateDayPercent(state.days[d]);
    btn.className = `day-pill ${d === currentDay ? 'active' : ''} ${percent === 100 ? 'completed' : ''}`;
    btn.innerHTML = `<span class="day-dot"></span>День ${d}`;
    btn.onclick = () => {
      currentDay = d;
      renderAll();
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    };
    scroller.appendChild(btn);
  }
}

function renderCurrentDay() {
  const dayObj = state.days[currentDay];
  document.getElementById('current-day-title').textContent = `День ${currentDay}`;

  // Кольцо прогресса
  const percent = calculateDayPercent(dayObj);
  document.getElementById('daily-percent').textContent = `${percent}%`;
  const circle = document.getElementById('progress-circle');
  const radius = circle.r.baseVal.value;
  const circumference = 2 * Math.PI * radius;
  circle.style.strokeDasharray = `${circumference} ${circumference}`;
  circle.style.strokeDashoffset = circumference - (percent / 100) * circumference;

  // Блок Корана
  const todayPages = dayObj.quranPages;
  const totalRead = getTotalPagesRead();
  const totalRemaining = Math.max(TOTAL_QURAN_PAGES - totalRead, 0);

  const goalBtn = document.getElementById('goal-toggle-btn');
  const ringFill = document.getElementById('quran-ring-fill');
  const subText = document.getElementById('quran-remaining');

  document.getElementById('quran-pages').textContent = todayPages;
  document.querySelector('.quran-ring').setAttribute('aria-label', `${todayPages} из ${TOTAL_QURAN_PAGES} страниц прочитано сегодня`);
  const ringCircumference = 2 * Math.PI * 52;
  const ringProgress = Math.min(todayPages / TOTAL_QURAN_PAGES, 1);
  ringFill.style.strokeDasharray = `${ringCircumference}`;
  ringFill.style.strokeDashoffset = `${ringCircumference * (1 - ringProgress)}`;

  if (state.dailyGoal && state.dailyGoal > 0) {
    goalBtn.textContent = `Цель: ${state.dailyGoal} стр.`;
    goalBtn.classList.add('has-goal');

    const dailyRem = Math.max(state.dailyGoal - todayPages, 0);
    const dailyStatus = dailyRem > 0 ? `на сегодня осталось ${dailyRem} стр.` : 'цель дня выполнена';
    subText.textContent = `${dailyStatus} • всего осталось ${totalRemaining} из ${TOTAL_QURAN_PAGES} стр.`;
  } else {
    goalBtn.textContent = '+ Цель';
    goalBtn.classList.remove('has-goal');

    subText.textContent = totalRemaining > 0
      ? `Всего осталось ${totalRemaining} стр.`
      : `Весь Коран прочитан (${totalRead} стр.)`;
  }

  // Намазы
  const prayersList = document.getElementById('prayers-list');
  prayersList.innerHTML = '';
  PRAYERS.forEach(p => {
    const pState = dayObj.prayers[p.id];
    const row = document.createElement('div');
    row.className = `check-row ${pState.done ? 'checked' : ''}`;
    row.innerHTML = `
      <div class="check-left">
        <div class="custom-checkbox">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <div class="item-details">
          <span class="item-title">${p.name}</span>
          <span class="item-time">${p.time}</span>
        </div>
      </div>
      <button class="mosque-btn ${pState.mosque ? 'active' : ''}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2c-2.5 2.5-4 5-4 7v11h8V9c0-2-1.5-4.5-4-7z"/>
          <path d="M2 20h20"/>
        </svg>
        В мечети
      </button>
    `;

    row.querySelector('.check-left').onclick = () => {
      pState.done = !pState.done;
      if (!pState.done) pState.mosque = false;
      saveState();
      renderAll();
    };

    row.querySelector('.mosque-btn').onclick = () => {
      pState.mosque = !pState.mosque;
      if (pState.mosque) pState.done = true;
      saveState();
      renderAll();
    };

    prayersList.appendChild(row);
  });

  // Дополнительно
  const extraList = document.getElementById('extra-list');
  extraList.innerHTML = '';
  EXTRAS.forEach(e => {
    const isChecked = dayObj.extras[e.id];
    const row = document.createElement('div');
    row.className = `check-row ${isChecked ? 'checked' : ''}`;
    row.innerHTML = `
      <div class="check-left">
        <div class="custom-checkbox">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <div class="item-details">
          <span class="item-title">${e.name}</span>
        </div>
      </div>
    `;
    row.querySelector('.check-left').onclick = () => {
      dayObj.extras[e.id] = !dayObj.extras[e.id];
      saveState();
      renderAll();
    };
    extraList.appendChild(row);
  });
}

function renderGlobalStats() {
  const totalPages = getTotalPagesRead();
  let totalPrayers = 0;
  let totalMosque = 0;
  let sumDailyPercent = 0;

  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const day = state.days[d];
    PRAYERS.forEach(p => {
      if (day.prayers[p.id]?.done) totalPrayers++;
      if (day.prayers[p.id]?.mosque) totalMosque++;
    });
    sumDailyPercent += calculateDayPercent(day);
  }

  document.getElementById('stat-quran').textContent = `${totalPages} / ${TOTAL_QURAN_PAGES}`;
  document.getElementById('stat-prayers').textContent = `${totalPrayers} / ${TOTAL_DAYS * PRAYERS.length}`;
  document.getElementById('stat-mosque').textContent = totalMosque;
  document.getElementById('stat-overall').textContent = `${Math.round(sumDailyPercent / TOTAL_DAYS)}%`;
}

function renderAll() {
  renderDaysScroller();
  renderCurrentDay();
  renderGlobalStats();
}

// Кнопки счетчика страниц Корана
document.getElementById('quran-plus').onclick = () => {
  if (getTotalPagesRead() < TOTAL_QURAN_PAGES) {
    state.days[currentDay].quranPages += 1;
    saveState();
    renderAll();
  }
};

document.getElementById('quran-plus-five').onclick = () => {
  const remainingTotal = TOTAL_QURAN_PAGES - getTotalPagesRead();
  if (remainingTotal > 0) {
    state.days[currentDay].quranPages += Math.min(5, remainingTotal);
    saveState();
    renderAll();
  }
};

document.getElementById('quran-minus').onclick = () => {
  if (state.days[currentDay].quranPages > 0) {
    state.days[currentDay].quranPages -= 1;
    saveState();
    renderAll();
  }
};

document.getElementById('quran-reset').onclick = () => {
  if (state.days[currentDay].quranPages > 0) {
    state.days[currentDay].quranPages = 0;
    saveState();
    renderAll();
  }
};

// Кликабельное число страниц
const pagesSpan = document.getElementById('quran-pages');
const pagesInput = document.getElementById('quran-pages-input');

pagesSpan.onclick = () => {
  pagesSpan.classList.add('hidden');
  pagesInput.classList.remove('hidden');
  pagesInput.value = state.days[currentDay].quranPages;
  pagesInput.focus();
  pagesInput.select();
};

function commitPagesInput() {
  if (pagesInput.classList.contains('hidden')) return;

  const parsed = parseInt(pagesInput.value, 10);
  const currentDayVal = state.days[currentDay].quranPages;
  const otherDaysRead = getTotalPagesRead() - currentDayVal;
  const maxAllowedForToday = Math.max(TOTAL_QURAN_PAGES - otherDaysRead, 0);

  if (!isNaN(parsed) && parsed >= 0) {
    state.days[currentDay].quranPages = Math.min(parsed, maxAllowedForToday);
  }

  pagesInput.classList.add('hidden');
  pagesSpan.classList.remove('hidden');
  saveState();
  renderAll();
}

pagesInput.addEventListener('blur', commitPagesInput);
pagesInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    pagesInput.blur();
  } else if (e.key === 'Escape') {
    pagesInput.classList.add('hidden');
    pagesSpan.classList.remove('hidden');
  }
});

// Управление опциональной целью
const goalEditor = document.getElementById('goal-editor');
const goalInput = document.getElementById('goal-input');

document.getElementById('goal-toggle-btn').onclick = () => {
  goalEditor.classList.toggle('hidden');
  if (!goalEditor.classList.contains('hidden')) {
    goalInput.value = state.dailyGoal || '';
    goalInput.focus();
  }
};

document.getElementById('goal-save-btn').onclick = () => {
  const val = parseInt(goalInput.value, 10);
  state.dailyGoal = (!isNaN(val) && val > 0) ? Math.min(val, TOTAL_QURAN_PAGES) : null;
  goalEditor.classList.add('hidden');
  saveState();
  renderAll();
};

// Логика модального окна необязательной регистрации (только UI)
const authModal = document.getElementById('auth-modal');
const openAuthBtn = document.getElementById('open-auth-btn');
const closeAuthBtn = document.getElementById('close-auth-btn');
const authSkipBtn = document.getElementById('auth-skip-btn');
const authTabs = document.querySelectorAll('.auth-tab');
const authConfirmGroup = document.getElementById('auth-confirm-group');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authForm = document.getElementById('auth-form');
const authNotice = document.getElementById('auth-notice');

function closeAuthModal() {
  authModal.classList.add('hidden');
  authNotice.classList.add('hidden');
}

openAuthBtn.onclick = () => {
  authModal.classList.remove('hidden');
};

closeAuthBtn.onclick = closeAuthModal;
authSkipBtn.onclick = closeAuthModal;

authModal.onclick = (e) => {
  if (e.target === authModal) closeAuthModal();
};

authTabs.forEach(tab => {
  tab.onclick = () => {
    authTabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    authNotice.classList.add('hidden');

    if (tab.dataset.tab === 'register') {
      authConfirmGroup.classList.remove('hidden');
      authSubmitBtn.textContent = 'Создать аккаунт';
    } else {
      authConfirmGroup.classList.add('hidden');
      authSubmitBtn.textContent = 'Войти';
    }
  };
});

authForm.onsubmit = (e) => {
  e.preventDefault();
  authNotice.classList.remove('hidden');
};

// Регистрация Service Worker для PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload();
  }, { once: true });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

renderAll();
