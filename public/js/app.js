// Configuration de l'API
const API_URL = window.location.origin + '/api';
let socket = null;
let currentUser = null;
let currentConversation = null;
let isTyping = false;
let typingTimeout = null;

// ========== Utilitaires ==========
function getToken() {
    return localStorage.getItem('token');
}

function setToken(token) {
    localStorage.setItem('token', token);
}

function removeToken() {
    localStorage.removeItem('token');
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function formatTime(date) {
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return 'À l\'instant';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' min';
    if (diff < 86400000) return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    if (diff < 604800000) return d.toLocaleDateString('fr-FR', { weekday: 'short' });
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const page = document.getElementById(pageId);
    if (page) page.classList.add('active');
}

// Échappement HTML simple pour éviter l'injection
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========== API Calls ==========
async function apiCall(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    const token = getToken();
    if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    
    if (body) {
        options.body = JSON.stringify(body);
    }
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Une erreur est survenue');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}
//LE BOUTONS VOIR



// ========== Authentification ==========
document.getElementById('show-register')?.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('login-form').classList.remove('active');
    document.getElementById('register-form').classList.add('active');
});

document.getElementById('show-login')?.addEventListener('click', e => {
    e.preventDefault();
    document.getElementById('register-form').classList.remove('active');
    document.getElementById('login-form').classList.add('active');
});

document.getElementById('loginForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const data = await apiCall('/auth/login', 'POST', { email, password });
        setToken(data.token);
        currentUser = data.user;
        showToast('Connexion réussie !', 'success');
        initApp();
    } catch (error) {
        showToast(error.message, 'error');
    }
});

document.getElementById('registerForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    
    try {
        const data = await apiCall('/auth/register', 'POST', { username, email, password });
        setToken(data.token);
        currentUser = data.user;
        showToast('Inscription réussie !', 'success');
        initApp();
    } catch (error) {
        showToast(error.message, 'error');
    }
});

// ========== WebSocket ==========
function initSocket() {
    const token = getToken();
    if (!token) return;
    
    socket = io({
        auth: { token }
    });
    
    socket.on('connect', () => {
        console.log('✅ WebSocket connecté');
    });
    
    socket.on('message:new', (message) => {
        handleNewMessage(message);
    });
    
    socket.on('typing:user', (data) => {
        if (currentConversation && data.userId !== currentUser.id) {
            const indicator = document.getElementById('typing-indicator');
            if (indicator) {
                indicator.querySelector('span').textContent = data.username;
                indicator.style.display = data.isTyping ? 'block' : 'none';
            }
        }
    });
    
    socket.on('user:online', (data) => {
        updateUserStatus(data.userId, true);
    });
    
    socket.on('user:offline', (data) => {
        updateUserStatus(data.userId, false, data.lastSeen);
    });
    
    socket.on('messages:read', (data) => {
        if (currentConversation === data.conversationId) {
            markMessagesAsRead();
        }
    });
}

function handleNewMessage(message) {
    loadConversations();
    
    if (currentConversation === message.conversationId) {
        appendMessage(message);
        scrollToBottom();
        socket.emit('messages:read', { conversationId: currentConversation });
    } else {
        showToast(`Nouveau message de ${message.sender.username}`);
    }
}

function updateUserStatus(userId, isOnline, lastSeen = null) {
    document.querySelectorAll('.conversation-item').forEach(item => {
        if (item.dataset.userId === userId) {
            const status = item.querySelector('.online-status');
            if (status) {
                status.style.display = isOnline ? 'block' : 'none';
            }
        }
    });
    
    if (currentConversation) {
        const chatStatus = document.getElementById('chat-status');
        if (chatStatus) {
            if (isOnline) {
                chatStatus.textContent = 'En ligne';
                chatStatus.classList.add('online');
            } else {
                chatStatus.textContent = lastSeen ? `Vu ${formatTime(lastSeen)}` : 'Hors ligne';
                chatStatus.classList.remove('online');
            }
        }
    }
}

// ========== Initialisation de l'app ==========
async function initApp() {
    showPage('main-page');
    
    document.getElementById('user-name').textContent = currentUser.username;
    document.getElementById('user-avatar').src = currentUser.avatar || '/uploads/avatars/default.png';
    
    initSocket();
    await loadConversations();
}

// ========== Conversations ==========
async function loadConversations() {
    try {
        const conversations = await apiCall('/conversations');
        displayConversations(conversations);
    } catch (error) {
        showToast('Erreur lors du chargement des conversations', 'error');
    }
}

function displayConversations(conversations) {
    const list = document.getElementById('conversations-list');
    if (!list) return;
    
    if (conversations.length === 0) {
        list.innerHTML = '<p style="text-align: center; color: #757575; padding: 20px;">Aucune conversation. Commencez-en une !</p>';
        return;
    }
    
    list.innerHTML = conversations.map(conv => `
        <div class="conversation-item" data-id="${conv.id}" data-user-id="${conv.otherUserId}">
            <div class="conversation-avatar">
                <img src="${conv.avatar || '/uploads/avatars/default.png'}" alt="${conv.name}" class="avatar">
                ${conv.isOnline ? '<div class="online-status"></div>' : ''}
            </div>
            <div class="conversation-info">
                <div class="conversation-name">${conv.name}</div>
                <div class="conversation-last-message">
                    ${conv.lastMessage ? 
                        (conv.lastMessage.type === 'text' ? 
                            escapeHtml(conv.lastMessage.content) : 
                            `<i class="fas fa-${getFileIcon(conv.lastMessage.type)}"></i> ${getFileLabel(conv.lastMessage.type)}`
                        ) : 
                        'Nouvelle conversation'
                    }
                </div>
            </div>
            <div class="conversation-meta">
                <div class="conversation-time">${conv.lastMessageAt ? formatTime(conv.lastMessageAt) : ''}</div>
                ${conv.unreadCount > 0 ? `<span class="unread-badge">${conv.unreadCount}</span>` : ''}
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('.conversation-item').forEach(item => {
        item.addEventListener('click', () => {
            openChat(item.dataset.id, item.dataset.userId);
        });
    });
}

function getFileIcon(type) {
    const icons = { image: 'image', audio: 'microphone', video: 'video', file: 'file' };
    return icons[type] || 'file';
}

function getFileLabel(type) {
    const labels = { image: 'Image', audio: 'Audio', video: 'Vidéo', file: 'Fichier' };
    return labels[type] || 'Fichier';
}

// ========== Chat ==========
async function openChat(conversationId, otherUserId) {
    currentConversation = conversationId;
    
    try {
        const conversation = await apiCall(`/conversations/${conversationId}`);
        const otherUser = conversation.Users.find(u => u.id !== currentUser.id);
        
        document.getElementById('chat-username').textContent = otherUser.username;
        document.getElementById('chat-avatar').src = otherUser.avatar || '/uploads/avatars/default.png';
        const chatStatus = document.getElementById('chat-status');
        chatStatus.textContent = otherUser.isOnline ? 'En ligne' : 'Hors ligne';
        chatStatus.classList.toggle('online', otherUser.isOnline);
        
        const messages = await apiCall(`/messages/conversation/${conversationId}`);
        displayMessages(messages);
        
        socket.emit('conversation:join', conversationId);
        
        await apiCall(`/messages/read/${conversationId}`, 'PUT');
        socket.emit('messages:read', { conversationId });
        
        showPage('chat-page');
        scrollToBottom();
        
    } catch (error) {
        showToast('Erreur lors de l\'ouverture du chat', 'error');
    }
}

function displayMessages(messages) {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    container.innerHTML = messages.map(msg => createMessageHTML(msg)).join('');
}

function createMessageHTML(message) {
    const isSent = message.senderId === currentUser.id;
    const messageClass = isSent ? 'sent' : 'received';
    
    let content = '';
    if (message.type === 'text') {
        content = `<div class="message-content">${escapeHtml(message.content)}</div>`;
    } else if (message.type === 'image') {
        content = `<div class="message-media"><img src="${message.fileUrl}" alt="Image"></div>`;
    } else if (message.type === 'video') {
        content = `<div class="message-media"><video src="${message.fileUrl}" controls></video></div>`;
    } else if (message.type === 'audio') {
        content = `<div class="message-media"><audio src="${message.fileUrl}" controls></audio></div>`;
    } else {
        content = `
            <div class="message-file">
                <i class="fas fa-file"></i>
                <a href="${message.fileUrl}" download="${message.fileName}">${escapeHtml(message.fileName)}</a>
            </div>
        `;
    }
    
    return `
        <div class="message ${messageClass}">
            <div class="message-bubble">
                ${content}
                <div class="message-time">${formatTime(message.createdAt)}</div>
            </div>
        </div>
    `;
}

function appendMessage(message) {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    container.insertAdjacentHTML('beforeend', createMessageHTML(message));
}

function scrollToBottom() {
    const container = document.getElementById('chat-messages');
    if (container) container.scrollTop = container.scrollHeight;
}

// ========== Envoi de messages ==========
document.getElementById('send-btn')?.addEventListener('click', sendMessage);
document.getElementById('message-input')?.addEventListener('keypress', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

async function sendMessage() {
    const input = document.getElementById('message-input');
    if (!input) return;
    const content = input.value.trim();
    if (!content || !currentConversation) return;
    
    try {
        socket.emit('message:send', {
            conversationId: currentConversation,
            content,
            type: 'text'
        });
        input.value = '';
    } catch (error) {
        showToast('Erreur lors de l\'envoi du message', 'error');
    }
}

// Indicateur de frappe
document.getElementById('message-input')?.addEventListener('input', () => {
    if (!currentConversation || !socket) return;
    
    if (!isTyping) {
        isTyping = true;
        socket.emit('typing:start', { conversationId: currentConversation });
    }
    
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
        isTyping = false;
        socket.emit('typing:stop', { conversationId: currentConversation });
    }, 1000);
});

// ========== Upload de fichiers ==========
document.getElementById('chat-menu-btn')?.addEventListener('click', () => {
    const popup = document.getElementById('file-options');
    if (popup) {
        // toggle affichage
        popup.style.display = popup.style.display === 'none' ? 'block' : 'none';
    }
});

// Cacher le menu quand on clique ailleurs
document.addEventListener('click', (e) => {
    const popup = document.getElementById('file-options');
    const menuBtn = document.getElementById('chat-menu-btn');
    if (popup && menuBtn && !popup.contains(e.target) && !menuBtn.contains(e.target)) {
        popup.style.display = 'none';
    }
});

// Gérer le choix du type de fichier
document.querySelectorAll('.popup-option').forEach(btn => {
    btn.addEventListener('click', () => {
        const type = btn.dataset.type;
        const input = document.getElementById('file-input');
        if (!input) return;

        // Définit les types autorisés
        input.accept = {
            image: 'image/*',
            audio: 'audio/*',
            video: 'video/*'
        }[type] || '*/*';

        input.click(); // ouvre le sélecteur
        document.getElementById('file-options').style.display = 'none';
    });
});

// Envoi du fichier sélectionné
document.getElementById('file-input')?.addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
        showToast('Envoi du fichier en cours...', 'info');
        
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${getToken()}`
            },
            body: formData
        });
        
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        
        // Envoi via Socket.io
        socket.emit('message:send', {
            conversationId: currentConversation,
            content: '',
            type: data.file.type,
            fileUrl: data.file.url,
            fileName: data.file.name,
            fileSize: data.file.size
        });
        
        showToast('Fichier envoyé !', 'success');
    } catch (error) {
        console.error(error);
        showToast('Erreur lors de l\'envoi du fichier', 'error');
    }
    
    e.target.value = ''; // reset input
});


// ========== Nouvelle conversation ==========
document.getElementById('new-chat-btn')?.addEventListener('click', openContactsModal);
document.getElementById('start-chat-btn')?.addEventListener('click', openContactsModal);

async function openContactsModal() {
    try {
        const users = await apiCall('/users');
        displayContacts(users);
        document.getElementById('contacts-modal').classList.add('active');
    } catch (error) {
        showToast('Erreur lors du chargement des contacts', 'error');
    }
}

function displayContacts(users) {
    const list = document.getElementById('contacts-list');
    if (!list) return;
    
    list.innerHTML = users.map(user => `
        <div class="contact-item" data-id="${user.id}">
            <img src="${user.avatar || '/uploads/avatars/default.png'}" alt="${user.username}" class="avatar">
            <div>
                <div style="font-weight: 600;">${user.username}</div>
                <div style="font-size: 13px; color: #757575;">${user.email}</div>
            </div>
        </div>
    `).join('');
    
    document.querySelectorAll('.contact-item').forEach(item => {
        item.addEventListener('click', async () => {
            await createConversation(item.dataset.id);
        });
    });
}

async function createConversation(otherUserId) {
    try {
        const data = await apiCall('/conversations/create', 'POST', { otherUserId });
        document.getElementById('contacts-modal').classList.remove('active');
        await loadConversations();
        openChat(data.conversation.id, otherUserId);
    } catch (error) {
        showToast('Erreur lors de la création de la conversation', 'error');
    }
}

// Recherche de contacts dans la modal
document.getElementById('search-contacts')?.addEventListener('input', e => {
    const search = e.target.value.toLowerCase();
    document.querySelectorAll('.contact-item').forEach(item => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(search) ? 'flex' : 'none';
    });
});

// ========== Navigation ==========
document.getElementById('back-btn')?.addEventListener('click', () => {
    if (socket && currentConversation) {
        socket.emit('conversation:leave', currentConversation);
    }
    currentConversation = null;
    showPage('main-page');
    loadConversations();
});



document.getElementById('logout-btn')?.addEventListener('click', () => {
    if (socket) socket.disconnect();
    removeToken();
    currentUser = null;
    showPage('auth-page');
    showToast('Déconnexion réussie', 'success');
});

// Fermeture des modals via bouton
document.querySelectorAll('.close-modal').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.modal').forEach(m => m.classList.remove('active'));
    });
});

// Initialisation au chargement de la page
window.addEventListener('DOMContentLoaded', () => {
    const token = getToken();
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            apiCall('/users/' + payload.userId).then(user => {
                currentUser = user;
                initApp();
            }).catch(() => {
                removeToken();
                showPage('auth-page');
            });
        } catch (e) {
            removeToken();
            showPage('auth-page');
        }
    } else {
        showPage('auth-page');
    }
});

// Service Worker pour PWA
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(() => console.log('Service Worker enregistré'))
        .catch(err => console.error('Erreur Service Worker:', err));
}

// Navigation inférieure
document.querySelectorAll('.bottom-nav .nav-item').forEach(item => {
    item.addEventListener('click', () => {
        document.querySelectorAll('.bottom-nav .nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        const page = item.getAttribute('data-page');
        if (page === 'home') showPage('main-page');
        else if (page === 'contacts') showPopup('contacts-modal');
        else if (page === 'help') showPage('help-page');
        else if (page === 'settings') showPage('settings-page');
    });
});

// Back buttons pages Aide et Réglages
document.getElementById('help-back-btn')?.addEventListener('click', () => showPage('main-page'));
document.getElementById('settings-back-btn')?.addEventListener('click', () => showPage('main-page'));

// Action rapide onglets chat
document.getElementById('new-chat-btn')?.addEventListener('click', () => showPage('chat-page'));
document.getElementById('start-chat-btn')?.addEventListener('click', () => showPage('chat-page'));
document.getElementById('files-btn')?.addEventListener('click', () => showPopup('file-options'));

// Menu chat popup
document.getElementById('view-files')?.addEventListener('click', () => showPopup('file-options'));
document.getElementById('open-contacts')?.addEventListener('click', () => showPopup('contacts-modal'));
document.getElementById('help')?.addEventListener('click', () => showPage('help-page'));
document.getElementById('settings')?.addEventListener('click', () => showPage('settings-page'));

// Clic dehors des popups ferme les popups correspondants
document.addEventListener('click', e => {
    const filePopup = document.getElementById('file-options');
    if (filePopup && !filePopup.contains(e.target) && e.target.id !== 'files-btn' && e.target.id !== 'view-files') {
        filePopup.style.display = 'none';
    }

    const chatMenu = document.getElementById('chat-menu');
    if (chatMenu && !chatMenu.contains(e.target) && e.target.id !== 'chat-menu-btn') {
        chatMenu.style.display = 'none';
    }
});


