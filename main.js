// DOM elementleri
const body = document.body;
const startBtn = document.getElementById('startBtn');
const resetStatsBtn = document.getElementById('resetStatsBtn');
const statusMessage = document.getElementById('statusMessage');
const lastResultEl = document.getElementById('lastResult');
const bestResultEl = document.getElementById('bestResult');
const avgResultEl = document.getElementById('avgResult');
const attemptCountEl = document.getElementById('attemptCount');
const resultsList = document.getElementById('resultsList');
const toast = document.getElementById('toast');

// Oyun değişkenleri
let gameState = {
    isWaiting: false,        // Bekleme aşamasında mı?
    isRed: false,            // Ekran kırmızı mı?
    startTime: 0,            // Başlangıç zamanı
    timeoutId: null,         // setTimeout ID'si
    canClick: true           // Tıklama yapılabilir mi?
};

// İstatistikler
let results = [];

// LocalStorage'dan verileri yükle
function loadStats() {
    try {
        const saved = localStorage.getItem('reflexResults');
        if (saved) {
            results = JSON.parse(saved);
            // Eski sonuçları temizle (son 10)
            if (results.length > 10) {
                results = results.slice(0, 10);
            }
        }
    } catch (e) {
        console.log('Veri yüklenemedi:', e);
        results = [];
    }
    updateStats();
}

// İstatistikleri kaydet
function saveStats() {
    try {
        localStorage.setItem('reflexResults', JSON.stringify(results));
    } catch (e) {
        console.log('Veri kaydedilemedi:', e);
    }
}

// İstatistikleri güncelle
function updateStats() {
    // Sonuç sayısı
    attemptCountEl.textContent = results.length;
    
    if (results.length === 0) {
        lastResultEl.textContent = '---';
        bestResultEl.textContent = '---';
        avgResultEl.textContent = '---';
        updateResultsList();
        return;
    }
    
    // Son sonuç
    lastResultEl.textContent = results[0] + 'ms';
    
    // En iyi sonuç
    const best = Math.min(...results);
    bestResultEl.textContent = best + 'ms';
    
    // Ortalama
    const total = results.reduce((sum, time) => sum + time, 0);
    const avg = Math.round(total / results.length);
    avgResultEl.textContent = avg + 'ms';
    
    updateResultsList();
}

// Sonuç listesini güncelle
function updateResultsList() {
    if (results.length === 0) {
        resultsList.innerHTML = '<li class="empty-message">Henüz sonuç yok</li>';
        return;
    }
    
    const bestTime = Math.min(...results);
    let html = '';
    
    results.slice(0, 5).forEach((time, index) => {
        let className = '';
        if (time === bestTime) {
            className = 'best-result';
        } else if (time > 400) { // 400ms üzeri yavaş tepki
            className = 'slow-result';
        }
        
        html += `<li class="${className}">
            <span>${index + 1}. deneme</span>
            <strong>${time}ms</strong>
        </li>`;
    });
    
    resultsList.innerHTML = html;
}

// Toast mesajı göster
function showToast(message, type = 'warning') {
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 1500);
}

// Oyunu sıfırla
function resetGame() {
    if (gameState.timeoutId) {
        clearTimeout(gameState.timeoutId);
        gameState.timeoutId = null;
    }
    
    gameState.isWaiting = false;
    gameState.isRed = false;
    gameState.canClick = true;
    gameState.startTime = 0;
    
    body.classList.remove('red');
    startBtn.disabled = false;
    statusMessage.textContent = 'BAŞLAT butonuna tıkla';
    statusMessage.className = 'status-message waiting';
}

// Testi başlat
function startTest() {
    // Oyun devam ediyorsa başlatma
    if (!gameState.canClick || gameState.isWaiting || gameState.isRed) {
        return;
    }
    
    // Oyunu hazırla
    gameState.canClick = false;
    gameState.isWaiting = true;
    body.classList.remove('red');
    startBtn.disabled = true;
    
    statusMessage.textContent = 'BEKLE...';
    statusMessage.className = 'status-message waiting';
    
    // Rastgele bekleme süresi (1-4 saniye)
    const waitTime = Math.random() * 3000 + 1000;
    
    // Timeout'u ayarla
    gameState.timeoutId = setTimeout(() => {
        // Kırmızı ekran
        body.classList.add('red');
        statusMessage.textContent = 'TIKLA!';
        statusMessage.className = 'status-message ready';
        
        gameState.isWaiting = false;
        gameState.isRed = true;
        gameState.startTime = Date.now();
        gameState.timeoutId = null;
    }, waitTime);
}

// Tıklama işlemi
function handleClick(e) {
    // Buton tıklamalarını kontrol etme
    if (e.target === startBtn || e.target === resetStatsBtn) {
        return;
    }
    
    // Kırmızı ekran kontrolü (doğru tıklama)
    if (gameState.isRed) {
        const reactionTime = Date.now() - gameState.startTime;
        
        // Sonucu kaydet
        results.unshift(reactionTime);
        if (results.length > 10) {
            results.pop();
        }
        
        saveStats();
        updateStats();
        
        // Başarılı mesajı
        showToast(`${reactionTime}ms`, 'success');
        
        // Oyunu sıfırla
        resetGame();
        statusMessage.textContent = 'Tebrikler!';
        
        // Kısa beklemeden sonra mesajı değiştir
        setTimeout(() => {
            if (!gameState.isRed && !gameState.isWaiting) {
                statusMessage.textContent = 'BAŞLAT butonuna tıkla';
            }
        }, 1000);
    }
    // Bekleme aşamasında tıklama (erken tıklama)
    else if (gameState.isWaiting) {
        // Timeout'u iptal et
        if (gameState.timeoutId) {
            clearTimeout(gameState.timeoutId);
            gameState.timeoutId = null;
        }
        
        // Uyarı göster
        showToast('Çok erken tıkladın!');
        
        // Oyunu sıfırla
        resetGame();
        statusMessage.textContent = 'Çok erken!';
        
        setTimeout(() => {
            if (!gameState.isRed && !gameState.isWaiting) {
                statusMessage.textContent = 'BAŞLAT butonuna tıkla';
            }
        }, 1000);
    }
}

// İstatistikleri sıfırla
function resetStatistics() {
    results = [];
    saveStats();
    updateStats();
    resetGame();
    showToast('İstatistikler sıfırlandı', 'success');
}

// Event listener'lar
startBtn.addEventListener('click', startTest);
resetStatsBtn.addEventListener('click', resetStatistics);
body.addEventListener('click', handleClick);

// Klavye desteği (Space tuşu ile başlat)
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        if (!startBtn.disabled) {
            startTest();
        }
    }
});

// Sayfa kapanırken kaydet
window.addEventListener('beforeunload', () => {
    saveStats();
});

// Başlangıçta verileri yükle
loadStats();