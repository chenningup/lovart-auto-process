const apiBase = '/api/promptCategories';

const $ = (selector) => document.querySelector(selector);
const $all = (selector) => Array.from(document.querySelectorAll(selector));

const alertEl = $('#alert');
const tableBody = document.querySelector('#categoriesTable tbody');
const addForm = $('#addForm');
const newKey = $('#newKey');
const newValue = $('#newValue');

function showAlert(message, type = 'success') {
  alertEl.textContent = message;
  alertEl.className = 'alert ' + type;
  alertEl.hidden = false;

  setTimeout(() => {
    alertEl.hidden = true;
  }, 4000);
}

function handleError(err) {
  console.error(err);
  showAlert(err.message || '发生错误，请查看控制台。', 'error');
}

async function loadCategories() {
  try {
    const res = await fetch(apiBase);
    if (!res.ok) throw new Error('无法读取配置');

    const categories = await res.json();
    renderTable(categories);
  } catch (err) {
    handleError(err);
  }
}

function renderTable(categories) {
  tableBody.innerHTML = '';

  const keys = Object.keys(categories || {}).sort((a, b) => a.localeCompare(b, 'zh', { sensitivity: 'base' }));
  if (!keys.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 3;
    td.textContent = '当前没有任何 promptCategories。请新增一项。';
    td.style.opacity = '0.75';
    tr.appendChild(td);
    tableBody.appendChild(tr);
    return;
  }

  keys.forEach((key) => {
    const value = categories[key];
    const tr = document.createElement('tr');

    const keyTd = document.createElement('td');
    keyTd.textContent = key;

    const valueTd = document.createElement('td');
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.dataset.key = key;
    valueTd.appendChild(textarea);

    const actionsTd = document.createElement('td');
    const updateBtn = document.createElement('button');
    updateBtn.textContent = '保存';
    updateBtn.className = 'primary';
    updateBtn.addEventListener('click', () => updateCategory(key, textarea.value));

    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = '删除';
    deleteBtn.className = 'danger';
    deleteBtn.addEventListener('click', () => deleteCategory(key));

    actionsTd.appendChild(updateBtn);
    actionsTd.appendChild(deleteBtn);

    tr.appendChild(keyTd);
    tr.appendChild(valueTd);
    tr.appendChild(actionsTd);
    tableBody.appendChild(tr);
  });
}

async function addCategory(key, value) {
  try {
    const res = await fetch(apiBase, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '新增失败');

    showAlert('新增成功');
    newKey.value = '';
    newValue.value = '';
    loadCategories();
  } catch (err) {
    handleError(err);
  }
}

async function updateCategory(key, value) {
  try {
    const res = await fetch(`${apiBase}/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '更新失败');

    showAlert('保存成功');
    loadCategories();
  } catch (err) {
    handleError(err);
  }
}

async function deleteCategory(key) {
  if (!confirm(`确认删除键 “${key}” 吗？此操作不可撤销。`)) return;

  try {
    const res = await fetch(`${apiBase}/${encodeURIComponent(key)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '删除失败');

    showAlert('删除成功');
    loadCategories();
  } catch (err) {
    handleError(err);
  }
}

addForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const key = newKey.value.trim();
  const value = newValue.value.trim();

  if (!key || !value) {
    showAlert('Key / Value 不能为空。', 'error');
    return;
  }

  addCategory(key, value);
});

window.addEventListener('load', () => {
  loadCategories();
});
