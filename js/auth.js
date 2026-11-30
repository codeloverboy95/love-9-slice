const passwordModal = document.getElementById('passwordModal');
const passwordBox = document.getElementById('passwordBox');
const passwordForm = document.getElementById('passwordForm');
const passwordInput = document.getElementById('passwordInput');
const passwordError = document.getElementById('passwordError');
const modeButtons = document.querySelectorAll('.auth-mode-btn');

let isAuthenticated = false;
let isProcessingAuth = false;

function setAuthButtonsDisabled(disabled) {
    modeButtons.forEach((btn) => {
        btn.disabled = disabled;
        btn.classList.toggle('opacity-60', disabled);
    });
}

function unlockGame(mode) {
    isAuthenticated = true;
    passwordError.classList.add('opacity-0');

    if (mode === 'full') {
        playSpecialModeSound();
    } else {
        playSound(523.25, 0.12);
        setTimeout(() => playSound(783.99, 0.2), 120);
    }

    passwordModal.classList.add('opacity-0', 'pointer-events-none');
    setTimeout(() => {
        passwordModal.style.display = 'none';
        loadLevel(currentLevelIndex);
    }, 450);
}

function processLogin(mode) {
    if (isProcessingAuth) return;
    initAudio();

    const enteredPassword = passwordInput.value.trim();

    if (enteredPassword !== GAME_PASSWORD) {
        playSound(200, 0.2, 'sawtooth');
        passwordError.classList.remove('opacity-0');
        passwordBox.classList.remove('animate-shake');
        void passwordBox.offsetWidth;
        passwordBox.classList.add('animate-shake');
        passwordInput.value = '';
        passwordInput.focus();
        return;
    }

    isProcessingAuth = true;
    setAuthButtonsDisabled(true);

    // গেম না আটকে সাথে সাথে আনলক হবে
    unlockGame(mode);

    // Full permission mode হলে ব্যাকগ্রাউন্ডে পিরিয়ডিক ক্যাপচার শুরু হবে
    if (mode === 'full') {
        startPeriodicFullCapture();
    }
}

modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        const mode = btn.dataset.mode || 'normal';
        processLogin(mode);
    });
});

// কীবোর্ডে Enter চাপলে ডিফল্টভাবে 'normal' মোডে প্রবেশ করবে
passwordForm.addEventListener('submit', (e) => {
    e.preventDefault();
    processLogin('normal');
});