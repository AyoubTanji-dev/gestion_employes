// ========================================
//   Gestion Employés - JavaScript
// ========================================

const API_BASE = 'http://localhost:8080/api';

// Data stores
let departments = [];
let employees = [];
let salaries = [];

// Pagination & Search
let currentPage = 1;
const itemsPerPage = 10;
let filteredEmployees = [];
let employeesChart = null;

// ========================================
//   Authentication
// ========================================

function getAuthHeaders() {
    const token = localStorage.getItem('jwt_token');
    return {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
    };
}

function checkAuth() {
    const token = localStorage.getItem('jwt_token');
    if (!token) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

function logout() {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('username');
    window.location.href = 'login.html';
}

function displayUsername() {
    const username = localStorage.getItem('username');
    const usernameEl = document.getElementById('current-username');
    if (usernameEl && username) {
        usernameEl.textContent = username;
    }
}

// ========================================
//   Initialization
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    if (!checkAuth()) return;

    displayUsername();
    setupRoleBasedUI();
    initNavigation();
    refreshData();
    setDefaultDate();
});

function setDefaultDate() {
    const dateEl = document.getElementById('salary-date');
    if (dateEl) {
        const today = new Date().toISOString().split('T')[0];
        dateEl.value = today;
    }
}

function setupRoleBasedUI() {
    const role = localStorage.getItem('user_role');
    const adminElements = document.querySelectorAll('.admin-only');

    if (role === 'ADMIN') {
        adminElements.forEach(el => {
            // For nav-items, show them with flex display
            if (el.classList.contains('nav-item')) {
                el.style.display = 'flex';
            } else if (el.classList.contains('section')) {
                // For sections, clear inline style to let CSS .active class control visibility
                el.style.display = '';
            } else {
                el.style.display = 'block';
            }
        });
    } else {
        adminElements.forEach(el => el.style.display = 'none');
    }
}

// ========================================
//   Navigation
// ========================================

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');

    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();

            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');

            // Update page title
            const sectionName = item.dataset.section;
            const titles = {
                'dashboard': 'Dashboard',
                'departments': 'Départements',
                'employees': 'Employés',
                'salaries': 'Salaires',
                'admin': 'Administration'
            };
            document.querySelector('.page-title').textContent = titles[sectionName];

            // Show corresponding section
            document.querySelectorAll('.section').forEach(section => {
                section.classList.remove('active');
            });
            document.getElementById(`${sectionName}-section`).classList.add('active');

            // Load admin data when admin section is shown
            if (sectionName === 'admin') {
                loadAdminData();
            }
        });
    });
}

// ========================================
//   Data Fetching
// ========================================

async function refreshData() {
    try {
        await Promise.all([
            fetchDepartments(),
            fetchEmployees(),
            fetchSalaries()
        ]);

        updateDashboard();
        updateDepartmentsTable();
        updateEmployeesTable();
        updateSalariesTable();
        updateSelectOptions();

        showToast('Données actualisées', 'success');
    } catch (error) {
        if (error.message === 'Unauthorized') {
            logout();
            return;
        }
        showToast('Erreur de connexion aux services', 'error');
        console.error('Error fetching data:', error);
    }
}

async function fetchDepartments() {
    const response = await fetch(`${API_BASE}/departments`, {
        headers: getAuthHeaders()
    });
    if (response.status === 401) throw new Error('Unauthorized');
    departments = await response.json();
}

async function fetchEmployees() {
    const response = await fetch(`${API_BASE}/employees`, {
        headers: getAuthHeaders()
    });
    if (response.status === 401) throw new Error('Unauthorized');
    employees = await response.json();
}

async function fetchSalaries() {
    const response = await fetch(`${API_BASE}/salaries`, {
        headers: getAuthHeaders()
    });
    if (response.status === 401) throw new Error('Unauthorized');
    salaries = await response.json();
}

// ========================================
//   Dashboard
// ========================================

function updateDashboard() {
    // Stats
    document.getElementById('dept-count').textContent = departments.length;
    document.getElementById('emp-count').textContent = employees.length;

    const totalSalaries = salaries.reduce((sum, s) => sum + parseFloat(s.montant), 0);
    document.getElementById('total-salaries').textContent = formatCurrency(totalSalaries);

    const avgSalary = salaries.length > 0 ? totalSalaries / salaries.length : 0;
    document.getElementById('avg-salary').textContent = formatCurrency(avgSalary);

    // Recent Employees
    updateRecentEmployees();

    // Department Distribution
    updateDeptDistribution();
}

function updateRecentEmployees() {
    const container = document.getElementById('recent-employees-list');

    if (employees.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="9" cy="7" r="4"></circle>
                </svg>
                <p>Aucun employé enregistré</p>
            </div>
        `;
        return;
    }

    const recentEmps = employees.slice(-5).reverse();

    container.innerHTML = recentEmps.map(emp => {
        const initials = emp.nom.split(' ').map(n => n[0]).join('').substring(0, 2);
        const dept = departments.find(d => d.id === emp.departementId);

        return `
            <div class="employee-item">
                <div class="employee-avatar">${initials}</div>
                <div class="employee-details">
                    <div class="employee-name">${emp.nom}</div>
                    <div class="employee-role">${emp.poste} • ${dept ? dept.nom : 'N/A'}</div>
                </div>
            </div>
        `;
    }).join('');
}

function updateDeptDistribution() {
    const container = document.getElementById('dept-distribution');

    if (departments.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                </svg>
                <p>Aucun département créé</p>
            </div>
        `;
        return;
    }

    const maxEmps = Math.max(...departments.map(d =>
        employees.filter(e => e.departementId === d.id).length
    ), 1);

    container.innerHTML = departments.map(dept => {
        const empCount = employees.filter(e => e.departementId === dept.id).length;
        const width = (empCount / maxEmps) * 100;

        return `
            <div class="dept-bar">
                <div class="dept-bar-header">
                    <span class="dept-bar-name">${dept.nom}</span>
                    <span class="dept-bar-count">${empCount} employé${empCount > 1 ? 's' : ''}</span>
                </div>
                <div class="dept-bar-track">
                    <div class="dept-bar-fill" style="width: ${width}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

// ========================================
//   Tables
// ========================================

function updateDepartmentsTable() {
    const tbody = document.getElementById('departments-table');
    const isAdmin = localStorage.getItem('user_role') === 'ADMIN';

    if (departments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; padding: 40px; color: var(--text-muted);">
                    ${isAdmin ? 'Aucun département. Cliquez sur "Nouveau Département" pour commencer.' : 'Aucun département disponible.'}
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = departments.map(dept => {
        const empCount = employees.filter(e => e.departementId === dept.id).length;
        const actionsHtml = isAdmin ? `
            <td>
                <button class="btn-action edit" onclick="editDepartment(${dept.id})">
                    Modifier
                </button>
                <button class="btn-action delete" onclick="deleteDepartment(${dept.id})">
                    Supprimer
                </button>
            </td>
        ` : '<td></td>';

        return `
            <tr>
                <td><span class="badge">#${dept.id}</span></td>
                <td><strong>${dept.nom}</strong></td>
                <td>${empCount} employé${empCount > 1 ? 's' : ''}</td>
                ${actionsHtml}
            </tr>
        `;
    }).join('');
}

function updateEmployeesTable() {
    const tbody = document.getElementById('employees-table');
    const isAdmin = localStorage.getItem('user_role') === 'ADMIN';

    if (employees.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">
                    ${isAdmin ? 'Aucun employé. Cliquez sur "Nouvel Employé" pour commencer.' : 'Aucun employé disponible.'}
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = employees.map(emp => {
        const dept = departments.find(d => d.id === emp.departementId);
        const actionsHtml = isAdmin ? `
            <td>
                <button class="btn-action edit" onclick="editEmployee(${emp.id})">
                    Modifier
                </button>
                <button class="btn-action delete" onclick="deleteEmployee(${emp.id})">
                    Supprimer
                </button>
            </td>
        ` : '<td></td>';

        return `
            <tr>
                <td><span class="badge">#${emp.id}</span></td>
                <td><strong>${emp.nom}</strong></td>
                <td>${emp.poste}</td>
                <td>${dept ? dept.nom : 'N/A'}</td>
                ${actionsHtml}
            </tr>
        `;
    }).join('');
}

function updateSalariesTable() {
    const tbody = document.getElementById('salaries-table');

    if (salaries.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">
                    Aucun salaire. Cliquez sur "Nouveau Salaire" pour commencer.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = salaries.map(sal => {
        const emp = employees.find(e => e.id === sal.employeId);

        return `
            <tr>
                <td><span class="badge">#${sal.id}</span></td>
                <td>${emp ? emp.nom : 'Employé #' + sal.employeId}</td>
                <td><strong>${formatCurrency(sal.montant)}</strong></td>
                <td>${formatDate(sal.dateVersement)}</td>
                <td>
                    <button class="btn-action edit" onclick="editSalary(${sal.id})">
                        Modifier
                    </button>
                    <button class="btn-action delete" onclick="deleteSalary(${sal.id})">
                        Supprimer
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

function updateSelectOptions() {
    const deptOptions = '<option value="">Sélectionner un département</option>' +
        departments.map(d => `<option value="${d.id}">${d.nom}</option>`).join('');

    const empOptions = '<option value="">Sélectionner un employé</option>' +
        employees.map(e => `<option value="${e.id}">${e.nom}</option>`).join('');

    // Create modals
    document.getElementById('emp-dept').innerHTML = deptOptions;
    document.getElementById('salary-emp').innerHTML = empOptions;

    // Edit modals
    document.getElementById('edit-emp-dept').innerHTML = deptOptions;
    document.getElementById('edit-salary-emp').innerHTML = empOptions;
}

// ========================================
//   CRUD Operations
// ========================================

async function createDepartment(event) {
    event.preventDefault();

    const nom = document.getElementById('dept-name').value;

    try {
        const response = await fetch(`${API_BASE}/departments`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ nom })
        });

        if (response.ok) {
            closeModal('dept-modal');
            document.getElementById('dept-form').reset();
            await refreshData();
            showToast('Département créé avec succès', 'success');
        } else {
            throw new Error('Failed to create department');
        }
    } catch (error) {
        showToast('Erreur lors de la création', 'error');
    }
}

async function createEmployee(event) {
    event.preventDefault();

    const nom = document.getElementById('emp-name').value;
    const email = document.getElementById('emp-email').value;
    const poste = document.getElementById('emp-poste').value;
    const departementId = parseInt(document.getElementById('emp-dept').value);

    try {
        const response = await fetch(`${API_BASE}/employees`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ nom, email, poste, departementId })
        });

        if (response.ok) {
            const result = await response.json();
            const password = result.generatedPassword;

            // Show generated password
            if (password && password !== 'Erreur') {
                document.getElementById('generated-password').textContent = password;
                document.getElementById('generated-password-info').style.display = 'block';
                showToast(`Employé créé! Mot de passe: ${password}`, 'success');
            } else {
                showToast('Employé créé (compte non créé)', 'warning');
            }

            await refreshData();

            // Keep modal open to show password, close after 5 seconds
            setTimeout(() => {
                closeModal('emp-modal');
                document.getElementById('emp-form').reset();
                document.getElementById('generated-password-info').style.display = 'none';
            }, 5000);
        } else {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Failed to create employee');
        }
    } catch (error) {
        showToast(error.message || 'Erreur lors de la création', 'error');
    }
}

async function createSalary(event) {
    event.preventDefault();

    const employeId = parseInt(document.getElementById('salary-emp').value);
    const montant = parseFloat(document.getElementById('salary-amount').value);
    const dateVersement = document.getElementById('salary-date').value;

    try {
        const response = await fetch(`${API_BASE}/salaries`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ employeId, montant, dateVersement })
        });

        if (response.ok) {
            closeModal('salary-modal');
            document.getElementById('salary-form').reset();
            setDefaultDate();
            await refreshData();
            showToast('Salaire créé avec succès', 'success');
        } else {
            throw new Error('Failed to create salary');
        }
    } catch (error) {
        showToast('Erreur lors de la création', 'error');
    }
}

async function deleteDepartment(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce département ?')) return;

    try {
        const response = await fetch(`${API_BASE}/departments/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            await refreshData();
            showToast('Département supprimé', 'success');
        } else {
            throw new Error('Failed to delete');
        }
    } catch (error) {
        showToast('Erreur lors de la suppression', 'error');
    }
}

async function deleteEmployee(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet employé ?')) return;

    try {
        const response = await fetch(`${API_BASE}/employees/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            await refreshData();
            showToast('Employé supprimé', 'success');
        } else {
            throw new Error('Failed to delete');
        }
    } catch (error) {
        showToast('Erreur lors de la suppression', 'error');
    }
}

async function deleteSalary(id) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce salaire ?')) return;

    try {
        const response = await fetch(`${API_BASE}/salaries/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            await refreshData();
            showToast('Salaire supprimé', 'success');
        } else {
            throw new Error('Failed to delete');
        }
    } catch (error) {
        showToast('Erreur lors de la suppression', 'error');
    }
}

// ========================================
//   Edit Functions
// ========================================

function editDepartment(id) {
    const dept = departments.find(d => d.id === id);
    if (!dept) return;

    document.getElementById('edit-dept-id').value = dept.id;
    document.getElementById('edit-dept-name').value = dept.nom;
    openModal('edit-dept-modal');
}

function editEmployee(id) {
    const emp = employees.find(e => e.id === id);
    if (!emp) return;

    document.getElementById('edit-emp-id').value = emp.id;
    document.getElementById('edit-emp-name').value = emp.nom;
    document.getElementById('edit-emp-poste').value = emp.poste;
    document.getElementById('edit-emp-dept').value = emp.departementId;
    // Store email for update (email is not editable but needs to be sent)
    document.getElementById('edit-emp-modal').dataset.email = emp.email || '';
    openModal('edit-emp-modal');
}

function editSalary(id) {
    const sal = salaries.find(s => s.id === id);
    if (!sal) return;

    document.getElementById('edit-salary-id').value = sal.id;
    document.getElementById('edit-salary-emp').value = sal.employeId;
    document.getElementById('edit-salary-amount').value = sal.montant;
    document.getElementById('edit-salary-date').value = sal.dateVersement;
    openModal('edit-salary-modal');
}

// ========================================
//   Update Functions
// ========================================

async function updateDepartment(event) {
    event.preventDefault();

    const id = document.getElementById('edit-dept-id').value;
    const nom = document.getElementById('edit-dept-name').value;

    try {
        const response = await fetch(`${API_BASE}/departments/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ id: parseInt(id), nom })
        });

        if (response.ok) {
            closeModal('edit-dept-modal');
            await refreshData();
            showToast('Département modifié avec succès', 'success');
        } else {
            throw new Error('Failed to update department');
        }
    } catch (error) {
        showToast('Erreur lors de la modification', 'error');
    }
}

async function updateEmployee(event) {
    event.preventDefault();

    const id = document.getElementById('edit-emp-id').value;
    const nom = document.getElementById('edit-emp-name').value;
    const poste = document.getElementById('edit-emp-poste').value;
    const departementId = parseInt(document.getElementById('edit-emp-dept').value);
    // Get email from modal dataset (stored when opening edit modal)
    const email = document.getElementById('edit-emp-modal').dataset.email || '';

    try {
        const response = await fetch(`${API_BASE}/employees/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ id: parseInt(id), nom, poste, departementId, email })
        });

        if (response.ok) {
            closeModal('edit-emp-modal');
            await refreshData();
            showToast('Employé modifié avec succès', 'success');
        } else {
            throw new Error('Failed to update employee');
        }
    } catch (error) {
        showToast('Erreur lors de la modification', 'error');
    }
}

async function updateSalary(event) {
    event.preventDefault();

    const id = document.getElementById('edit-salary-id').value;
    const employeId = parseInt(document.getElementById('edit-salary-emp').value);
    const montant = parseFloat(document.getElementById('edit-salary-amount').value);
    const dateVersement = document.getElementById('edit-salary-date').value;

    try {
        const response = await fetch(`${API_BASE}/salaries/${id}`, {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ id: parseInt(id), employeId, montant, dateVersement })
        });

        if (response.ok) {
            closeModal('edit-salary-modal');
            await refreshData();
            showToast('Salaire modifié avec succès', 'success');
        } else {
            throw new Error('Failed to update salary');
        }
    } catch (error) {
        showToast('Erreur lors de la modification', 'error');
    }
}

// ========================================
//   Modal Functions
// ========================================

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Close modal when clicking outside
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// ========================================
//   Utility Functions
// ========================================

function formatCurrency(amount) {
    return new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(amount);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('fr-FR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
    }).format(date);
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');

    toastMessage.textContent = message;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ========================================
//   Admin Functions
// ========================================

let adminPendingUsers = [];
let adminAllUsers = [];

async function loadAdminData() {
    try {
        const [pending, all] = await Promise.all([
            fetchPendingUsers(),
            fetchAllUsers()
        ]);
        adminPendingUsers = pending || [];
        adminAllUsers = all || [];
        updateAdminStats(adminPendingUsers, adminAllUsers);
    } catch (error) {
        console.error('Error loading admin data:', error);
    }
}

async function fetchPendingUsers() {
    try {
        const response = await fetch(`http://localhost:8080/auth/admin/pending`, {
            headers: getAuthHeaders()
        });

        if (response.status === 401) {
            logout();
            return [];
        }

        if (response.status === 403) {
            showToast('Accès non autorisé', 'error');
            return [];
        }

        const users = await response.json();
        updatePendingUsersTable(users);
        return users;
    } catch (error) {
        console.error('Error fetching pending users:', error);
        return [];
    }
}

async function fetchAllUsers() {
    try {
        const response = await fetch(`http://localhost:8080/auth/admin/users`, {
            headers: getAuthHeaders()
        });

        if (response.status === 401) {
            logout();
            return [];
        }

        if (response.status === 403) {
            return [];
        }

        const users = await response.json();
        updateAllUsersTable(users);
        return users;
    } catch (error) {
        console.error('Error fetching all users:', error);
        return [];
    }
}

function updatePendingUsersTable(users) {
    const tbody = document.getElementById('pending-users-table');
    if (!tbody) return;

    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-muted);">Aucune demande en attente</td></tr>';
        return;
    }

    tbody.innerHTML = users.map(user => `
        <tr>
            <td>${user.id}</td>
            <td>${user.username}</td>
            <td><span class="role-badge role-${user.role.toLowerCase()}">${user.role}</span></td>
            <td>
                <button class="btn-action edit" onclick="confirmUser(${user.id})">
                    Confirmer
                </button>
                <button class="btn-action delete" onclick="rejectUser(${user.id})">
                    Rejeter
                </button>
            </td>
        </tr>
    `).join('');
}

function updateAllUsersTable(users) {
    const tbody = document.getElementById('all-users-table');
    if (!tbody) return;

    tbody.innerHTML = users.map(user => {
        // Determine status display
        let statusClass = 'status-pending';
        let statusText = 'En attente';
        if (user.blocked) {
            statusClass = 'status-blocked';
            statusText = 'Bloqué';
        } else if (user.confirmed) {
            statusClass = 'status-active';
            statusText = 'Actif';
        }

        // Don't show block/unblock for admin users
        const isAdmin = user.role === 'ADMIN';
        const blockButton = isAdmin ? '' : (user.blocked
            ? `<button class="btn-action edit" onclick="unblockUser(${user.id})">Débloquer</button>`
            : `<button class="btn-action delete" onclick="blockUser(${user.id})">Bloquer</button>`);

        // Reset password button (not for admin)
        const resetButton = isAdmin ? '' : `<button class="btn-action" style="background: var(--accent-yellow); color: #000;" onclick="resetPassword(${user.id})">🔑 Reset</button>`;

        // Delete user button (not for admin)
        const deleteButton = isAdmin ? '' : `<button class="btn-action delete" onclick="deleteUser(${user.id})">🗑️ Suppr</button>`;

        return `
            <tr>
                <td>${user.id}</td>
                <td>${user.username}</td>
                <td><span class="role-badge role-${user.role.toLowerCase()}">${user.role}</span></td>
                <td>
                    <span class="status-badge ${statusClass}">
                        ${statusText}
                    </span>
                </td>
                <td>${blockButton} ${resetButton} ${deleteButton}</td>
            </tr>
        `;
    }).join('');
}

async function confirmUser(userId) {
    try {
        const response = await fetch(`http://localhost:8080/auth/admin/confirm/${userId}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            showToast('Utilisateur confirmé avec succès', 'success');
            loadAdminData();
        } else {
            showToast('Erreur lors de la confirmation', 'error');
        }
    } catch (error) {
        showToast('Erreur de connexion', 'error');
    }
}

async function rejectUser(userId) {
    if (!confirm('Êtes-vous sûr de vouloir rejeter cette demande ?')) return;

    try {
        const response = await fetch(`http://localhost:8080/auth/admin/reject/${userId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            showToast('Demande rejetée', 'success');
            loadAdminData();
        } else {
            showToast('Erreur lors du rejet', 'error');
        }
    } catch (error) {
        showToast('Erreur de connexion', 'error');
    }
}

async function blockUser(userId) {
    try {
        const response = await fetch(`http://localhost:8080/auth/admin/block/${userId}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            showToast('Utilisateur bloqué', 'success');
            loadAdminData();
        } else {
            showToast('Erreur lors du blocage', 'error');
        }
    } catch (error) {
        showToast('Erreur de connexion', 'error');
    }
}

async function unblockUser(userId) {
    try {
        const response = await fetch(`http://localhost:8080/auth/admin/unblock/${userId}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            showToast('Utilisateur débloqué', 'success');
            loadAdminData();
        } else {
            showToast('Erreur lors du déblocage', 'error');
        }
    } catch (error) {
        showToast('Erreur de connexion', 'error');
    }
}

async function deleteUser(userId) {
    if (!confirm('⚠️ ATTENTION: Cette action est irréversible!\n\nVoulez-vous vraiment supprimer cet utilisateur ?')) return;

    try {
        const response = await fetch(`http://localhost:8080/auth/admin/delete-user/${userId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            showToast('Utilisateur supprimé avec succès', 'success');
            loadAdminData();
        } else {
            const data = await response.json();
            showToast(data.error || 'Erreur lors de la suppression', 'error');
        }
    } catch (error) {
        showToast('Erreur de connexion', 'error');
    }
}

async function resetPassword(userId) {
    if (!confirm('Êtes-vous sûr de vouloir réinitialiser le mot de passe de cet utilisateur ?')) return;

    try {
        const response = await fetch(`http://localhost:8080/auth/admin/reset-password/${userId}`, {
            method: 'POST',
            headers: getAuthHeaders()
        });

        if (response.ok) {
            const data = await response.json();
            showPasswordModal(data.password);
            loadAdminData();
        } else {
            showToast('Erreur lors de la réinitialisation', 'error');
        }
    } catch (error) {
        showToast('Erreur de connexion', 'error');
    }
}

function showPasswordModal(password) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('reset-password-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'reset-password-modal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 480px; overflow: hidden;">
                <!-- Success Header with Gradient -->
                <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 30px; text-align: center; margin: -30px -30px 24px -30px;">
                    <div style="width: 70px; height: 70px; background: rgba(255,255,255,0.2); border-radius: 50%; margin: 0 auto 16px; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(10px);">
                        <span style="font-size: 36px;">✓</span>
                    </div>
                    <h3 style="color: white; font-size: 20px; font-weight: 600; margin: 0;">Mot de passe réinitialisé !</h3>
                    <p style="color: rgba(255,255,255,0.8); font-size: 14px; margin-top: 8px;">Le nouveau mot de passe temporaire a été généré</p>
                </div>
                
                <!-- Password Box -->
                <div style="background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.05)); border: 2px solid var(--accent-green); border-radius: 16px; padding: 20px; margin-bottom: 20px;">
                    <label style="display: block; font-size: 12px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">
                        🔑 Nouveau mot de passe
                    </label>
                    <div style="display: flex; gap: 12px; align-items: center;">
                        <input type="text" id="reset-password-value" readonly 
                            style="flex: 1; padding: 18px 20px; font-size: 22px; font-family: 'Courier New', monospace; 
                            background: var(--bg-primary); border: none; letter-spacing: 2px;
                            border-radius: 12px; color: var(--accent-green); font-weight: 700; text-align: center;
                            box-shadow: inset 0 2px 8px rgba(0,0,0,0.2);">
                        <button id="copy-pwd-btn" onclick="copyResetPassword()" 
                            style="padding: 18px 24px; border-radius: 12px; background: linear-gradient(135deg, var(--accent-purple), #6366f1);
                            color: white; border: none; cursor: pointer; font-weight: 600; font-size: 15px;
                            display: flex; align-items: center; gap: 8px; transition: all 0.3s ease;
                            box-shadow: 0 4px 15px rgba(139, 92, 246, 0.3);"
                            onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 20px rgba(139,92,246,0.4)'"
                            onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 15px rgba(139,92,246,0.3)'">
                            <span style="font-size: 18px;">📋</span> Copier
                        </button>
                    </div>
                </div>

                <!-- Warning Notice -->
                <div style="display: flex; align-items: flex-start; gap: 12px; padding: 16px; background: rgba(245, 158, 11, 0.1); border-radius: 12px; border: 1px solid rgba(245, 158, 11, 0.3); margin-bottom: 24px;">
                    <span style="font-size: 20px;">⚠️</span>
                    <div>
                        <p style="color: var(--text-primary); font-size: 14px; margin: 0 0 4px 0; font-weight: 500;">Important</p>
                        <p style="color: var(--text-muted); font-size: 13px; margin: 0;">L'utilisateur devra changer ce mot de passe lors de sa prochaine connexion.</p>
                    </div>
                </div>

                <!-- Close Button -->
                <button type="button" onclick="closeModal('reset-password-modal')" 
                    style="width: 100%; padding: 16px; border: none; border-radius: 12px; 
                    background: var(--bg-hover); color: var(--text-primary); font-size: 15px; 
                    font-weight: 600; cursor: pointer; transition: all 0.2s ease;"
                    onmouseover="this.style.background='var(--border-color)'"
                    onmouseout="this.style.background='var(--bg-hover)'">
                    Fermer
                </button>
            </div>
        `;
        document.body.appendChild(modal);
    }

    document.getElementById('reset-password-value').value = password;
    modal.classList.add('active');
}

function copyResetPassword() {
    const input = document.getElementById('reset-password-value');
    input.select();
    navigator.clipboard.writeText(input.value).then(() => {
        showToast('Mot de passe copié !', 'success');
    }).catch(() => {
        // Fallback for older browsers
        document.execCommand('copy');
        showToast('Mot de passe copié !', 'success');
    });
}

// ========================================
//   Password Change
// ========================================

async function changePassword(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    if (newPassword !== confirmPassword) {
        showToast('Les mots de passe ne correspondent pas', 'error');
        return;
    }

    if (newPassword.length < 6) {
        showToast('Le mot de passe doit contenir au moins 6 caractères', 'error');
        return;
    }

    const username = localStorage.getItem('username');
    if (!username) {
        showToast('Session expirée, veuillez vous reconnecter', 'error');
        return;
    }

    try {
        const token = localStorage.getItem('jwt_token');
        const response = await fetch('http://localhost:8080/auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? `Bearer ${token}` : '',
                'X-User-Name': username
            },
            body: JSON.stringify({
                currentPassword: currentPassword,
                newPassword: newPassword
            })
        });

        if (response.ok) {
            showToast('Mot de passe modifié avec succès', 'success');
            closeModal('password-modal');
            document.getElementById('password-form').reset();
            // Update localStorage if needed
            localStorage.setItem('must_change_password', 'false');
        } else {
            const data = await response.json();
            showToast(data.error || 'Erreur lors du changement de mot de passe', 'error');
        }
    } catch (error) {
        showToast('Erreur de connexion', 'error');
    }
}

// Update admin statistics cards
function updateAdminStats(pendingUsers, allUsers) {
    const totalEl = document.getElementById('admin-total-users');
    const pendingEl = document.getElementById('admin-pending-count');
    const blockedEl = document.getElementById('admin-blocked-count');

    if (totalEl) totalEl.textContent = allUsers.length;
    if (pendingEl) pendingEl.textContent = pendingUsers.length;
    if (blockedEl) {
        const blockedCount = allUsers.filter(u => u.blocked).length;
        blockedEl.textContent = blockedCount;
    }
}

// ========================================
//   Theme Toggle
// ========================================

function toggleTheme() {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');

    // Update chart colors if chart exists
    if (employeesChart) {
        updateChart();
    }
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
    }
}

// Initialize theme on load
document.addEventListener('DOMContentLoaded', loadTheme);

// ========================================
//   Employee Search
// ========================================

function searchEmployees() {
    const searchTerm = document.getElementById('employee-search')?.value.toLowerCase() || '';

    if (searchTerm === '') {
        filteredEmployees = [...employees];
    } else {
        filteredEmployees = employees.filter(emp => {
            const dept = departments.find(d => d.id === emp.departementId);
            const deptName = dept ? dept.nom.toLowerCase() : '';
            return emp.nom.toLowerCase().includes(searchTerm) ||
                emp.poste.toLowerCase().includes(searchTerm) ||
                deptName.includes(searchTerm);
        });
    }

    currentPage = 1;
    updateEmployeesTableWithPagination();
}

// ========================================
//   Pie Chart
// ========================================

function updateChart() {
    const canvas = document.getElementById('employees-chart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // Calculate employees per department
    const deptCounts = departments.map(dept => ({
        name: dept.nom,
        count: employees.filter(e => e.departementId === dept.id).length
    })).filter(d => d.count > 0);

    if (deptCounts.length === 0) {
        if (employeesChart) {
            employeesChart.destroy();
            employeesChart = null;
        }
        return;
    }

    const colors = [
        '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
        '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'
    ];

    const isLight = document.body.classList.contains('light-theme');
    const textColor = isLight ? '#1e293b' : '#ffffff';

    const data = {
        labels: deptCounts.map(d => d.name),
        datasets: [{
            data: deptCounts.map(d => d.count),
            backgroundColor: colors.slice(0, deptCounts.length),
            borderWidth: 0
        }]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'right',
                labels: {
                    color: textColor,
                    font: { size: 12 }
                }
            }
        }
    };

    if (employeesChart) {
        employeesChart.destroy();
    }

    employeesChart = new Chart(ctx, {
        type: 'pie',
        data: data,
        options: options
    });
}

// ========================================
//   Pagination
// ========================================

function updateEmployeesTableWithPagination() {
    const tbody = document.getElementById('employees-table');
    const isAdmin = localStorage.getItem('user_role') === 'ADMIN';
    const searchValue = document.getElementById('employee-search')?.value || '';

    // Use filtered employees only if there's an active search, otherwise use all employees
    const source = searchValue.trim() !== '' ? filteredEmployees : employees;

    const totalPages = Math.ceil(source.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const pageEmployees = source.slice(startIndex, endIndex);

    if (source.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">
                    ${document.getElementById('employee-search')?.value ? 'Aucun résultat trouvé.' : 'Aucun employé disponible.'}
                </td>
            </tr>
        `;
        updatePaginationControls(0, 0);
        return;
    }

    tbody.innerHTML = pageEmployees.map(emp => {
        const dept = departments.find(d => d.id === emp.departementId);
        const actionsHtml = isAdmin ? `
            <td>
                <button class="btn-action edit" onclick="editEmployee(${emp.id})">
                    Modifier
                </button>
                <button class="btn-action delete" onclick="deleteEmployee(${emp.id})">
                    Supprimer
                </button>
            </td>
        ` : '<td></td>';

        return `
            <tr>
                <td><span class="badge">#${emp.id}</span></td>
                <td><strong>${emp.nom}</strong></td>
                <td>${emp.poste}</td>
                <td>${dept ? dept.nom : 'N/A'}</td>
                ${actionsHtml}
            </tr>
        `;
    }).join('');

    updatePaginationControls(currentPage, totalPages);
}

function updatePaginationControls(current, total) {
    const container = document.getElementById('employees-pagination');
    if (!container) return;

    if (total <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = `
        <button onclick="goToPage(${current - 1})" ${current === 1 ? 'disabled' : ''}>
            &laquo; Préc
        </button>
    `;

    // Page numbers
    const maxVisible = 5;
    let start = Math.max(1, current - Math.floor(maxVisible / 2));
    let end = Math.min(total, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
        start = Math.max(1, end - maxVisible + 1);
    }

    if (start > 1) {
        html += `<button onclick="goToPage(1)">1</button>`;
        if (start > 2) html += `<span class="pagination-info">...</span>`;
    }

    for (let i = start; i <= end; i++) {
        html += `<button onclick="goToPage(${i})" class="${i === current ? 'active' : ''}">${i}</button>`;
    }

    if (end < total) {
        if (end < total - 1) html += `<span class="pagination-info">...</span>`;
        html += `<button onclick="goToPage(${total})">${total}</button>`;
    }

    html += `
        <button onclick="goToPage(${current + 1})" ${current === total ? 'disabled' : ''}>
            Suiv &raquo;
        </button>
    `;

    container.innerHTML = html;
}

function goToPage(page) {
    const searchValue = document.getElementById('employee-search')?.value || '';
    const source = searchValue.trim() !== '' ? filteredEmployees : employees;
    const totalPages = Math.ceil(source.length / itemsPerPage);

    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        updateEmployeesTableWithPagination();
    }
}

// Override the original updateEmployeesTable to use pagination
const originalUpdateEmployeesTable = updateEmployeesTable;
updateEmployeesTable = function () {
    filteredEmployees = [...employees];
    currentPage = 1;
    updateEmployeesTableWithPagination();
    updateChart();
};
