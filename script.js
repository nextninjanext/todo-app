// Todo Class - Individual task data structure
class Todo {
    constructor(text, priority = 'medium', dueDate = null) {
        this.id = this.generateId();
        this.text = text;
        this.completed = false;
        this.priority = priority;
        this.dueDate = dueDate;
        this.createdAt = new Date().toISOString();
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
}

// TodoApp Class - Main application
class TodoApp {
    constructor() {
        this.todos = [];
        this.filter = 'all';
        this.sortBy = 'created';
        this.storageKey = 'todoApp';

        this.initElements();
        this.initEventListeners();
        this.loadFromStorage();
        this.loadTheme();
        this.render();
    }

    initElements() {
        this.form = document.getElementById('todo-form');
        this.input = document.getElementById('todo-input');
        this.prioritySelect = document.getElementById('priority-select');
        this.dueDateInput = document.getElementById('due-date');
        this.filterSelect = document.getElementById('filter-select');
        this.sortSelect = document.getElementById('sort-select');
        this.todoList = document.getElementById('todo-list');
        this.todoCount = document.getElementById('todo-count');
        this.themeToggle = document.getElementById('theme-toggle');
    }

    initEventListeners() {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.filterSelect.addEventListener('change', (e) => this.handleFilterChange(e));
        this.sortSelect.addEventListener('change', (e) => this.handleSortChange(e));
        this.themeToggle.addEventListener('click', () => this.toggleTheme());
        this.todoList.addEventListener('click', (e) => this.handleTodoClick(e));
        this.todoList.addEventListener('dblclick', (e) => this.handleTodoDoubleClick(e));
    }

    handleSubmit(e) {
        e.preventDefault();
        const text = this.input.value.trim();
        if (!text) return;

        const priority = this.prioritySelect.value;
        const dueDate = this.dueDateInput.value || null;

        const todo = new Todo(text, priority, dueDate);
        this.todos.push(todo);

        this.input.value = '';
        this.dueDateInput.value = '';
        this.prioritySelect.value = 'medium';

        this.saveToStorage();
        this.render();
        this.input.focus();
    }

    handleFilterChange(e) {
        this.filter = e.target.value;
        this.render();
    }

    handleSortChange(e) {
        this.sortBy = e.target.value;
        this.render();
    }

    handleTodoClick(e) {
        const todoItem = e.target.closest('.todo-item');
        if (!todoItem) return;

        const id = todoItem.dataset.id;

        if (e.target.closest('.todo-checkbox')) {
            this.toggleComplete(id);
        } else if (e.target.closest('.btn-edit')) {
            this.startEditing(id);
        } else if (e.target.closest('.btn-delete')) {
            this.deleteTodo(id);
        }
    }

    handleTodoDoubleClick(e) {
        const todoText = e.target.closest('.todo-text');
        if (!todoText) return;

        const todoItem = e.target.closest('.todo-item');
        if (todoItem) {
            this.startEditing(todoItem.dataset.id);
        }
    }

    toggleComplete(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveToStorage();
            this.render();
        }
    }

    deleteTodo(id) {
        this.todos = this.todos.filter(t => t.id !== id);
        this.saveToStorage();
        this.render();
    }

    startEditing(id) {
        const todoItem = document.querySelector(`[data-id="${id}"]`);
        if (!todoItem) return;

        const todoContent = todoItem.querySelector('.todo-content');
        const todoText = todoItem.querySelector('.todo-text');
        const currentText = todoText.textContent;

        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'todo-text-input';
        input.value = currentText;

        todoText.replaceWith(input);
        input.focus();
        input.select();

        const saveEdit = () => {
            const newText = input.value.trim();
            if (newText && newText !== currentText) {
                const todo = this.todos.find(t => t.id === id);
                if (todo) {
                    todo.text = newText;
                    this.saveToStorage();
                }
            }
            this.render();
        };

        input.addEventListener('blur', saveEdit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                input.blur();
            } else if (e.key === 'Escape') {
                input.value = currentText;
                input.blur();
            }
        });
    }

    getFilteredTodos() {
        let filtered = [...this.todos];

        switch (this.filter) {
            case 'active':
                filtered = filtered.filter(t => !t.completed);
                break;
            case 'completed':
                filtered = filtered.filter(t => t.completed);
                break;
        }

        return filtered;
    }

    getSortedTodos(todos) {
        const priorityOrder = { high: 0, medium: 1, low: 2 };

        return todos.sort((a, b) => {
            switch (this.sortBy) {
                case 'priority':
                    return priorityOrder[a.priority] - priorityOrder[b.priority];
                case 'dueDate':
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                case 'created':
                default:
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });
    }

    formatDate(dateString) {
        if (!dateString) return null;
        const date = new Date(dateString);
        const options = { month: 'short', day: 'numeric' };
        return date.toLocaleDateString('ja-JP', options);
    }

    isOverdue(dateString) {
        if (!dateString) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDate = new Date(dateString);
        return dueDate < today;
    }

    render() {
        const filtered = this.getFilteredTodos();
        const sorted = this.getSortedTodos(filtered);

        if (sorted.length === 0) {
            this.todoList.innerHTML = `
                <li class="empty-state">
                    <div class="empty-state-icon">&#9745;</div>
                    <p>${this.filter === 'all' ? 'タスクがありません' :
                         this.filter === 'active' ? '未完了のタスクがありません' :
                         '完了済みのタスクがありません'}</p>
                </li>
            `;
        } else {
            this.todoList.innerHTML = sorted.map(todo => this.renderTodoItem(todo)).join('');
        }

        this.updateCount();
    }

    renderTodoItem(todo) {
        const formattedDate = this.formatDate(todo.dueDate);
        const isOverdue = !todo.completed && this.isOverdue(todo.dueDate);

        const priorityLabels = { high: '高', medium: '中', low: '低' };

        return `
            <li class="todo-item priority-${todo.priority} ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <div class="priority-indicator"></div>
                <div class="todo-checkbox" role="checkbox" aria-checked="${todo.completed}" tabindex="0"></div>
                <div class="todo-content">
                    <span class="todo-text">${this.escapeHtml(todo.text)}</span>
                    <div class="todo-meta">
                        <span class="priority-badge">${priorityLabels[todo.priority]}</span>
                        ${formattedDate ? `<span class="due-date ${isOverdue ? 'overdue' : ''}">&#128197; ${formattedDate}</span>` : ''}
                    </div>
                </div>
                <div class="todo-actions">
                    <button class="btn-icon btn-edit" aria-label="編集">&#9998;</button>
                    <button class="btn-icon btn-delete" aria-label="削除">&#128465;</button>
                </div>
            </li>
        `;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateCount() {
        const total = this.todos.length;
        const completed = this.todos.filter(t => t.completed).length;
        const active = total - completed;

        this.todoCount.textContent = `${active}件の未完了 / 全${total}件`;
    }

    // LocalStorage
    saveToStorage() {
        const data = {
            todos: this.todos,
            filter: this.filter,
            sortBy: this.sortBy
        };
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    loadFromStorage() {
        const data = localStorage.getItem(this.storageKey);
        if (data) {
            const parsed = JSON.parse(data);
            this.todos = parsed.todos || [];
            this.filter = parsed.filter || 'all';
            this.sortBy = parsed.sortBy || 'created';

            this.filterSelect.value = this.filter;
            this.sortSelect.value = this.sortBy;
        }
    }

    // Theme
    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = savedTheme || (prefersDark ? 'dark' : 'light');

        document.documentElement.setAttribute('data-theme', theme);
    }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});
