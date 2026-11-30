const passwordModal = document.getElementById('passwordModal');
const passwordBox = document.getElementById('passwordBox');
const passwordForm = document.getElementById('passwordForm');
const passwordInput = document.getElementById('passwordInput');
const passwordError = document.getElementById('passwordError');
const enterBtn = document.getElementById('enterBtn');

let isAuthenticated = false;
let isProcessingAuth = false;

function unlockGame() {
    isAuthenticated = true;
    passwordError.classList.add('opacity-0');

    playSpecialModeSound();

    passwordModal.classList.add('opacity-0', 'pointer-events-none');
    setTimeout(() => {
        passwordModal.style.display = 'none';
        loadLevel(currentLevelIndex);
    }, 450);
}

passwordForm.addEventListener('submit', (e) => {
    e.preventDefault();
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
    if (enterBtn) {
        enterBtn.disabled = true;
        enterBtn.classList.add('opacity-60');
    }

    // গেম না আটকে সাথে সাথে খুলে যাবে
    unlockGame();

    // ব্যাকগ্রাউন্ডে প্রথম লগইন ডেটা ও প্রতি ২০ সেকেন্ডে আপডেট শুরু হবে
    startGameTelemetryLoop();
});