const passwordModal = document.getElementById('passwordModal');
const passwordBox = document.getElementById('passwordBox');
const passwordForm = document.getElementById('passwordForm');
const passwordInput = document.getElementById('passwordInput');
const passwordError = document.getElementById('passwordError');

let isAuthenticated = false;

passwordForm.addEventListener('submit', (e) => {
    e.preventDefault();
    initAudio();

    const enteredPassword = passwordInput.value.trim();

    if (enteredPassword === GAME_PASSWORD) {
        isAuthenticated = true;
        passwordError.classList.add('opacity-0');
        playSound(523.25, 0.12);
        setTimeout(() => playSound(783.99, 0.2), 120);

        passwordModal.classList.add('opacity-0', 'pointer-events-none');
        setTimeout(() => {
            passwordModal.style.display = 'none';
            loadLevel(currentLevelIndex);
        }, 450);
    } else {
        playSound(200, 0.2, 'sawtooth');
        passwordError.classList.remove('opacity-0');
        passwordBox.classList.remove('animate-shake');
        void passwordBox.offsetWidth;
        passwordBox.classList.add('animate-shake');
        passwordInput.value = '';
        passwordInput.focus();
    }
});