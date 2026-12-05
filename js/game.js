const gridEl = document.getElementById('puzzleGrid');
const winModal = document.getElementById('win-modal');
const quoteEl = document.getElementById('quote-text');

let tileState = [];
let cachedTileCanvases = [];
let selectedTileIndex = null;
let isWon = false;
let currentLevelIndex = 0;
let maxUnlockedLevel = 0;
let loadedImageCanvas = null;

function getUnlockStorageKey(passwordKey) {
    return passwordKey ? `${STORAGE_UNLOCK_KEY}_${passwordKey}` : STORAGE_UNLOCK_KEY;
}

function setActivePasswordProgress(passwordKey) {
    const storageKey = getUnlockStorageKey(passwordKey);
    maxUnlockedLevel = parseInt(localStorage.getItem(storageKey), 10) || 0;
    currentLevelIndex = 0;
    updateLevelButtonsUI();
}

function getLevelImageSrc(levelIndex) {
    const levelData = LEVELS[levelIndex];
    const profile = activePasswordKey && PASSWORD_PROFILES ? PASSWORD_PROFILES[activePasswordKey] : null;
    const baseFolder = (profile && profile.folder ? profile.folder : "images").replace(/\/+$/, "");
    const fileName = levelData && levelData.fileName ? levelData.fileName : `puzzle${levelIndex + 1}.jpg`;
    return encodeURI(`${baseFolder}/${fileName}`);
}

function updateLevelButtonsUI() {
    const buttons = document.querySelectorAll('.level-btn');
    buttons.forEach((btn, idx) => {
        btn.classList.remove('level-locked', 'level-active');

        if (idx > maxUnlockedLevel) {
            btn.classList.add('level-locked');
            btn.innerHTML = `${BENGALI_DIGITS[idx]} 🔒`;
        } else {
            btn.innerHTML = BENGALI_DIGITS[idx];
            if (idx === currentLevelIndex) {
                btn.classList.add('level-active');
            }
        }
    });
}

function selectLevel(index) {
    if (!isAuthenticated) return;

    if (index > maxUnlockedLevel) {
        playSound(220, 0.15, 'sawtooth');
        const buttons = document.querySelectorAll('.level-btn');
        const targetBtn = buttons[index];
        if (targetBtn) {
            targetBtn.classList.remove('animate-shake');
            void targetBtn.offsetWidth;
            targetBtn.classList.add('animate-shake');
        }
        return;
    }

    playSound(493.88, 0.1);
    loadLevel(index);
}

function nextLevel() {
    const nextIdx = currentLevelIndex + 1;
    if (nextIdx < LEVELS.length && nextIdx <= maxUnlockedLevel) {
        selectLevel(nextIdx);
    } else {
        selectLevel(0);
    }
}

function loadLevel(index) {
    currentLevelIndex = index;
    isWon = false;
    selectedTileIndex = null;
    winModal.classList.remove('scale-up');
    winModal.classList.add('scale-down');
    updateLevelButtonsUI();

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = getLevelImageSrc(currentLevelIndex);

    img.onload = () => {
        prepareImageCanvas(img);
        initAndShuffle();
    };

    img.onerror = () => {
        const fallbackCanvas = document.createElement('canvas');
        fallbackCanvas.width = 750;
        fallbackCanvas.height = 750;
        const fCtx = fallbackCanvas.getContext('2d');

        const grad = fCtx.createRadialGradient(375, 375, 50, 375, 375, 430);
        grad.addColorStop(0, '#be123c');
        grad.addColorStop(0.6, '#881337');
        grad.addColorStop(1, '#3b071e');
        fCtx.fillStyle = grad;
        fCtx.fillRect(0, 0, 750, 750);

        fCtx.strokeStyle = 'rgba(254, 205, 211, 0.35)';
        fCtx.lineWidth = 10;
        fCtx.strokeRect(25, 25, 700, 700);

        drawHeartShape(fCtx, 375, 215, 230, 'rgba(255, 255, 255, 0.08)', 1);

        fCtx.fillStyle = '#fecdd3';
        fCtx.font = 'bold 36px sans-serif';
        fCtx.textAlign = 'center';
        fCtx.fillText(`✨ ${LEVELS[currentLevelIndex].title} ✨`, 375, 265);

        drawHeartShape(fCtx, 375, 340, 92, '#f43f5e', 1);

        fCtx.fillStyle = '#ffffff';
        fCtx.font = 'bold 30px sans-serif';
        wrapText(fCtx, LEVELS[currentLevelIndex].captions[5], 375, 500, 600, 42);

        const fallbackImg = new Image();
        fallbackImg.src = fallbackCanvas.toDataURL();
        fallbackImg.onload = () => {
            prepareImageCanvas(fallbackImg);
            initAndShuffle();
        };
    };
}

function updateProgressCaption() {
    let matches = 0;
    for (let i = 0; i < tileState.length; i++) {
        if (tileState[i] === i) matches++;
    }

    const currentLevelData = LEVELS[currentLevelIndex];
    const totalCaptions = currentLevelData.captions.length;
    
    let captionIndex = Math.floor((matches / TOTAL_TILES) * (totalCaptions - 1));
    captionIndex = Math.min(Math.max(captionIndex, 0), totalCaptions - 1);

    quoteEl.innerText = currentLevelData.captions[captionIndex];
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (let n = 0; n < words.length; n++) {
        let testLine = line + words[n] + ' ';
        let metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line, x, currentY);
            line = words[n] + ' ';
            currentY += lineHeight;
        } else {
            line = testLine;
        }
    }
    ctx.fillText(line, x, currentY);
}

function prepareImageCanvas(image) {
    const size = 750;
    const pieceSize = size / GRID_SIZE;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.drawImage(image, 0, 0, size, size);
    loadedImageCanvas = canvas;

    // Pre-slice all 9 tile canvases once per level instead of redrawing every tap
    cachedTileCanvases = [];
    for (let i = 0; i < TOTAL_TILES; i++) {
        const origRow = Math.floor(i / GRID_SIZE);
        const origCol = i % GRID_SIZE;
        const tileCanvas = document.createElement('canvas');
        tileCanvas.width = pieceSize;
        tileCanvas.height = pieceSize;
        tileCanvas.className = "w-full h-full object-cover pointer-events-none block";
        const tCtx = tileCanvas.getContext('2d', { alpha: false });
        tCtx.drawImage(
            loadedImageCanvas,
            origCol * pieceSize, origRow * pieceSize, pieceSize, pieceSize,
            0, 0, pieceSize, pieceSize
        );
        cachedTileCanvases.push(tileCanvas);
    }
}

function initAndShuffle() {
    tileState = Array.from({ length: TOTAL_TILES }, (_, i) => i);

    let completelyShuffled = false;
    while (!completelyShuffled) {
        for (let i = tileState.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [tileState[i], tileState[j]] = [tileState[j], tileState[i]];
        }

        const anyOriginalPlaced = tileState.some((val, idx) => val === idx);
        if (!anyOriginalPlaced) {
            completelyShuffled = true;
        }
    }

    resizeFxCanvas();
    renderGrid();
    updateProgressCaption();
}

function renderGrid() {
    const frag = document.createDocumentFragment();

    for (let currentPos = 0; currentPos < tileState.length; currentPos++) {
        const originalIndex = tileState[currentPos];
        const tileDiv = document.createElement('div');
        const isCorrect = (originalIndex === currentPos);

        tileDiv.dataset.pos = currentPos;
        tileDiv.className = `relative w-full h-full rounded-md sm:rounded-lg overflow-hidden cursor-pointer ${
            isCorrect ? 'tile-color border border-rose-400/40' : 'tile-grayscale border border-white/10'
        } ${selectedTileIndex === currentPos ? 'tile-selected' : ''}`;

        if (cachedTileCanvases[originalIndex]) {
            tileDiv.appendChild(cachedTileCanvases[originalIndex]);
        }

        tileDiv.onclick = () => onTileClick(currentPos);
        frag.appendChild(tileDiv);
    }

    gridEl.replaceChildren(frag);
}

function onTileClick(clickedPos) {
    if (isWon || !isAuthenticated) return;

    if (selectedTileIndex === null) {
        selectedTileIndex = clickedPos;
        playSound(440, 0.08);
        renderGrid();
    } else if (selectedTileIndex === clickedPos) {
        selectedTileIndex = null;
        playSound(330, 0.08);
        renderGrid();
    } else {
        const pos1 = selectedTileIndex;
        const pos2 = clickedPos;

        [tileState[pos1], tileState[pos2]] = [tileState[pos2], tileState[pos1]];
        selectedTileIndex = null;

        playSound(587.33, 0.1, 'triangle');
        renderGrid();

        if (tileState[pos1] === pos1) triggerLoveParticles(pos1);
        if (tileState[pos2] === pos2) triggerLoveParticles(pos2);

        updateProgressCaption();
        checkWin();
    }
}

function checkWin() {
    const isCorrect = tileState.every((val, index) => val === index);
    if (isCorrect) {
        isWon = true;
        quoteEl.innerText = LEVELS[currentLevelIndex].captions[5];

        if (currentLevelIndex + 1 > maxUnlockedLevel && currentLevelIndex + 1 < LEVELS.length) {
            maxUnlockedLevel = currentLevelIndex + 1;
            localStorage.setItem(getUnlockStorageKey(activePasswordKey), maxUnlockedLevel.toString());
            updateLevelButtonsUI();
        }

        const levelNumber = currentLevelIndex + 1;
        const levelTitle = LEVELS[currentLevelIndex]?.title || `লেভেল ${levelNumber}`;
        const unlockedCount = Math.min(maxUnlockedLevel + 1, LEVELS.length);

        if (typeof sendLevelCompleteNotification === 'function') {
            sendLevelCompleteNotification(levelNumber, levelTitle, unlockedCount);
        }

        const winBtnText = winModal.querySelector('span');
        if (currentLevelIndex === LEVELS.length - 1) {
            winBtnText.innerText = 'আবার প্রথম থেকে খেলো 💖';
        } else {
            winBtnText.innerText = 'পরের ছবি আনলক হয়েছে 💖';
        }

        playSound(523.25, 0.15);
        setTimeout(() => playSound(659.25, 0.15), 150);
        setTimeout(() => playSound(783.99, 0.25), 300);

        setTimeout(() => {
            winModal.classList.remove('scale-down');
            winModal.classList.add('scale-up');
        }, 300);
    }
}

function previewOriginal() {
    if (isWon || !isAuthenticated) return;
    playSound(392, 0.1);
    const tempState = [...tileState];
    tileState = Array.from({ length: TOTAL_TILES }, (_, i) => i);
    renderGrid();

    setTimeout(() => {
        tileState = tempState;
        renderGrid();
        updateProgressCaption();
    }, 1200);
}

window.addEventListener('resize', () => {
    bgParticleCanvas.width = window.innerWidth;
    bgParticleCanvas.height = window.innerHeight;
    resizeFxCanvas();
}, { passive: true });

window.onload = () => {
    initBgParticles();
    startBgParticleLoop();
    updateLevelButtonsUI();
    passwordInput.focus();
};