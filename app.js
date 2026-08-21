// AI Lunch Decision Game - 今天吃啥
// Game state management, matching algorithm, and UI controller

const GAME_CONFIG = {
  MAX_RESTAURANTS_PER_DAY: 10,
  TOP_N: 5,
  LAST_CHANCE_N: 5,
  GAME_OVER_OPTIONS: [
    { id: 'mcdonalds', name: '麥當勞', emoji: '🍔' },
    { id: '7eleven', name: '7-ELEVEN', emoji: '🏪' }
  ]
};

const SLIDER_CONFIG = {
  fat: {
    emoji: '🐷',
    label: '胖度',
    min: 0,
    max: 100,
    default: 50,
    leftLabel: '健康',
    rightLabel: '管他的',
    color: 'pink',
    getTooltip: (val) => {
      if (val < 20) return '健康人';
      if (val < 40) return '有在控制';
      if (val < 60) return '正常吃啦';
      if (val < 80) return '今天可以';
      return '管他的';
    }
  },
  budget: {
    emoji: '💸',
    label: '財力',
    min: 80,
    max: 300,
    default: 180,
    leftLabel: '月底',
    rightLabel: '剛發薪',
    color: 'yellow',
    getTooltip: (val) => {
      if (val < 120) return '月底了';
      if (val < 160) return '省一點';
      if (val < 220) return '正常花';
      if (val < 260) return '可以加菜';
      return '剛發薪';
    },
    formatValue: (val) => `$${Math.round(val)}`
  },
  walk: {
    emoji: '🚶',
    label: '腳力',
    min: 0,
    max: 100,
    default: 50,
    leftLabel: '樓下',
    rightLabel: '願意遠征',
    color: 'mint',
    getTooltip: (val) => {
      if (val < 20) return '下樓極限';
      if (val < 40) return '走一下';
      if (val < 60) return '正常距離';
      if (val < 80) return '可以散步';
      return '願意遠征';
    },
    formatValue: (val) => {
      const minutes = Math.round(3 + (val / 100) * 12);
      return `${minutes} min`;
    }
  },
  hunger: {
    emoji: '🍚',
    label: '餓度',
    min: 0,
    max: 100,
    default: 50,
    leftLabel: '墊胃',
    rightLabel: '餓到發瘋',
    color: 'orange',
    getTooltip: (val) => {
      if (val < 20) return '墊胃';
      if (val < 40) return '小餓';
      if (val < 60) return '正常';
      if (val < 80) return '很餓';
      return '餓到發瘋';
    },
    formatValue: (val) => `${Math.round(val)}%`
  },
  adventure: {
    emoji: '🎲',
    label: '冒險度',
    min: 0,
    max: 100,
    default: 50,
    leftLabel: '安全牌',
    rightLabel: '沒吃過的來',
    color: 'lavender',
    getTooltip: (val) => {
      if (val < 20) return '安全牌';
      if (val < 40) return '熟店優先';
      if (val < 60) return '都可以';
      if (val < 80) return '想換換看';
      return '沒吃過的來';
    },
    formatValue: (val) => `${Math.round(val)}%`
  }
};

class LunchGameState {
  constructor() {
    this.loadState();
    this.checkDailyReset();
  }

  loadState() {
    const saved = localStorage.getItem('lunchGameState');
    if (saved) {
      const parsed = JSON.parse(saved);
      this.date = parsed.date || this.getTaipeiDate();
      this.shownIds = parsed.shownIds || [];
      this.rejectedIds = parsed.rejectedIds || [];
      this.completed = parsed.completed || false;
      this.chosenId = parsed.chosenId || null;
      this.chosenRestaurant = parsed.chosenRestaurant || null;
      this.lastSliders = parsed.lastSliders || null;
      this.visitCounts = parsed.visitCounts || {}; // Track visit counts for each restaurant
    } else {
      this.resetDaily();
    }
  }

  saveState() {
    localStorage.setItem('lunchGameState', JSON.stringify({
      date: this.date,
      shownIds: this.shownIds,
      rejectedIds: this.rejectedIds,
      completed: this.completed,
      chosenId: this.chosenId,
      chosenRestaurant: this.chosenRestaurant,
      lastSliders: this.lastSliders,
      visitCounts: this.visitCounts
    }));
  }

  getTaipeiDate() {
    // Return stable YYYY-MM-DD format in Asia/Taipei timezone
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    
    const parts = formatter.formatToParts(new Date());
    const year = parts.find(p => p.type === 'year').value;
    const month = parts.find(p => p.type === 'month').value;
    const day = parts.find(p => p.type === 'day').value;
    
    return `${year}-${month}-${day}`;
  }

  checkDailyReset() {
    const today = this.getTaipeiDate();
    
    // Handle old date formats (not YYYY-MM-DD) as stale
    const isValidFormat = /^\d{4}-\d{2}-\d{2}$/.test(this.date);
    
    if (!isValidFormat || this.date !== today) {
      this.resetDaily();
    }
  }

  resetDaily() {
    this.date = this.getTaipeiDate();
    this.shownIds = [];
    this.rejectedIds = [];
    this.completed = false;
    this.chosenId = null;
    this.chosenRestaurant = null;
    this.lastSliders = null; // Clear last sliders on new day
    this.saveState();
  }

  getRemainingQuota() {
    return GAME_CONFIG.MAX_RESTAURANTS_PER_DAY - this.shownIds.length;
  }

  markShown(restaurantId) {
    if (!this.shownIds.includes(restaurantId)) {
      this.shownIds.push(restaurantId);
      this.saveState();
    }
  }

  markRejected(restaurantId) {
    if (!this.rejectedIds.includes(restaurantId)) {
      this.rejectedIds.push(restaurantId);
      this.saveState();
    }
  }

  markCompleted(restaurantId, restaurant) {
    this.completed = true;
    this.chosenId = restaurantId;
    this.chosenRestaurant = restaurant;
    
    // Increment visit count for this restaurant
    if (!this.visitCounts) {
      this.visitCounts = {};
    }
    this.visitCounts[restaurantId] = (this.visitCounts[restaurantId] || 0) + 1;
    
    this.saveState();
  }

  saveSliders(sliders) {
    this.lastSliders = sliders;
    this.saveState();
  }

  isCompleted() {
    return this.completed;
  }
}

class RestaurantMatcher {
  constructor(restaurants, gameState) {
    this.restaurants = restaurants;
    this.gameState = gameState;
  }

  calculateMatch(userPrefs, restaurant) {
    // Weighted scoring based on preferences
    const fatScore = 1 - Math.abs(userPrefs.fat - restaurant.fat_score) / 100;
    
    const priceCenter = (restaurant.price_min + restaurant.price_max) / 2;
    const priceDiff = Math.abs(userPrefs.budget - priceCenter);
    const priceRange = 300 - 80;
    const priceScore = 1 - Math.min(priceDiff / priceRange, 1);
    
    const userWalkMinutes = 3 + (userPrefs.walk / 100) * 12;
    const walkDiff = Math.abs(userWalkMinutes - restaurant.walking_minutes);
    const walkScore = 1 - Math.min(walkDiff / 15, 1);
    
    const hungerScore = 1 - Math.abs(userPrefs.hunger - restaurant.fullness_score) / 100;
    
    const adventureScore = 1 - Math.abs(userPrefs.adventure - restaurant.adventure_score) / 100;
    
    // Weighted average
    const totalScore = (
      fatScore * 0.25 +
      priceScore * 0.25 +
      walkScore * 0.20 +
      hungerScore * 0.20 +
      adventureScore * 0.10
    );
    
    return Math.round(totalScore * 100);
  }

  filterByAdventureLevel(restaurants, adventureLevel) {
    /*
     * Adventure scoring rule:
     * - Low (0-30): ONLY on_list:true (安全牌)
     * - High (70-100): ONLY on_list:false (沒吃過的來)
     * - Middle (30-70): Mix both, weighted
     */
    
    if (adventureLevel < 30) {
      // Low adventure: only on-list restaurants
      const onList = restaurants.filter(r => r.on_list === true);
      
      // Weight by visit count (more visits = more likely)
      return onList.map(r => ({
        ...r,
        visitBonus: (this.gameState.visitCounts?.[r.id] || 0) * 5 // +5 score per visit
      }));
    } else if (adventureLevel > 70) {
      // High adventure: only off-list restaurants
      return restaurants.filter(r => r.on_list === false);
    } else {
      // Middle: mix both, weighted
      const weight = (adventureLevel - 30) / 40; // 0 at 30, 1 at 70
      
      return restaurants.map(r => {
        if (r.on_list === false) {
          // Off-list: boost score as adventure increases
          return { ...r, adventureBonus: weight * 15 };
        } else {
          // On-list: reduce score as adventure increases
          return { ...r, adventureBonus: (1 - weight) * 10 };
        }
      });
    }
  }

  generateComment(userPrefs, restaurant, matchScore, role = 'default') {
    const comments = {
      best: [
        '這就是命中注定的那一間。',
        '你今天明顯不是來吃草的。',
        '夠近、夠飽，而且沒有貴到下午後悔。',
        '完全符合你今天的需求。'
      ],
      healthy: [
        '比較健康的選項，但不會太痛苦。',
        '至少今天下午不會想睡。',
        '吃完不會有罪惡感那種。'
      ],
      novel: [
        '換個口味也不錯。',
        '沒吃過的話可以試試。',
        '稍微冒險一下。'
      ],
      wild: [
        '不要問，吃就對了。',
        '敢不敢試試看？',
        '最後一個名額給這間。'
      ],
      default: [
        '這間應該也可以。',
        '中規中矩的選擇。',
        '不會出錯的選項。'
      ]
    };

    const pool = comments[role] || comments.default;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  findMatches(userPrefs, excludeIds = [], count = 5) {
    const available = this.restaurants.filter(r => !excludeIds.includes(r.id));
    
    if (available.length === 0) return [];
    
    // Filter by adventure level
    const filtered = this.filterByAdventureLevel(available, userPrefs.adventure);
    
    if (filtered.length === 0) return [];
    
    const scored = filtered.map(r => {
      const baseScore = this.calculateMatch(userPrefs, r);
      const visitBonus = r.visitBonus || 0;
      const adventureBonus = r.adventureBonus || 0;
      const finalScore = Math.min(100, baseScore + visitBonus + adventureBonus);
      
      return {
        restaurant: r,
        score: finalScore,
        rawScore: baseScore
      };
    });
    
    scored.sort((a, b) => b.score - a.score);
    
    const results = [];
    const usedIds = new Set();
    const requestedCount = Math.min(count, filtered.length);
    
    if (requestedCount === 0) return [];
    
    const addResult = (restaurant, score, role) => {
      if (!usedIds.has(restaurant.id) && results.length < requestedCount) {
        results.push({
          ...restaurant,
          matchScore: score,
          comment: this.generateComment(userPrefs, restaurant, score, role),
          role
        });
        usedIds.add(restaurant.id);
        return true;
      }
      return false;
    };
    
    // Role 1: Best match (ALWAYS highest score)
    if (scored.length > 0) {
      addResult(scored[0].restaurant, scored[0].score, 'best');
    }
    
    if (results.length >= requestedCount) return results;
    
    // Build middle options with diversity
    const middleResults = [];
    
    // Role 2: Healthier option (lower fat score)
    const remaining = scored.filter(s => !usedIds.has(s.restaurant.id));
    if (remaining.length > 0 && results.length < requestedCount - 1) {
      const healthierOptions = remaining.filter(s => s.restaurant.fat_score < userPrefs.fat - 10);
      const healthier = healthierOptions.length > 0 
        ? healthierOptions.sort((a, b) => b.score - a.score)[0]
        : remaining[0];
      
      if (!usedIds.has(healthier.restaurant.id)) {
        middleResults.push({
          ...healthier.restaurant,
          matchScore: healthier.score,
          comment: this.generateComment(userPrefs, healthier.restaurant, healthier.score, 'healthy'),
          role: 'healthy'
        });
        usedIds.add(healthier.restaurant.id);
      }
    }
    
    // Role 3: Novel option (higher adventure score or off-list)
    const remaining2 = scored.filter(s => !usedIds.has(s.restaurant.id));
    if (remaining2.length > 0 && results.length + middleResults.length < requestedCount - 1) {
      const novelOptions = remaining2.filter(s => 
        s.restaurant.on_list === false || s.restaurant.adventure_score > userPrefs.adventure + 10
      );
      const novel = novelOptions.length > 0
        ? novelOptions.sort((a, b) => b.score - a.score)[0]
        : remaining2[0];
      
      if (!usedIds.has(novel.restaurant.id)) {
        middleResults.push({
          ...novel.restaurant,
          matchScore: novel.score,
          comment: this.generateComment(userPrefs, novel.restaurant, novel.score, 'novel'),
          role: 'novel'
        });
        usedIds.add(novel.restaurant.id);
      }
    }
    
    // Fill remaining middle slots with highest-scoring restaurants
    const remaining3 = scored.filter(s => !usedIds.has(s.restaurant.id));
    for (let i = 0; i < remaining3.length && results.length + middleResults.length < requestedCount - 1; i++) {
      const item = remaining3[i];
      middleResults.push({
        ...item.restaurant,
        matchScore: item.score,
        comment: this.generateComment(userPrefs, item.restaurant, item.score, 'default'),
        role: 'default'
      });
      usedIds.add(item.restaurant.id);
    }
    
    // Sort middle results by score (descending)
    middleResults.sort((a, b) => b.matchScore - a.matchScore);
    
    // Add middle results to final results
    results.push(...middleResults);
    
    // Role: Wild card (ALWAYS last if we have 5 items)
    if (results.length < requestedCount) {
      const remaining4 = scored.filter(s => !usedIds.has(s.restaurant.id));
      if (remaining4.length > 0) {
        const wild = remaining4[0];
        results.push({
          ...wild.restaurant,
          matchScore: wild.score,
          comment: this.generateComment(userPrefs, wild.restaurant, wild.score, 'wild'),
          role: 'wild'
        });
      }
    }
    
    return results;
  }
}

class LunchGame {
  constructor() {
    this.state = new LunchGameState();
    this.restaurants = [];
    this.origin = null;
    this.matcher = null;
    this.currentUserPrefs = null;
    this.currentResults = [];
    this.currentPhase = 'start'; // start, loading, top5, lastChance, gameOver, complete
    this.lastChanceIndex = 0;
    
    this.init();
  }

  async init() {
    await this.loadRestaurants();
    this.matcher = new RestaurantMatcher(this.restaurants, this.state);
    
    // Always start on the sliders page
    this.showStartScreen();
    
    this.setupEventListeners();
  }

  async loadRestaurants() {
    try {
      const response = await fetch('restaurants.json');
      const data = await response.json();
      
      // Handle both old array format and new object format
      if (Array.isArray(data)) {
        this.restaurants = data;
        this.origin = null;
      } else {
        this.restaurants = data.restaurants || [];
        this.origin = data.origin || null;
      }
      
      // Validate we have restaurants
      if (!this.restaurants || this.restaurants.length === 0) {
        console.error('No restaurants loaded');
        this.restaurantLoadError = '餐廳資料載入失敗';
      }
    } catch (error) {
      console.error('Failed to load restaurants:', error);
      this.restaurants = [];
      this.origin = null;
      this.restaurantLoadError = '餐廳資料載入失敗，請重新整理頁面';
    }
  }

  setupEventListeners() {
    // Reset button (appears on all pages except start)
    document.addEventListener('click', (e) => {
      if (e.target.closest('.reset-btn')) {
        this.handleReset();
      }
    });
  }

  handleReset() {
    // Reset to sliders but don't clear daily state
    this.showStartScreen();
  }

  handleResetSliders() {
    // Reset all sliders to their default (middle) values
    const sliderInputs = document.querySelectorAll('.slider');
    
    sliderInputs.forEach(input => {
      const key = input.dataset.key;
      const config = SLIDER_CONFIG[key];
      input.value = config.default;
      
      // Trigger update for tooltip and track
      const event = new Event('input');
      input.dispatchEvent(event);
    });
    
    // Clear lastSliders from state
    this.state.lastSliders = null;
    this.state.saveState();
  }

  showStartScreen() {
    this.currentPhase = 'start';
    const app = document.getElementById('app');
    
    const sliders = Object.keys(SLIDER_CONFIG).map((key) => {
      const config = SLIDER_CONFIG[key];
      const savedValue = this.state.lastSliders?.[key] ?? config.default;
      
      return `
        <div class="slider-group" data-slider="${key}">
          <div class="slider-header">
            <span class="slider-emoji">${config.emoji}</span>
            <span class="slider-label">${config.label}</span>
          </div>
          <div class="slider-labels">
            <span class="slider-label-left">${config.leftLabel}</span>
            <span class="slider-label-right">${config.rightLabel}</span>
          </div>
          <div class="slider-container">
            <input 
              type="range" 
              class="slider slider-${config.color}" 
              data-key="${key}"
              min="${config.min}" 
              max="${config.max}" 
              value="${savedValue}"
              step="1"
            />
            <div class="slider-tooltip">
              <span class="tooltip-value">50</span>
            </div>
          </div>
        </div>
      `;
    }).join('');
    
    app.innerHTML = `
      <div class="page page-start">
        <div class="start-content">
          <h1 class="big-title">今天吃什麼？</h1>
          <p class="subtitle">不要再問了，拉一拉就走。</p>
          
          ${this.restaurantLoadError ? `
            <div class="error-box">
              <span class="error-icon">⚠️</span>
              <p class="error-text">${this.restaurantLoadError}</p>
            </div>
          ` : ''}
          
          ${this.state.isCompleted() && this.state.chosenRestaurant ? `
            <div class="locked-indicator">
              <span class="lock-icon">🔒</span>
              <span class="lock-text">今天已鎖定：<strong>${this.state.chosenRestaurant.name}</strong></span>
              <button class="view-locked-btn">查看 →</button>
            </div>
          ` : ''}
          
          <div class="sliders-container">
            ${sliders}
          </div>
          
          <div class="slider-controls">
            <button class="reset-sliders-btn">滑桿回中間</button>
          </div>
          
          <button class="cta-button" ${this.restaurantLoadError ? 'disabled' : ''}>就這樣，幫我找</button>
          
          <div class="daily-info">
            ${this.origin ? `<p class="origin-info">從 ${this.origin.address} 出發</p>` : ''}
            <p>今日已使用 ${this.state.shownIds.length} / ${GAME_CONFIG.MAX_RESTAURANTS_PER_DAY} 間餐廳</p>
          </div>
        </div>
      </div>
    `;
    
    this.setupSliders();
    
    const ctaButton = document.querySelector('.cta-button');
    if (ctaButton && !this.restaurantLoadError) {
      ctaButton.addEventListener('click', () => {
        this.handleSubmitPreferences();
      });
    }
    
    // Add listener for "view locked" button if it exists
    const viewLockedBtn = document.querySelector('.view-locked-btn');
    if (viewLockedBtn) {
      viewLockedBtn.addEventListener('click', () => {
        this.showComplete();
      });
    }
    
    // Add listener for "reset sliders" button
    const resetSlidersBtn = document.querySelector('.reset-sliders-btn');
    if (resetSlidersBtn) {
      resetSlidersBtn.addEventListener('click', () => {
        this.handleResetSliders();
      });
    }
  }

  setupSliders() {
    const sliderInputs = document.querySelectorAll('.slider');
    
    sliderInputs.forEach(input => {
      const key = input.dataset.key;
      const config = SLIDER_CONFIG[key];
      const container = input.closest('.slider-container');
      const tooltip = container.querySelector('.slider-tooltip');
      const tooltipValue = tooltip.querySelector('.tooltip-value');
      
      const updateTooltip = (value) => {
        const percent = (value - config.min) / (config.max - config.min);
        tooltip.style.left = `${percent * 100}%`;
        
        const displayValue = config.formatValue 
          ? config.formatValue(parseFloat(value))
          : config.getTooltip(parseFloat(value));
        
        tooltipValue.textContent = displayValue;
      };
      
      const updateTrack = (value) => {
        const percent = ((value - config.min) / (config.max - config.min)) * 100;
        input.style.setProperty('--value', `${percent}%`);
      };
      
      // Initialize position and make visible
      updateTooltip(input.value);
      updateTrack(input.value);
      tooltip.style.display = 'block';
      
      // Update on input
      input.addEventListener('input', (e) => {
        updateTooltip(e.target.value);
        updateTrack(e.target.value);
      });
      
      // Update on window resize to keep position correct
      window.addEventListener('resize', () => {
        updateTooltip(input.value);
      });
    });
  }

  handleSubmitPreferences() {
    const sliderInputs = document.querySelectorAll('.slider');
    const prefs = {};
    
    sliderInputs.forEach(input => {
      const key = input.dataset.key;
      prefs[key] = parseFloat(input.value);
    });
    
    this.currentUserPrefs = prefs;
    this.state.saveSliders(prefs);
    
    this.showLoading();
  }

  showLoading() {
    this.currentPhase = 'loading';
    const app = document.getElementById('app');
    
    app.innerHTML = `
      <div class="page page-loading">
        <div class="loading-content">
          <div class="loading-shapes">
            <div class="shape shape-1"></div>
            <div class="shape shape-2"></div>
            <div class="shape shape-3"></div>
            <div class="shape shape-4"></div>
            <div class="shape shape-5"></div>
          </div>
          <p class="loading-text">正在分析你今天有多難搞⋯</p>
        </div>
      </div>
    `;
    
    setTimeout(() => {
      this.computeAndShowResults();
    }, 2000);
  }

  computeAndShowResults() {
    const remaining = this.state.getRemainingQuota();
    
    // If quota is 0 and already completed today, just show their locked choice
    if (remaining === 0 && this.state.isCompleted()) {
      this.showComplete();
      return;
    }
    
    // If quota is 0 and not completed, show game over
    if (remaining === 0) {
      this.showGameOver();
      return;
    }
    
    const count = Math.min(GAME_CONFIG.TOP_N, remaining);
    const results = this.matcher.findMatches(
      this.currentUserPrefs,
      this.state.shownIds,
      count
    );
    
    results.forEach(r => this.state.markShown(r.id));
    
    this.currentResults = results;
    this.showTop5(results);
  }

  showTop5(results) {
    this.currentPhase = 'top5';
    const app = document.getElementById('app');
    
    // Handle empty results
    if (!results || results.length === 0) {
      app.innerHTML = `
        <div class="page page-results">
          <button class="reset-btn">← 重新設定</button>
          <div class="results-content">
            <h2 class="results-title">找不到適合的餐廳</h2>
            <div class="empty-state">
              <p class="empty-text">目前沒有符合條件的餐廳，請試試：</p>
              <ul class="empty-suggestions">
                <li>調整滑桿條件</li>
                <li>檢查今日配額（${this.state.shownIds.length}/10 已使用）</li>
                <li>明天重新開始</li>
              </ul>
              <button class="back-to-start-btn">回到開始</button>
            </div>
          </div>
        </div>
      `;
      
      document.querySelector('.back-to-start-btn').addEventListener('click', () => {
        this.showStartScreen();
      });
      return;
    }
    
    const cards = results.map(r => `
      <div class="restaurant-card" data-id="${r.id}">
        <div class="card-match">${r.matchScore}% MATCH</div>
        <h3 class="card-name">${r.name}</h3>
        <div class="card-cuisine">${this.getCuisineEmoji(r.cuisine)} ${r.cuisine}</div>
        <div class="card-meta">
          <span>$${r.price_min}–${r.price_max}</span>
          <span>·</span>
          <span>🚶 ${r.walking_minutes} min</span>
        </div>
        <p class="card-comment">${r.comment}</p>
      </div>
    `).join('');
    
    app.innerHTML = `
      <div class="page page-results">
        <button class="reset-btn">← 重新設定</button>
        <div class="results-content">
          ${this.origin ? `<p class="origin-info">從 ${this.origin.address} 步行</p>` : ''}
          <h2 class="results-title">這五間總有一間可以吧。</h2>
          <div class="cards-grid">
            ${cards}
          </div>
          <button class="reject-all-btn">五間都不行</button>
        </div>
      </div>
    `;
    
    document.querySelectorAll('.restaurant-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        const restaurant = results.find(r => r.id === id);
        this.handleChoose(id, restaurant);
      });
    });
    
    document.querySelector('.reject-all-btn').addEventListener('click', () => {
      results.forEach(r => this.state.markRejected(r.id));
      this.startLastChance();
    });
  }

  startLastChance() {
    const remaining = this.state.getRemainingQuota();
    
    if (remaining === 0) {
      this.showGameOver();
      return;
    }
    
    const count = Math.min(GAME_CONFIG.LAST_CHANCE_N, remaining);
    const results = this.matcher.findMatches(
      this.currentUserPrefs,
      this.state.shownIds,
      count
    );
    
    results.forEach(r => this.state.markShown(r.id));
    
    this.currentResults = results;
    this.lastChanceIndex = 0;
    this.showLastChanceCard();
  }

  showLastChanceCard() {
    this.currentPhase = 'lastChance';
    const app = document.getElementById('app');
    
    if (this.lastChanceIndex >= this.currentResults.length) {
      this.showGameOver();
      return;
    }
    
    const r = this.currentResults[this.lastChanceIndex];
    const remaining = this.currentResults.length - this.lastChanceIndex;
    const isLast = remaining === 1;
    
    const title = isLast ? '最後一間。認真選。' : '好，再給你五次機會。';
    
    const dots = Array(this.currentResults.length)
      .fill(0)
      .map((_, i) => `<span class="dot ${i < this.lastChanceIndex ? 'used' : ''}"></span>`)
      .join('');
    
    app.innerHTML = `
      <div class="page page-last-chance">
        <button class="reset-btn">← 重新設定</button>
        <div class="last-chance-content">
          <h2 class="last-chance-title">${title}</h2>
          <div class="counter">
            <p>${this.state.shownIds.length} / ${GAME_CONFIG.MAX_RESTAURANTS_PER_DAY} 間已使用</p>
            <div class="dots">${dots}</div>
          </div>
          
          <div class="swipe-card" data-id="${r.id}">
            <div class="card-match">${r.matchScore}% MATCH</div>
            <h3 class="card-name">${r.name}</h3>
            <div class="card-cuisine">${this.getCuisineEmoji(r.cuisine)} ${r.cuisine}</div>
            <div class="card-meta">
              <span>$${r.price_min}–${r.price_max}</span>
              <span>·</span>
              <span>🚶 ${r.walking_minutes} min</span>
            </div>
            <p class="card-comment">${r.comment}</p>
          </div>
          
          <div class="action-buttons">
            <button class="action-btn reject-btn">✕ 不要</button>
            <button class="action-btn accept-btn">♡ 就吃這間</button>
          </div>
        </div>
      </div>
    `;
    
    const card = document.querySelector('.swipe-card');
    const acceptBtn = document.querySelector('.accept-btn');
    const rejectBtn = document.querySelector('.reject-btn');
    
    acceptBtn.addEventListener('click', () => {
      this.handleChoose(r.id, r);
    });
    
    rejectBtn.addEventListener('click', () => {
      this.handleRejectLastChance(r.id);
    });
    
    // Swipe support
    this.setupSwipe(card, r);
  }

  setupSwipe(card, restaurant) {
    let startX = 0;
    let currentX = 0;
    let isDragging = false;
    
    const handleStart = (e) => {
      isDragging = true;
      startX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
      card.style.transition = 'none';
    };
    
    const handleMove = (e) => {
      if (!isDragging) return;
      currentX = e.type.includes('mouse') ? e.clientX : e.touches[0].clientX;
      const deltaX = currentX - startX;
      card.style.transform = `translateX(${deltaX}px) rotate(${deltaX * 0.05}deg)`;
      
      if (deltaX > 50) {
        card.classList.add('swipe-right');
        card.classList.remove('swipe-left');
      } else if (deltaX < -50) {
        card.classList.add('swipe-left');
        card.classList.remove('swipe-right');
      } else {
        card.classList.remove('swipe-right', 'swipe-left');
      }
    };
    
    const handleEnd = (e) => {
      if (!isDragging) return;
      isDragging = false;
      
      const deltaX = currentX - startX;
      card.style.transition = 'transform 0.3s ease';
      
      if (deltaX > 100) {
        // Swipe right = accept
        card.style.transform = 'translateX(150%) rotate(20deg)';
        setTimeout(() => {
          this.handleChoose(restaurant.id, restaurant);
        }, 300);
      } else if (deltaX < -100) {
        // Swipe left = reject
        card.style.transform = 'translateX(-150%) rotate(-20deg)';
        setTimeout(() => {
          this.handleRejectLastChance(restaurant.id);
        }, 300);
      } else {
        card.style.transform = '';
        card.classList.remove('swipe-right', 'swipe-left');
      }
    };
    
    card.addEventListener('mousedown', handleStart);
    card.addEventListener('mousemove', handleMove);
    card.addEventListener('mouseup', handleEnd);
    card.addEventListener('mouseleave', handleEnd);
    
    card.addEventListener('touchstart', handleStart);
    card.addEventListener('touchmove', handleMove);
    card.addEventListener('touchend', handleEnd);
  }

  handleRejectLastChance(id) {
    this.state.markRejected(id);
    this.lastChanceIndex++;
    
    setTimeout(() => {
      this.showLastChanceCard();
    }, 100);
  }

  showGameOver() {
    this.currentPhase = 'gameOver';
    const app = document.getElementById('app');
    
    app.innerHTML = `
      <div class="page page-game-over">
        <button class="reset-btn">← 重新設定</button>
        <div class="game-over-content">
          <h2 class="game-over-title">好了，你今天沒救了。</h2>
          <p class="game-over-subtitle">AI 已經努力推薦 ${GAME_CONFIG.MAX_RESTAURANTS_PER_DAY} 家。</p>
          <p class="game-over-subtitle">接下來請接受現實。</p>
          
          <div class="fallback-options">
            ${GAME_CONFIG.GAME_OVER_OPTIONS.map(opt => `
              <button class="fallback-btn" data-id="${opt.id}">
                <span class="fallback-emoji">${opt.emoji}</span>
                <span class="fallback-name">${opt.name}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    
    document.querySelectorAll('.fallback-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const option = GAME_CONFIG.GAME_OVER_OPTIONS.find(o => o.id === id);
        this.handleChoose(id, { name: option.name, id: option.id });
      });
    });
  }

  handleChoose(id, restaurant) {
    this.state.markCompleted(id, restaurant);
    this.showComplete();
  }

  showComplete() {
    this.currentPhase = 'complete';
    const app = document.getElementById('app');
    
    const restaurant = this.state.chosenRestaurant;
    const isGameOverOption = ['mcdonalds', '7eleven'].includes(this.state.chosenId);
    
    // Generate walking directions URL
    let mapsUrl = null;
    if (restaurant?.name) {
      if (isGameOverOption) {
        // Generate URL for McDonald's or 7-ELEVEN
        const destinationName = this.state.chosenId === 'mcdonalds' 
          ? '麥當勞 大安站' 
          : '7-ELEVEN 信義路四段';
        mapsUrl = this.getWalkingDirectionsUrl(destinationName);
      } else {
        // Generate URL for regular restaurant
        mapsUrl = this.getWalkingDirectionsUrl(restaurant.name);
      }
    }
    
    app.innerHTML = `
      <div class="page page-complete">
        <button class="reset-btn reset-btn-subtle">← 重新設定</button>
        <div class="complete-content">
          <div class="complete-icon">✓</div>
          <p class="complete-badge">LUNCH LOCKED</p>
          <h2 class="complete-title">今日午餐任務完成</h2>
          <h1 class="complete-restaurant">${restaurant?.name || '未知餐廳'}</h1>
          <p class="complete-subtitle">今天不用再討論了。</p>
          
          ${mapsUrl ? `
            <a href="${mapsUrl}" target="_blank" class="maps-btn">
              出發 →
            </a>
          ` : ''}
          
          <div class="celebration-shapes">
            <div class="celebration-shape c-1"></div>
            <div class="celebration-shape c-2"></div>
            <div class="celebration-shape c-3"></div>
            <div class="celebration-shape c-4"></div>
          </div>
        </div>
        
        <div class="tomorrow-note">
          <p>明天再見</p>
        </div>
      </div>
    `;
  }

  getCuisineEmoji(cuisine) {
    const emojiMap = {
      '美式輕食': '🥗',
      '港式燒臘': '🍗',
      '美式漢堡': '🍔',
      '日式漢堡': '🍔',
      '泰式料理': '🌶️',
      '台式小火鍋': '🍲',
      '火鍋': '🍲',
      '台式便當': '🍱',
      '健康餐盒': '🥙',
      '日式丼飯': '🍚',
      '日式拉麵': '🍜',
      '夏威夷波奇': '🐟',
      '台式小吃': '🥘',
      '日式壽司': '🍣',
      '港式點心': '🥟',
      '日式咖哩': '🍛',
      '義式披薩': '🍕',
      '法式輕食': '🥐',
      '川菜': '🌶️',
      '麻辣燙': '🌶️',
      '中式餃子': '🥟',
      '日式燒肉': '🥩',
      '美式烤雞': '🍗',
      '美式餐廳': '🍔',
      '越南料理': '🍜',
      '美式早午餐': '🍞',
      '韓式料理': '🍚',
      '台式牛肉麵': '🍜',
      '台式小籠包': '🥟',
      '台菜餐廳': '🍱',
      '上海料理': '🥟'
    };
    
    return emojiMap[cuisine] || '🍽️';
  }

  getWalkingDirectionsUrl(destinationName) {
    if (!this.origin) {
      // Fallback if no origin set
      return null;
    }
    
    const origin = encodeURIComponent(this.origin.address);
    const destination = encodeURIComponent(`${destinationName} 台北大安`);
    
    return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=walking`;
  }
}

// Initialize game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new LunchGame();
  });
} else {
  new LunchGame();
}
