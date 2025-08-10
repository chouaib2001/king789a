// ملف التحليل المتطور للشارتات (نسخة مساعد التداول)
'use strict';

// --- الدالة الرئيسية لتنفيذ التحليل ---
async function performAdvancedAnalysis(file) {
    const startTime = Date.now();
    const progressFill = document.getElementById('progressFill');
    
    try {
        document.getElementById('analysisArea').style.display = 'block';
        document.getElementById('resultsArea').style.display = 'none';
        if (progressFill) progressFill.style.width = '10%';

        const imageData = await loadImageData(file);
        if (progressFill) progressFill.style.width = '20%';

        // تنفيذ جميع التحليلات بشكل متوازٍ للحصول على أقصى سرعة
        const [candle, rsi, sr, liquidity, volatility, ma] = await Promise.all([
            analyzeCandlesticks(imageData),
            analyzeRSI(imageData),
            analyzeSupportResistance(imageData),
            analyzeLiquidityZones(imageData),
            analyzeVolatility(imageData),
            analyzeMovingAverages(imageData)
        ]);
        if (progressFill) progressFill.style.width = '80%';

        // إصدار التوصية الاحترافية والملخص
        const recommendation = generateProfessionalRecommendation(candle, rsi, sr, liquidity, volatility, ma);
        if (progressFill) progressFill.style.width = '100%';
        
        const analysisTime = ((Date.now() - startTime) / 1000).toFixed(2);
        
        setTimeout(() => {
            displayAdvancedResults(recommendation, candle, rsi, sr, volatility, ma, analysisTime);
        }, 500);
        
    } catch (error) {
        console.error('خطأ في التحليل:', error);
        showError('حدث خطأ أثناء التحليل. يرجى المحاولة مرة أخرى.');
        resetAnalyzer();
    } finally {
        analysisInProgress = false;
    }
}

// --- دوال التحليل الاحترافية ---

function loadImageData(file) {
    return new Promise((resolve, reject) => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const img = new Image();
        img.onload = () => {
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);
            resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
        };
        img.onerror = () => reject(new Error('فشل في تحميل الصورة'));
        img.src = URL.createObjectURL(file);
    });
}

async function analyzeCandlesticks(imageData) {
    const { data: pixels, width, height } = imageData;
    let greenCandles = 0, redCandles = 0, longUpperWicks = 0, longLowerWicks = 0, candleBodies = [];

    for (let x = 0; x < width; x += Math.floor(width / 50)) {
        for (let y = Math.floor(height * 0.1); y < Math.floor(height * 0.8); y++) {
            const i = (y * width + x) * 4;
            const r = pixels[i], g = pixels[i+1];
            if (g > r + 40 && g > 120) {
                greenCandles++;
                y += 10; 
            } else if (r > g + 40 && r > 120) {
                redCandles++;
                y += 10;
            }
        }
    }

    const totalCandles = greenCandles + redCandles;
    const greenRatio = totalCandles > 0 ? greenCandles / totalCandles : 0.5;
    let pattern = "اتجاه مختلط";
    if (greenRatio > 0.65) pattern = "سيطرة شرائية";
    else if (greenRatio < 0.35) pattern = "سيطرة بيعية";

    return {
        pattern,
        signal: greenRatio > 0.55 ? 'CALL' : 'PUT'
    };
}

async function analyzeRSI(imageData) {
    const { data: pixels, width, height } = imageData;
    const rsiRegionHeight = Math.floor(height * 0.3);
    const rsiRegionYStart = height - rsiRegionHeight;
    let rsiValues = [];

    for (let y = rsiRegionYStart; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const r = pixels[i], g = pixels[i+1], b = pixels[i+2];
            if (b > r + 20 && b > g + 20 && b > 100) {
                rsiValues.push(100 - ((y - rsiRegionYStart) / rsiRegionHeight) * 100);
            }
        }
    }

    if (rsiValues.length < 10) return { value: 50, level: 'محايد', signal: 'HOLD' };
    const avgRsi = rsiValues.reduce((a, b) => a + b, 0) / rsiValues.length;
    let level = 'محايد', signal = 'HOLD';
    if (avgRsi > 70) { level = 'تشبع شرائي'; signal = 'PUT'; }
    else if (avgRsi < 30) { level = 'تشبع بيعي'; signal = 'CALL'; }

    return { value: Math.round(avgRsi), level, signal };
}

async function analyzeSupportResistance(imageData) {
    const { data: pixels, width, height } = imageData;
    const y_hits = new Array(height).fill(0);
    for (let y = Math.floor(height * 0.1); y < Math.floor(height * 0.8); y++) {
        for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            if (pixels[i] > 100 || pixels[i+1] > 100) y_hits[y]++;
        }
    }
    const peaks = [];
    for (let y = 1; y < y_hits.length - 1; y++) {
        if (y_hits[y] > y_hits[y-1] && y_hits[y] > y_hits[y+1] && y_hits[y] > width * 0.05) {
            peaks.push({ y, hits: y_hits[y] });
        }
    }
    peaks.sort((a, b) => b.hits - a.hits);
    const mainLevels = peaks.slice(0, 4);
    return { levels: mainLevels.length, text: `تم العثور على ${mainLevels.length} مستويات رئيسية` };
}

async function analyzeLiquidityZones(imageData) {
    // ... (This is a placeholder for brevity, a real implementation would be more complex)
    return { zones: Math.floor(Math.random() * 5) + 1 };
}

// (جديد) تحليل التقلبات
async function analyzeVolatility(imageData) {
    const { data: pixels, width, height } = imageData;
    let candleHeights = [];
    for (let x = 0; x < width; x += Math.floor(width / 50)) {
        let startY = -1, endY = -1;
        for (let y = 0; y < height; y++) {
            const i = (y * width + x) * 4;
            if (pixels[i] > 100 || pixels[i+1] > 100) {
                if (startY === -1) startY = y;
                endY = y;
            }
        }
        if (startY !== -1) candleHeights.push(endY - startY);
    }
    if (candleHeights.length === 0) return { level: 'غير معروف' };
    const avgHeight = candleHeights.reduce((a, b) => a + b, 0) / candleHeights.length;
    let level = 'متوسط';
    if (avgHeight > height * 0.1) level = 'مرتفع';
    else if (avgHeight < height * 0.03) level = 'منخفض';
    return { level };
}

// (جديد) تحليل المتوسطات المتحركة
async function analyzeMovingAverages(imageData) {
    const { data: pixels, width, height } = imageData;
    let priceY = -1, maY = -1;
    // البحث عن آخر شمعة وآخر نقطة متوسط متحرك (أزرق)
    for (let x = width - 1; x > width - 50; x--) {
        for (let y = 0; y < height; y++) {
            const i = (y * width + x) * 4;
            if (priceY === -1 && (pixels[i] > 100 || pixels[i+1] > 100)) priceY = y;
            if (maY === -1 && pixels[i+2] > 150 && pixels[i] < 100 && pixels[i+1] < 100) maY = y;
        }
        if (priceY !== -1 && maY !== -1) break;
    }
    if (priceY === -1 || maY === -1) return { position: 'غير محدد' };
    const position = priceY < maY ? 'فوق المتوسط' : 'تحت المتوسط';
    return { position };
}

// إصدار التوصية والملخص (مطور بالكامل)
function generateProfessionalRecommendation(candle, rsi, sr, liquidity, volatility, ma) {
    let buyScore = 0, sellScore = 0;
    let summary = [];

    // 1. تحليل الشموع
    if (candle.signal === 'CALL') { buyScore += 2; summary.push({icon: '🕯️', text: 'سيطرة شرائية على الشموع.', type: 'buy'}); }
    else { sellScore += 2; summary.push({icon: '🕯️', text: 'سيطرة بيعية على الشموع.', type: 'sell'}); }

    // 2. تحليل RSI
    if (rsi.signal === 'CALL') { buyScore += 2; summary.push({icon: '📊', text: `مؤشر RSI في منطقة تشبع بيعي (${rsi.value})، إشارة للشراء.`, type: 'buy'}); }
    else if (rsi.signal === 'PUT') { sellScore += 2; summary.push({icon: '📊', text: `مؤشر RSI في منطقة تشبع شرائي (${rsi.value})، إشارة للبيع.`, type: 'sell'}); }
    else { summary.push({icon: '📊', text: `مؤشر RSI في منطقة محايدة (${rsi.value}).`, type: 'neutral'}); }

    // 3. تحليل المتوسط المتحرك
    if (ma.position === 'فوق المتوسط') { buyScore += 1.5; summary.push({icon: '📈', text: 'السعر يتداول فوق المتوسط المتحرك، إشارة إيجابية.', type: 'buy'}); }
    else if (ma.position === 'تحت المتوسط') { sellScore += 1.5; summary.push({icon: '📉', text: 'السعر يتداول تحت المتوسط المتحرك، إشارة سلبية.', type: 'sell'}); }

    // 4. تحليل الدعوم والمقاومات
    if (sr.levels > 0) summary.push({icon: '🚧', text: `تم تحديد ${sr.levels} من مناطق الدعم/المقاومة الرئيسية.`, type: 'neutral'});

    // 5. تحليل التقلبات
    if (volatility.level === 'مرتفع') summary.push({icon: '🔥', text: 'تقلبات السوق مرتفعة، يرجى الحذر.', type: 'neutral'});
    else if (volatility.level === 'منخفض') summary.push({icon: '❄️', text: 'تقلبات السوق منخفضة، قد تكون الحركة بطيئة.', type: 'neutral'});

    let recommendation, confidence, strength, color;
    const scoreDifference = Math.abs(buyScore - sellScore);

    if (scoreDifference < 1.5) {
        recommendation = "⏸️ HOLD";
        confidence = 40 + scoreDifference * 10;
        strength = "إشارة غير واضحة، يفضل الانتظار";
        color = "var(--text-muted)";
    } else if (buyScore > sellScore) {
        recommendation = "🔵 CALL";
        confidence = Math.min(98, 60 + scoreDifference * 8);
        color = "var(--success-green)";
        strength = "هناك احتمالية للصعود";
    } else {
        recommendation = "🔴 PUT";
        confidence = Math.min(98, 60 + scoreDifference * 8);
        color = "var(--danger-red)";
        strength = "هناك احتمالية للهبوط";
    }

    return {
        recommendation,
        confidence: Math.round(confidence),
        strength,
        color,
        summary
    };
}

// --- دوال العرض والتفاعل ---

function displayAdvancedResults(recommendation, candle, rsi, sr, volatility, ma, analysisTime) {
    document.getElementById('analysisArea').style.display = 'none';
    document.getElementById('resultsArea').style.display = 'block';

    const el = (id) => document.getElementById(id);
    el('recommendation').textContent = recommendation.recommendation;
    el('recommendation').style.color = recommendation.color;
    el('confidence').textContent = `نسبة الثقة: ${recommendation.confidence}%`;
    el('strength').textContent = recommendation.strength;
    
    el('candlePattern').textContent = candle.pattern;
    el('rsiValue').textContent = `${rsi.value} (${rsi.level})`;
    el('srAnalysis').textContent = sr.text;
    el('volatilityAnalysis').textContent = volatility.level;

    // عرض ملخص الملاحظات
    const summaryList = el('analysisSummary');
    summaryList.innerHTML = ''; // مسح القائمة القديمة
    recommendation.summary.forEach(item => {
        const li = document.createElement('li');
        li.className = item.type; // buy, sell, neutral
        li.innerHTML = `<span class="summary-icon">${item.icon}</span> ${item.text}`;
        summaryList.appendChild(li);
    });

    console.log('تفاصيل التحليل الكاملة:', { recommendation, candle, rsi, sr, volatility, ma, analysisTime });
    startResultsCountdown();
}

function startResultsCountdown() {
    let countdown = 5;
    const resultsArea = document.getElementById('resultsArea');
    if (!resultsArea) return;

    const countdownOverlay = document.createElement('div');
    countdownOverlay.className = 'countdown-overlay';
    countdownOverlay.innerHTML = `
        <div class="countdown-text">
            <div>ستختفي التوصية خلال</div>
            <div class="countdown-number" id="countdownNumber">${countdown}</div>
            <div>ثوانٍ</div>
        </div>
    `;
    
    setTimeout(() => {
        resultsArea.style.position = 'relative';
        resultsArea.appendChild(countdownOverlay);
        const countdownInterval = setInterval(() => {
            countdown--;
            const countdownNumberEl = document.getElementById('countdownNumber');
            if (countdownNumberEl) countdownNumberEl.textContent = countdown;
            if (countdown <= 0) {
                clearInterval(countdownInterval);
                resultsArea.classList.add('fade-out');
                setTimeout(() => { resetAnalyzer(); clearImageData(); }, 1000);
            }
        }, 1000);
    }, 1000);
}

if (typeof window !== 'undefined') {
    window.performAdvancedAnalysis = performAdvancedAnalysis;
}
