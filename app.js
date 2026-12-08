// ===== Инициализация Supabase v2 =====
const SUPABASE_URL = 'https://lbftseortvxinthgramx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_2wKQ4X0TXf_4Gc5YtpsOSQ_3hFK6LLO'; // ← ВСТАВЬТЕ ВАШ КЛЮЧ СЮДА!

// Создаем клиент Supabase v2
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ===== Элементы DOM =====
// Экраны
const authScreen = document.getElementById('authScreen');
const appScreen = document.getElementById('appScreen');

// Авторизация
const loginForm = document.getElementById('loginForm');
const authEmail = document.getElementById('authEmail');
const authPassword = document.getElementById('authPassword');
const authEmailError = document.getElementById('authEmailError');
const authPasswordError = document.getElementById('authPasswordError');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const authBtnText = document.getElementById('authBtnText');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');

// Табы
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');

// Главный экран
const userEmail = document.getElementById('userEmail');
const userAvatar = document.getElementById('userAvatar');
const logoutBtn = document.getElementById('logoutBtn');

// Форма контакта
const contactForm = document.getElementById('contactForm');
const formTitle = document.getElementById('formTitle');
const formSection = document.querySelector('.form-section');
const fullNameInput = document.getElementById('fullName');
const positionInput = document.getElementById('position');
const contactEmailInput = document.getElementById('contactEmail');
const phoneInput = document.getElementById('phone');
const birthdayInput = document.getElementById('birthday');
const notesInput = document.getElementById('notes');
const submitBtn = document.getElementById('submitBtn');
const submitBtnText = document.getElementById('submitBtnText');
const submitBtnLabel = document.getElementById('submitBtnLabel');
const cancelEditBtn = document.getElementById('cancelEditBtn');

// Ошибки валидации
const nameError = document.getElementById('nameError');
const contactEmailError = document.getElementById('contactEmailError');

// Список контактов
const contactsGrid = document.getElementById('contactsGrid');
const emptyState = document.getElementById('emptyState');
const contactCount = document.getElementById('contactCount');

// ===== Состояние приложения =====
let authMode = 'login';
let isSupabaseConnected = false;
let editingContactId = null;

// ===== Проверка конфигурации =====
function checkSupabaseConfig() {
  if (!SUPABASE_ANON_KEY || SUPABASE_ANON_KEY === 'ваш_реальный_anon_ключ') {
    statusIndicator.className = 'status-indicator error';
    statusText.textContent = '⚠️ Вставьте ваш ключ Supabase в app.js';
    alert('Ошибка конфигурации! Пожалуйста, вставьте реальный anon-ключ в файл app.js');
    return false;
  }
  return true;
}

// ===== Проверка подключения к Supabase =====
async function testConnection() {
  if (!checkSupabaseConfig()) return false;
  
  statusIndicator.className = 'status-indicator checking';
  statusText.textContent = 'Проверка подключения к Supabase...';

  try {
    const { data, error } = await supabaseClient
      .from('contacts')
      .select('id')
      .limit(1);
    
    if (error) throw error;
    
    statusIndicator.className = 'status-indicator success';
    statusText.textContent = '✓ Успешное подключение к Supabase!';
    isSupabaseConnected = true;
    return true;
    
  } catch (error) {
    console.error('Ошибка подключения Supabase:', error);
    statusIndicator.className = 'status-indicator error';
    statusText.textContent = `✗ Ошибка подключения: ${error.message}`;
    isSupabaseConnected = false;
    return false;
  }
}

// ===== Авторизация =====
function switchAuthMode(mode) {
  authMode = mode;
  
  if (mode === 'login') {
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    authBtnText.textContent = 'Войти';
  } else {
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    authBtnText.textContent = 'Зарегистрироваться';
  }
}

async function handleAuth(event) {
  event.preventDefault();
  
  if (!isSupabaseConnected) {
    alert('Сначала дождитесь подключения к Supabase!');
    return;
  }
  
  hideError(authEmail, authEmailError);
  hideError(authPassword, authPasswordError);
  
  const email = authEmail.value.trim();
  const password = authPassword.value;
  
  let isValid = true;
  
  if (!validateEmail(email)) {
    showError(authEmail, authEmailError);
    isValid = false;
  }
  
  if (password.length < 6) {
    showError(authPassword, authPasswordError);
    isValid = false;
  }
  
  if (!isValid) return;
  
  authSubmitBtn.disabled = true;
  authBtnText.textContent = 'Подождите...';
  
  try {
    let result;
    
    if (authMode === 'login') {
      result = await supabaseClient.auth.signInWithPassword({ email, password });
    } else {
      result = await supabaseClient.auth.signUp({ email, password });
    }
    
    if (result.error) throw result.error;
    
    if (result.data.user) {
      await showAppScreen();
    } else {
      alert('Проверьте вашу почту для подтверждения регистрации');
    }
  } catch (error) {
    console.error('Ошибка авторизации:', error);
    alert(`Ошибка: ${error.message}`);
  } finally {
    authSubmitBtn.disabled = false;
    authBtnText.textContent = authMode === 'login' ? 'Войти' : 'Зарегистрироваться';
  }
}

// ===== Проверка текущей сессии =====
async function checkSession() {
  try {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (session?.user) {
      await showAppScreen();
    }
  } catch (error) {
    console.error('Ошибка проверки сессии:', error);
  }
}

// ===== Получение текущего пользователя =====
async function getCurrentUser() {
  try {
    const { data: { user } } = await supabaseClient.auth.getUser();
    return user;
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    return null;
  }
}

// ===== Отображение/скрытие главного экрана =====
async function showAppScreen() {
  authScreen.style.display = 'none';
  appScreen.style.display = 'block';
  
  const user = await getCurrentUser();
  if (user) {
    userEmail.textContent = user.email;
    userAvatar.textContent = (user.email || 'U').charAt(0).toUpperCase();
    await loadContacts();
  } else {
    showAuthScreen();
  }
}

function showAuthScreen() {
  authScreen.style.display = 'flex';
  appScreen.style.display = 'none';
}

// ===== Выход из системы =====
async function logout() {
  try {
    await supabaseClient.auth.signOut();
    showAuthScreen();
    contactsGrid.innerHTML = '';
    contactCount.textContent = '0';
    authEmail.value = '';
    authPassword.value = '';
    resetForm();
  } catch (error) {
    console.error('Ошибка выхода:', error);
  }
}

// ===== Сброс формы =====
function resetForm() {
  contactForm.reset();
  editingContactId = null;
  formTitle.textContent = '📋 Добавить контакт';
  formSection.classList.remove('editing');
  formTitle.classList.remove('editing');
  submitBtnText.textContent = '+';
  submitBtnLabel.textContent = 'Добавить контакт';
  cancelEditBtn.style.display = 'none';
  
  hideError(fullNameInput, nameError);
  hideError(contactEmailInput, contactEmailError);
}

// ===== Заполнение формы для редактирования =====
function fillFormForEdit(contact) {
  editingContactId = contact.id;
  fullNameInput.value = contact.name || '';
  positionInput.value = contact.position || '';
  contactEmailInput.value = contact.email || '';
  phoneInput.value = contact.phone || '';
  birthdayInput.value = contact.birthday || '';
  notesInput.value = contact.notes || '';
  
  formTitle.textContent = '✏️ Редактировать контакт';
  formSection.classList.add('editing');
  formTitle.classList.add('editing');
  submitBtnText.textContent = '💾';
  submitBtnLabel.textContent = 'Сохранить';
  cancelEditBtn.style.display = 'inline-block';
  
  // Прокрутка к форме
  formSection.scrollIntoView({ behavior: 'smooth' });
}

// ===== CRUD операции с контактами =====

// Загрузка всех контактов текущего пользователя
async function loadContacts() {
  try {
    const user = await getCurrentUser();
    
    let query = supabaseClient
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (user) {
      query = query.eq('user_id', user.id);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    renderContacts(data || []);
  } catch (error) {
    console.error('Ошибка загрузки контактов:', error);
    contactsGrid.innerHTML = '';
    
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = 'padding: 20px; text-align: center; color: #e74c3c; background: #fef9f9; border-radius: 8px; margin: 20px 0; border: 1px solid #ffd0d0;';
    errorDiv.textContent = `⚠️ Не удалось загрузить контакты: ${error.message}`;
    contactsGrid.appendChild(errorDiv);
    
    contactCount.textContent = '0';
    emptyState.classList.add('visible');
  }
}

// Добавление/обновление контакта
async function addOrUpdateContact(event) {
  event.preventDefault();
  
  // Сброс ошибок
  hideError(fullNameInput, nameError);
  hideError(contactEmailInput, contactEmailError);
  
  const name = fullNameInput.value.trim();
  const positionValue = positionInput.value.trim();
  const email = contactEmailInput.value.trim();
  const phoneValue = phoneInput.value.trim();
  const birthdayValue = birthdayInput.value;
  const notesValue = notesInput.value.trim(); // Заметки без ограничения длины
  
  // Валидация
  let isValid = true;
  
  if (!name) {
    showError(fullNameInput, nameError);
    isValid = false;
  }
  
  if (!validateEmail(email)) {
    showError(contactEmailInput, contactEmailError);
    isValid = false;
  }
  
  if (!isValid) return;
  
  try {
    const user = await getCurrentUser();
    if (!user) throw new Error('Пользователь не авторизован');
    
    if (editingContactId) {
      // ===== Обновление существующего контакта =====
      const { data, error } = await supabaseClient
        .from('contacts')
        .update({
          name: name,
          position: positionValue || null,
          email: email || null,
          phone: phoneValue || null,
          birthday: birthdayValue || null,
          notes: notesValue || null // Заметки без ограничения
        })
        .eq('id', editingContactId)
        .select();
      
      if (error) throw error;
      
      console.log('Контакт обновлён:', data);
      alert('✅ Контакт успешно обновлён!');
      
    } else {
      // ===== Добавление нового контакта =====
      const { data, error } = await supabaseClient
        .from('contacts')
        .insert([
          {
            user_id: user.id,
            name: name,
            position: positionValue || null,
            email: email || null,
            phone: phoneValue || null,
            birthday: birthdayValue || null,
            notes: notesValue || null // Заметки без ограничения
          }
        ])
        .select();
      
      if (error) throw error;
      
      console.log('Контакт добавлен:', data);
      alert('✅ Контакт успешно добавлен!');
    }
    
    // Сброс формы и перезагрузка списка
    resetForm();
    await loadContacts();
    
  } catch (error) {
    console.error('Ошибка сохранения контакта:', error);
    
    let errorMessage = error.message;
    if (error.message.includes('row-level security')) {
      errorMessage = 'Ошибка прав доступа. Убедитесь, что вы авторизованы и политики RLS настроены правильно.';
    }
    
    alert(`❌ Не удалось сохранить контакт: ${errorMessage}`);
  }
}

// Удаление контакта
async function deleteContact(id, element) {
  if (!confirm('Вы уверены, что хотите удалить этот контакт?')) return;
  
  try {
    const { error } = await supabaseClient
      .from('contacts')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    
    if (editingContactId === id) {
      resetForm();
    }
    
    if (element && element.closest('.contact-card')) {
      element.closest('.contact-card').remove();
    }
    
    updateContactsUI();
    
    alert('✅ Контакт успешно удален!');
  } catch (error) {
    console.error('Ошибка удаления контакта:', error);
    alert(`❌ Не удалось удалить контакт: ${error.message}`);
  }
}

// ===== Рендеринг контактов =====
function renderContacts(contacts) {
  contactsGrid.innerHTML = '';
  
  contactCount.textContent = contacts.length;
  
  if (contacts.length === 0) {
    emptyState.classList.add('visible');
    return;
  }
  
  emptyState.classList.remove('visible');
  
  contacts.forEach((contact) => {
    const card = document.createElement('div');
    card.className = 'contact-card';
    card.dataset.id = contact.id;
    
    // Аватар
    const initials = getInitials(contact.name);
    
    // Шапка карточки
    const cardHeader = document.createElement('div');
    cardHeader.className = 'contact-card-header';
    cardHeader.innerHTML = `
      <div class="contact-avatar">${escapeHtml(initials)}</div>
      <div class="contact-name">
        ${escapeHtml(contact.name)}
        ${contact.position ? `<div class="contact-position">${escapeHtml(contact.position)}</div>` : ''}
      </div>
    `;
    
    // Тело карточки
    const cardBody = document.createElement('div');
    cardBody.className = 'contact-card-body';
    
    if (contact.email) {
      const emailItem = document.createElement('div');
      emailItem.className = 'contact-info-item';
      emailItem.innerHTML = `
        <span class="contact-info-icon">✉️</span>
        <span class="contact-info-label">Email</span>
        <span class="contact-info-value">${escapeHtml(contact.email)}</span>
      `;
      cardBody.appendChild(emailItem);
    }
    
    if (contact.phone) {
      const phoneItem = document.createElement('div');
      phoneItem.className = 'contact-info-item';
      phoneItem.innerHTML = `
        <span class="contact-info-icon">📞</span>
        <span class="contact-info-label">Тел</span>
        <span class="contact-info-value">${escapeHtml(contact.phone)}</span>
      `;
      cardBody.appendChild(phoneItem);
    }
    
    // День рождения
    if (contact.birthday) {
      const birthdayItem = document.createElement('div');
      birthdayItem.className = 'contact-birthday';
      birthdayItem.innerHTML = `
        <span class="birthday-icon">🎂</span>
        <span class="contact-info-label">ДР</span>
        <span class="birthday-text">${formatDate(contact.birthday)}</span>
      `;
      cardBody.appendChild(birthdayItem);
    }
    
    // Заметки
    if (contact.notes && contact.notes.length > 0) {
      const notesBlock = createNotesBlock(contact.notes);
      cardBody.appendChild(notesBlock);
    }
    
    // Подвал карточки
    const cardFooter = document.createElement('div');
    cardFooter.className = 'contact-card-footer';
    
    const editBtn = document.createElement('button');
    editBtn.className = 'btn-edit';
    editBtn.innerHTML = '<span>✏️</span> Изменить';
    editBtn.addEventListener('click', function() {
      fillFormForEdit(contact);
      document.querySelectorAll('.contact-card').forEach(c => c.classList.remove('editing'));
      card.classList.add('editing');
    });
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete';
    deleteBtn.innerHTML = '<span>🗑️</span> Удалить';
    deleteBtn.addEventListener('click', function(e) {
      const cardElement = e.target.closest('.contact-card');
      deleteContact(contact.id, cardElement);
    });
    
    cardFooter.appendChild(editBtn);
    cardFooter.appendChild(deleteBtn);
    
    // Сборка карточки
    card.appendChild(cardHeader);
    card.appendChild(cardBody);
    card.appendChild(cardFooter);
    
    contactsGrid.appendChild(card);
  });
  
  updateContactsUI();
}

// ===== Создание блока заметок =====
function createNotesBlock(notes) {
  const notesBlock = document.createElement('div');
  notesBlock.className = 'contact-notes';
  
  const notesHeader = document.createElement('div');
  notesHeader.className = 'contact-notes-header';
  notesHeader.innerHTML = `
    <span class="notes-icon">📝</span>
    <span>Заметки</span>
  `;
  
  const notesPreview = document.createElement('div');
  notesPreview.className = 'notes-preview';
  notesPreview.textContent = notes;
  
  // Если заметки длинные (больше 500 символов), обрезаем
  if (notes.length > 500) {
    const truncated = notes.substring(0, 500) + '...';
    notesPreview.textContent = truncated;
    
    const notesFull = document.createElement('div');
    notesFull.className = 'notes-full';
    notesFull.style.display = 'none';
    notesFull.textContent = notes;
    
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'btn-toggle-notes';
    toggleBtn.textContent = 'Показать полностью';
    
    toggleBtn.addEventListener('click', function() {
      if (notesPreview.style.display !== 'none') {
        notesPreview.style.display = 'none';
        notesFull.style.display = 'block';
        toggleBtn.textContent = 'Скрыть';
      } else {
        notesPreview.style.display = 'block';
        notesFull.style.display = 'none';
        toggleBtn.textContent = 'Показать полностью';
      }
    });
    
    notesBlock.appendChild(notesHeader);
    notesBlock.appendChild(notesPreview);
    notesBlock.appendChild(notesFull);
    notesBlock.appendChild(toggleBtn);
  } else {
    notesBlock.appendChild(notesHeader);
    notesBlock.appendChild(notesPreview);
  }
  
  return notesBlock;
}

// ===== Форматирование даты для отображения =====
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

// Обновление UI после изменений
function updateContactsUI() {
  const cards = contactsGrid.querySelectorAll('.contact-card');
  contactCount.textContent = cards.length;
  
  if (cards.length === 0) {
    emptyState.classList.add('visible');
  } else {
    emptyState.classList.remove('visible');
  }
}

// ===== Вспомогательные функции =====
function getInitials(name) {
  if (!name) return '?';
  const words = name.trim().split(/\s+/);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].charAt(0).toUpperCase();
  const firstInitial = words[0].charAt(0).toUpperCase();
  const lastInitial = words[words.length - 1].charAt(0).toUpperCase();
  return lastInitial || firstInitial;
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function validateEmail(email) {
  if (!email) return true;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailPattern.test(email.trim());
}

function showError(input, errorElement) {
  input.classList.add('error');
  errorElement.classList.add('visible');
}

function hideError(input, errorElement) {
  input.classList.remove('error');
  errorElement.classList.remove('visible');
}

// ===== Инициализация приложения =====
document.addEventListener('DOMContentLoaded', async function() {
  console.log('Инициализация приложения...');
  
  if (!checkSupabaseConfig()) return;
  
  await testConnection();
  
  loginForm.addEventListener('submit', handleAuth);
  loginTab.addEventListener('click', () => switchAuthMode('login'));
  registerTab.addEventListener('click', () => switchAuthMode('register'));
  logoutBtn.addEventListener('click', logout);
  
  contactForm.addEventListener('submit', addOrUpdateContact);
  
  cancelEditBtn.addEventListener('click', resetForm);
  
  document.querySelector('.btn-reset').addEventListener('click', resetForm);
  
  authEmail.addEventListener('input', function() {
    hideError(this, authEmailError);
  });
  
  authPassword.addEventListener('input', function() {
    hideError(this, authPasswordError);
  });
  
  fullNameInput.addEventListener('input', function() {
    hideError(this, nameError);
  });
  
  contactEmailInput.addEventListener('input', function() {
    hideError(this, contactEmailError);
  });
  
  await checkSession();
});