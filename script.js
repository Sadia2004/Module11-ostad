// Student Management System - script.js
// Stores students in localStorage under key 'students'

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('studentForm');
  const nameInput = document.getElementById('name');
  const ageInput = document.getElementById('age');
  const gradeInput = document.getElementById('grade');
  const submitBtn = document.getElementById('submitBtn');
  const cancelBtn = document.getElementById('cancelEdit');
  const listBody = document.getElementById('studentList');

  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const exportBtn = document.getElementById('exportBtn');
  const importBtn = document.getElementById('importBtn');
  const importFile = document.getElementById('importFile');
  const clearBtn = document.getElementById('clearBtn');

  let students = loadStudents();
  let editId = null;
  let currentSearch = '';
  let currentSort = 'none';

  render();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const age = ageInput.value.trim();
    const grade = gradeInput.value.trim();
    if (!name || !age || !grade) return;

    if (editId) {
      const idx = students.findIndex(s => s.id === editId);
      if (idx !== -1) {
        students[idx].name = name;
        students[idx].age = age;
        students[idx].grade = grade;
      }
      editId = null;
      submitBtn.textContent = 'Save Student';
      cancelBtn.style.display = 'none';
    } else {
      const student = { id: Date.now().toString(), name, age, grade };
      students.push(student);
    }

    saveStudents(students);
    form.reset();
    render();
  });

  cancelBtn.addEventListener('click', () => {
    editId = null;
    form.reset();
    submitBtn.textContent = 'Save Student';
    cancelBtn.style.display = 'none';
  });

  searchInput.addEventListener('input', (e) => {
    currentSearch = e.target.value.trim().toLowerCase();
    render();
  });

  sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    render();
  });

  exportBtn.addEventListener('click', exportCSV);
  importBtn.addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', handleImportFile);
  clearBtn.addEventListener('click', clearAll);

  function render() {
    listBody.innerHTML = '';

    let items = students.slice();
    if (currentSearch) {
      items = items.filter(s => s.name.toLowerCase().includes(currentSearch) || s.grade.toLowerCase().includes(currentSearch));
    }

    if (currentSort === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
    if (currentSort === 'age') items.sort((a, b) => Number(a.age) - Number(b.age));
    if (currentSort === 'grade') items.sort((a, b) => a.grade.localeCompare(b.grade));

    if (items.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.style.textAlign = 'center';
      td.textContent = 'No students match.';
      tr.appendChild(td);
      listBody.appendChild(tr);
      return;
    }

    items.forEach(student => {
      const tr = document.createElement('tr');

      const nameTd = document.createElement('td');
      nameTd.textContent = student.name;
      nameTd.setAttribute('data-label', 'Name');

      const ageTd = document.createElement('td');
      ageTd.textContent = student.age;
      ageTd.setAttribute('data-label', 'Age');

      const gradeTd = document.createElement('td');
      gradeTd.textContent = student.grade;
      gradeTd.setAttribute('data-label', 'Grade');

      const actionsTd = document.createElement('td');
      actionsTd.setAttribute('data-label', 'Actions');
      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'actions';

      const editBtn = document.createElement('button');
      editBtn.className = 'edit';
      editBtn.textContent = 'Edit';
      editBtn.type = 'button';
      editBtn.addEventListener('click', () => startEdit(student.id));

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.type = 'button';
      deleteBtn.addEventListener('click', () => removeStudent(student.id));

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);
      actionsTd.appendChild(actionsDiv);

      tr.appendChild(nameTd);
      tr.appendChild(ageTd);
      tr.appendChild(gradeTd);
      tr.appendChild(actionsTd);

      listBody.appendChild(tr);
    });
  }

  function startEdit(id) {
    const s = students.find(x => x.id === id);
    if (!s) return;
    editId = id;
    nameInput.value = s.name;
    ageInput.value = s.age;
    gradeInput.value = s.grade;
    submitBtn.textContent = 'Update Student';
    cancelBtn.style.display = 'inline-block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function removeStudent(id) {
    if (!confirm('Are you sure you want to delete this student?')) return;
    students = students.filter(s => s.id !== id);
    saveStudents(students);
    render();
  }

  function exportCSV() {
    if (students.length === 0) { alert('No students to export.'); return; }
    const header = ['id', 'name', 'age', 'grade'];
    const rows = students.map(s => [s.id, escapeCsv(s.name), s.age, escapeCsv(s.grade)].join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target.result;
        importFromCSV(text);
      } catch (err) { alert('Failed to import: ' + err); }
    };
    reader.readAsText(file);
    // reset so same file can be selected again
    importFile.value = '';
  }

  function importFromCSV(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length <= 1) { alert('CSV empty or missing rows'); return; }
    const header = lines[0].split(',').map(h => h.trim().toLowerCase());
    const idxName = header.indexOf('name');
    const idxAge = header.indexOf('age');
    const idxGrade = header.indexOf('grade');
    if (idxName === -1 || idxAge === -1 || idxGrade === -1) { alert('CSV must include name,age,grade columns'); return; }
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      if (!cols) continue;
      const name = cols[idxName] || '';
      const age = cols[idxAge] || '';
      const grade = cols[idxGrade] || '';
      if (!name || !age) continue;
      const student = { id: Date.now().toString() + Math.random().toString(36).slice(2, 6), name, age, grade };
      students.push(student);
    }
    saveStudents(students);
    render();
    alert('Import complete');
  }

  function clearAll() {
    if (!confirm('Delete all students? This cannot be undone.')) return;
    students = [];
    saveStudents(students);
    render();
  }

  function saveStudents(arr) {
    try { localStorage.setItem('students', JSON.stringify(arr)); } catch (e) { console.error(e); }
  }

  function loadStudents() {
    try {
      const raw = localStorage.getItem('students');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error(e);
      return [];
    }
  }

  function escapeCsv(str) {
    if (str == null) return '';
    return '"' + String(str).replace(/"/g, '""') + '"';
  }

  function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQuotes = !inQuotes; continue; }
      if (ch === ',' && !inQuotes) { out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur !== '') out.push(cur.trim());
    return out;
  }
});
