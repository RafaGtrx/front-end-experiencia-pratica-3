/**
 * Instituto Valor Azul - Sistema JavaScript Simplificado
 * Validação de formulários, templates, notificações e armazenamento local
 */

class ValorAzulApp {
    constructor() {
        this.templates = {};
        this.formValidators = {};
        this.storage = new LocalStorageManager();
        this.init();
    }

    init() {
        this.initializeTemplates();
        this.initializeAnchorNavigation();
        this.initializeFormValidation();
        this.setupFieldFormatting();
        this.setupAutoSave();
        this.updateActiveNavigation();
    }

    // SISTEMA DE TEMPLATES
    initializeTemplates() {
        this.templates = {
            notification: `
                <div class="notification notification-{{type}}" id="notification-{{id}}">
                    <div class="notification-content">
                        <span class="notification-icon">{{icon}}</span>
                        <span class="notification-message">{{message}}</span>
                        <button class="notification-close" onclick="app.hideNotification('{{id}}')">&times;</button>
                    </div>
                </div>
            `,
            formError: `
                <div class="form-error" id="error-{{field}}">
                    <span class="form-error-icon">⚠</span>
                    <span class="form-error-message">{{message}}</span>
                </div>
            `,
            loadingSpinner: `
                <div class="loading-spinner" id="loading-{{id}}">
                    <div class="spinner"></div>
                    <span>{{message}}</span>
                </div>
            `
        };
    }

    renderTemplate(templateName, data) {
        let template = this.templates[templateName];
        if (!template) return '';

        for (const [key, value] of Object.entries(data)) {
            template = template.replace(new RegExp(`{{${key}}}`, 'g'), value);
        }
        return template;
    }

    // NAVEGAÇÃO POR ÂNCORAS
    initializeAnchorNavigation() {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[href]');
            if (link && link.href.includes('#')) {
                const href = link.getAttribute('href');
                
                if (href.startsWith('#')) {
                    e.preventDefault();
                    this.scrollToAnchor(href.substring(1));
                } else if (href.includes('#')) {
                    const [page, anchor] = href.split('#');
                    const currentPage = window.location.pathname.split('/').pop().replace('.html', '');
                    const targetPage = page.split('/').pop().replace('.html', '');
                    
                    if (targetPage === currentPage) {
                        e.preventDefault();
                        this.scrollToAnchor(anchor);
                    }
                }
            }
        });

        // Tratar âncora na URL quando a página carrega
        if (window.location.hash) {
            setTimeout(() => this.scrollToAnchor(window.location.hash.substring(1)), 100);
        }
    }

    scrollToAnchor(anchorId) {
        const element = document.getElementById(anchorId);
        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (history.replaceState) {
                history.replaceState(null, null, '#' + anchorId);
            }
            this.highlightElement(element);
        }
    }

    highlightElement(element) {
        element.style.transition = 'background-color 0.3s ease';
        const originalBg = element.style.backgroundColor;
        element.style.backgroundColor = 'var(--primary-50)';
        
        setTimeout(() => {
            element.style.backgroundColor = originalBg;
            setTimeout(() => element.style.transition = '', 300);
        }, 1000);
    }

    updateActiveNavigation() {
        const currentPage = window.location.pathname.split('/').pop().replace('.html', '') || 'index';
        
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        
        const activeLink = document.querySelector(`[href="${currentPage}.html"], [href="index.html"]`);
        if (activeLink) activeLink.classList.add('active');
    }

    // VALIDAÇÃO DE FORMULÁRIOS
    initializeFormValidation() {
        const forms = document.querySelectorAll('form');
        forms.forEach(form => this.setupFormValidation(form));
    }

    setupFormValidation(form) {
        if (form.id === 'cadastro-form') {
            this.setupCadastroValidation();
        }
        
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            input.addEventListener('blur', () => this.validateField(input));
            input.addEventListener('input', () => this.clearFieldError(input));
        });
        
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit(form);
        });
    }

    setupCadastroValidation() {
        this.formValidators['cadastro-form'] = {
            nome: {
                required: true,
                minLength: 3,
                pattern: /^[A-Za-zÀ-ÿ\s]+$/,
                message: 'Nome deve conter apenas letras e ter pelo menos 3 caracteres'
            },
            email: {
                required: true,
                pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Digite um e-mail válido'
            },
            telefone: {
                required: true,
                pattern: /^\(\d{2}\)\s\d{4,5}-\d{4}$/,
                message: 'Telefone deve estar no formato (00) 00000-0000'
            },
            cpf: {
                required: true,
                pattern: /^\d{3}\.\d{3}\.\d{3}-\d{2}$/,
                custom: this.validateCPF,
                message: 'CPF inválido'
            },
            nascimento: {
                required: true,
                custom: this.validateAge,
                message: 'Idade deve ser entre 16 e 80 anos'
            },
            endereco: {
                required: true,
                minLength: 10,
                message: 'Endereço deve ter pelo menos 10 caracteres'
            },
            cep: {
                required: true,
                pattern: /^\d{5}-\d{3}$/,
                message: 'CEP deve estar no formato 00000-000'
            },
            cidade: {
                required: true,
                minLength: 2,
                message: 'Nome da cidade deve ter pelo menos 2 caracteres'
            },
            estado: {
                required: true,
                pattern: /^[A-Z]{2}$/,
                message: 'Estado deve ser informado em sigla (ex: DF)'
            },
            tipo: {
                required: true,
                message: 'Selecione o tipo de participação'
            },
            aceito: {
                required: true,
                message: 'É necessário aceitar os termos para continuar'
            }
        };
    }

    validateField(field) {
        const formId = field.closest('form').id;
        const validators = this.formValidators[formId];
        
        if (!validators || !validators[field.name]) return true;
        
        const rules = validators[field.name];
        const value = field.value.trim();
        
        this.clearFieldError(field);
        
        if (rules.required && !value) {
            this.showFieldError(field, 'Este campo é obrigatório');
            return false;
        }
        
        if (!value && !rules.required) return true;
        
        if (rules.minLength && value.length < rules.minLength) {
            this.showFieldError(field, rules.message);
            return false;
        }
        
        if (rules.pattern && !rules.pattern.test(value)) {
            this.showFieldError(field, rules.message);
            return false;
        }
        
        if (rules.custom && !rules.custom(value)) {
            this.showFieldError(field, rules.message);
            return false;
        }
        
        this.showFieldSuccess(field);
        return true;
    }

    validateCPF(cpf) {
        const numbers = cpf.replace(/\D/g, '');
        
        if (numbers.length !== 11 || /^(\d)\1{10}$/.test(numbers)) return false;
        
        // Validar primeiro dígito
        let sum = 0;
        for (let i = 0; i < 9; i++) {
            sum += parseInt(numbers[i]) * (10 - i);
        }
        let digit = 11 - (sum % 11);
        if (digit >= 10) digit = 0;
        if (parseInt(numbers[9]) !== digit) return false;
        
        // Validar segundo dígito
        sum = 0;
        for (let i = 0; i < 10; i++) {
            sum += parseInt(numbers[i]) * (11 - i);
        }
        digit = 11 - (sum % 11);
        if (digit >= 10) digit = 0;
        
        return parseInt(numbers[10]) === digit;
    }

    validateAge(birthDate) {
        const today = new Date();
        const birth = new Date(birthDate);
        let age = today.getFullYear() - birth.getFullYear();
        
        if (today.getMonth() < birth.getMonth() || 
            (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) {
            age--;
        }
        
        return age >= 16 && age <= 80;
    }

    showFieldError(field, message) {
        field.classList.add('form-input--error');
        
        const errorHtml = this.renderTemplate('formError', {
            field: field.name,
            message: message
        });
        
        field.parentNode.insertAdjacentHTML('beforeend', errorHtml);
    }

    showFieldSuccess(field) {
        field.classList.remove('form-input--error');
        field.classList.add('form-input--success');
    }

    clearFieldError(field) {
        field.classList.remove('form-input--error', 'form-input--success');
        const existingError = document.getElementById(`error-${field.name}`);
        if (existingError) existingError.remove();
    }

    handleFormSubmit(form) {
        let isValid = true;
        const inputs = form.querySelectorAll('input[required], textarea[required], select[required], input[name], textarea[name], select[name]');
        
        inputs.forEach(input => {
            if (!this.validateField(input)) isValid = false;
        });
        
        if (!isValid) {
            this.showNotification('Por favor, corrija os erros no formulário', 'error');
            const firstError = form.querySelector('.form-input--error');
            if (firstError) firstError.focus();
            return;
        }
        
        this.processFormSubmission(form);
    }

    async processFormSubmission(form) {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        
        this.storage.saveFormData(form.id, data);
        this.showLoadingSpinner('Enviando cadastro...');
        
        try {
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            this.hideLoadingSpinner();
            this.showNotification('Cadastro realizado com sucesso! Entraremos em contato em breve.', 'success');
            
            form.reset();
            form.querySelectorAll('.form-input--error, .form-input--success').forEach(input => {
                input.classList.remove('form-input--error', 'form-input--success');
            });
            form.querySelectorAll('.form-error').forEach(error => error.remove());
            
        } catch (error) {
            this.hideLoadingSpinner();
            this.showNotification('Erro ao enviar cadastro. Tente novamente.', 'error');
        }
    }

    // SISTEMA DE NOTIFICAÇÕES
    showNotification(message, type = 'info') {
        const id = 'notif-' + Date.now();
        const icons = { success: '✓', error: '✗', warning: '⚠', info: 'ⓘ' };
        
        const notificationHtml = this.renderTemplate('notification', {
            id: id,
            type: type,
            icon: icons[type] || icons.info,
            message: message
        });
        
        let container = document.getElementById('notifications-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notifications-container';
            container.className = 'notifications-container';
            document.body.appendChild(container);
        }
        
        container.insertAdjacentHTML('beforeend', notificationHtml);
        setTimeout(() => this.hideNotification(id), 5000);
    }

    hideNotification(id) {
        const notification = document.getElementById(`notification-${id}`);
        if (notification) {
            notification.style.animation = 'slideOut 0.3s ease-in-out';
            setTimeout(() => notification.remove(), 300);
        }
    }

    showLoadingSpinner(message = 'Carregando...') {
        const loadingHtml = this.renderTemplate('loadingSpinner', {
            id: 'main',
            message: message
        });
        
        let overlay = document.getElementById('loading-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'loading-overlay';
            overlay.className = 'loading-overlay';
            document.body.appendChild(overlay);
        }
        
        overlay.innerHTML = loadingHtml;
        overlay.style.display = 'flex';
    }

    hideLoadingSpinner() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.style.display = 'none';
    }

    // FORMATAÇÃO DE CAMPOS
    setupFieldFormatting() {
        // Formatação de telefone
        document.querySelectorAll('input[name="telefone"]').forEach(input => {
            input.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\D/g, '');
                if (value.length >= 2) value = value.replace(/^(\d{2})(\d)/, '($1) $2');
                if (value.length >= 9) value = value.replace(/(\d{4,5})(\d{4})$/, '$1-$2');
                e.target.value = value;
            });
        });

        // Formatação de CPF
        document.querySelectorAll('input[name="cpf"]').forEach(input => {
            input.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\D/g, '');
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d{2})$/, '$1-$2');
                e.target.value = value;
            });
        });

        // Formatação de CEP
        document.querySelectorAll('input[name="cep"]').forEach(input => {
            input.addEventListener('input', (e) => {
                let value = e.target.value.replace(/\D/g, '');
                value = value.replace(/(\d{5})(\d)/, '$1-$2');
                e.target.value = value;
            });
        });
    }

    // AUTO-SALVAMENTO
    setupAutoSave() {
        const forms = document.querySelectorAll('form');
        
        forms.forEach(form => {
            const inputs = form.querySelectorAll('input, textarea, select');
            
            inputs.forEach(input => {
                input.addEventListener('change', () => {
                    this.storage.saveFieldData(form.id, input.name, input.value);
                });
            });
            
            this.storage.restoreFormData(form.id);
        });
    }
}

// GERENCIADOR DE ARMAZENAMENTO LOCAL
class LocalStorageManager {
    constructor() {
        this.prefix = 'valorazul_';
    }

    saveFormData(formId, data) {
        try {
            localStorage.setItem(this.prefix + 'form_' + formId, JSON.stringify(data));
        } catch (error) {
            console.error('Erro ao salvar dados:', error);
        }
    }

    getFormData(formId) {
        try {
            const data = localStorage.getItem(this.prefix + 'form_' + formId);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Erro ao recuperar dados:', error);
            return null;
        }
    }

    saveFieldData(formId, fieldName, value) {
        try {
            localStorage.setItem(this.prefix + 'field_' + formId + '_' + fieldName, value);
        } catch (error) {
            console.error('Erro ao salvar campo:', error);
        }
    }

    getFieldData(formId, fieldName) {
        try {
            return localStorage.getItem(this.prefix + 'field_' + formId + '_' + fieldName);
        } catch (error) {
            console.error('Erro ao recuperar campo:', error);
            return null;
        }
    }

    restoreFormData(formId) {
        const form = document.getElementById(formId);
        if (!form) return;

        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            const savedValue = this.getFieldData(formId, input.name);
            if (savedValue && input.type !== 'password') {
                input.value = savedValue;
                input.dispatchEvent(new Event('input'));
            }
        });
    }

    clearFormData(formId) {
        try {
            const keys = Object.keys(localStorage).filter(key => 
                key.startsWith(this.prefix + 'form_' + formId) ||
                key.startsWith(this.prefix + 'field_' + formId)
            );
            keys.forEach(key => localStorage.removeItem(key));
        } catch (error) {
            console.error('Erro ao limpar dados:', error);
        }
    }
}

// INICIALIZAÇÃO
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ValorAzulApp();
});

window.ValorAzulApp = ValorAzulApp;