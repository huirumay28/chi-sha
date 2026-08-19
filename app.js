// App State
const app = {
    restaurants: [],
    answers: {},
    currentQuestionIndex: 0,
    suggestions: [],
    currentSuggestionIndex: 0,
    wheelRestaurants: [],
    isSpinning: false,

    questions: [
        {
            id: 'dineType',
            text: '內用還是外帶？',
            type: 'single',
            options: [
                { value: 'dineIn', label: '內用' },
                { value: 'takeout', label: '外帶' },
                { value: 'both', label: '都可以' }
            ]
        },
        {
            id: 'hunger',
            text: '有多餓？',
            type: 'single',
            options: [
                { value: 'light', label: '隨便吃一下' },
                { value: 'normal', label: '正常午餐' },
                { value: 'starving', label: '我可以吃下一頭牛' }
            ]
        },
        {
            id: 'cuisines',
            text: '想吃什麼？',
            type: 'multi',
            options: [
                { value: '台式', label: '台式' },
                { value: '日式', label: '日式' },
                { value: '韓式', label: '韓式' },
                { value: '義式', label: '義式' },
                { value: '美式', label: '美式' },
                { value: '東南亞', label: '東南亞' },
                { value: '港式', label: '港式' },
                { value: '麵', label: '麵' },
                { value: '飯', label: '飯' },
                { value: '鍋', label: '鍋' },
                { value: '輕食', label: '輕食' },
                { value: 'any', label: '隨便啦' }
            ]
        },
        {
            id: 'budget',
            text: '預算？',
            type: 'single',
            options: [
                { value: 'low', label: '省一點 <$150' },
                { value: 'mid', label: '普通 $150–250' },
                { value: 'high', label: '可以吃好一點 $250+' }
            ]
        },
        {
            id: 'time',
            text: '時間？',
            type: 'single',
            options: [
                { value: 'quick', label: '超趕 30 分內' },
                { value: 'normal', label: '正常一小時' },
                { value: 'slow', label: '可以慢慢吃' }
            ]
        }
    ],

    init: async function() {
        try {
            const response = await fetch('restaurants.json');
            this.restaurants = await response.json();
            console.log('Loaded restaurants:', this.restaurants);
        } catch (error) {
            console.error('Failed to load restaurants:', error);
            this.restaurants = [];
        }
    },

    showScreen: function(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
    },

    startQuiz: function() {
        this.answers = {};
        this.currentQuestionIndex = 0;
        this.showScreen('quiz-screen');
        this.renderQuestion();
    },

    renderQuestion: function() {
        const question = this.questions[this.currentQuestionIndex];
        const progress = ((this.currentQuestionIndex + 1) / this.questions.length) * 100;
        
        document.querySelector('.progress-fill').style.width = `${progress}%`;
        document.querySelector('.question-title').textContent = question.text;
        
        const container = document.querySelector('.options-container');
        container.innerHTML = '';
        
        if (question.type === 'multi') {
            container.classList.add('chips');
            
            question.options.forEach(option => {
                const button = document.createElement('button');
                button.className = 'option-chip';
                button.textContent = option.label;
                
                const currentAnswers = this.answers[question.id] || [];
                if (currentAnswers.includes(option.value)) {
                    button.classList.add('selected');
                }
                
                button.onclick = () => this.toggleMultiOption(question.id, option.value, button);
                container.appendChild(button);
            });
            
            const nextButton = document.createElement('button');
            nextButton.className = 'big-button primary next-button';
            nextButton.innerHTML = '<span class="emoji">→</span><span>下一題</span>';
            nextButton.onclick = () => this.nextQuestion();
            container.appendChild(nextButton);
        } else {
            container.classList.remove('chips');
            
            question.options.forEach(option => {
                const button = document.createElement('button');
                button.className = 'option-button';
                button.textContent = option.label;
                button.onclick = () => this.selectSingleOption(question.id, option.value);
                container.appendChild(button);
            });
        }
    },

    toggleMultiOption: function(questionId, value, button) {
        if (!this.answers[questionId]) {
            this.answers[questionId] = [];
        }
        
        const answers = this.answers[questionId];
        const index = answers.indexOf(value);
        
        if (value === 'any') {
            this.answers[questionId] = ['any'];
            document.querySelectorAll('.option-chip').forEach(chip => {
                chip.classList.remove('selected');
            });
            button.classList.add('selected');
        } else {
            const anyIndex = answers.indexOf('any');
            if (anyIndex > -1) {
                answers.splice(anyIndex, 1);
                document.querySelectorAll('.option-chip').forEach(chip => {
                    if (chip.textContent === '隨便啦') {
                        chip.classList.remove('selected');
                    }
                });
            }
            
            if (index > -1) {
                answers.splice(index, 1);
                button.classList.remove('selected');
            } else {
                answers.push(value);
                button.classList.add('selected');
            }
        }
    },

    selectSingleOption: function(questionId, value) {
        this.answers[questionId] = value;
        setTimeout(() => this.nextQuestion(), 200);
    },

    nextQuestion: function() {
        const question = this.questions[this.currentQuestionIndex];
        
        if (question.type === 'multi' && (!this.answers[question.id] || this.answers[question.id].length === 0)) {
            alert('請至少選一個選項～');
            return;
        }
        
        this.currentQuestionIndex++;
        
        if (this.currentQuestionIndex < this.questions.length) {
            this.renderQuestion();
        } else {
            this.showSuggestions();
        }
    },

    previousQuestion: function() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.renderQuestion();
        }
    },

    showSuggestions: function() {
        this.suggestions = this.matchRestaurants();
        this.currentSuggestionIndex = 0;
        
        if (this.suggestions.length === 0) {
            this.suggestions = this.restaurants.slice().sort(() => Math.random() - 0.5).slice(0, 3);
        }
        
        this.renderSuggestion();
        this.showScreen('suggestion-screen');
    },

    matchRestaurants: function() {
        const { dineType, hunger, cuisines, budget, time } = this.answers;
        
        let scored = this.restaurants.map(restaurant => {
            let score = 0;
            
            // Cuisine (strongest weight)
            if (cuisines && !cuisines.includes('any')) {
                const matches = restaurant.cuisines.filter(c => cuisines.includes(c)).length;
                if (matches > 0) {
                    score += matches * 10;
                } else {
                    score -= 5;
                }
            }
            
            // Dine type
            if (dineType === 'dineIn' && restaurant.dineIn) score += 5;
            if (dineType === 'takeout' && restaurant.takeout) score += 5;
            if (dineType === 'both' && restaurant.dineIn && restaurant.takeout) score += 5;
            
            // Budget
            if (budget === restaurant.budget) {
                score += 5;
            } else if (budget === 'mid') {
                score += 2;
            }
            
            // Hunger
            if (hunger && restaurant.hunger.includes(hunger)) {
                score += 3;
            }
            
            // Time
            if (time && restaurant.time.includes(time)) {
                score += 3;
            }
            
            return { restaurant, score };
        });
        
        scored.sort((a, b) => b.score - a.score);
        
        return scored.slice(0, 3).map(item => item.restaurant);
    },

    renderSuggestion: function() {
        const restaurant = this.suggestions[this.currentSuggestionIndex];
        
        document.querySelector('.suggestion-count').textContent = 
            `建議 ${this.currentSuggestionIndex + 1}/${this.suggestions.length}`;
        
        const card = document.querySelector('#suggestion-screen .restaurant-card');
        card.querySelector('.restaurant-name').textContent = restaurant.name;
        
        const tagsContainer = card.querySelector('.restaurant-tags');
        tagsContainer.innerHTML = '';
        
        const tags = [
            ...restaurant.cuisines,
            restaurant.budget === 'low' ? '<$150' : restaurant.budget === 'mid' ? '$150–250' : '$250+',
            restaurant.dineIn && restaurant.takeout ? '內用/外帶' : restaurant.dineIn ? '內用' : '外帶'
        ];
        
        tags.forEach(tag => {
            const tagEl = document.createElement('span');
            tagEl.className = 'tag';
            tagEl.textContent = tag;
            tagsContainer.appendChild(tagEl);
        });
        
        const reason = this.generateReason(restaurant);
        card.querySelector('.restaurant-reason').textContent = reason;
        
        card.querySelector('.maps-button').href = restaurant.mapsUrl;
    },

    generateReason: function(restaurant) {
        const reasons = [
            `因為你想吃${restaurant.cuisines[0]}，這家超讚的啦`,
            `根據你的選擇，${restaurant.name}最適合你`,
            `${restaurant.note || '這家評價很不錯'}`,
            `符合你的預算而且很好吃`,
            `這家的${restaurant.cuisines[0]}料理必吃`,
            `大家都推薦這家`,
            `剛好在你的時間範圍內`,
            `這家${restaurant.dineIn && restaurant.takeout ? '內用外帶都方便' : restaurant.dineIn ? '適合內用' : '外帶超快'}`,
        ];
        
        if (restaurant.note) {
            return restaurant.note;
        }
        
        return reasons[Math.floor(Math.random() * reasons.length)];
    },

    acceptRestaurant: function() {
        const restaurant = this.suggestions[this.currentSuggestionIndex];
        this.showCelebration(restaurant);
    },

    rejectRestaurant: function() {
        if (this.currentSuggestionIndex < this.suggestions.length - 1) {
            this.currentSuggestionIndex++;
            this.renderSuggestion();
        } else {
            this.showScreen('roast-screen');
        }
    },

    forceWheel: function() {
        this.wheelRestaurants = this.suggestions.length > 0 ? this.suggestions : this.restaurants;
        this.goToWheel();
    },

    goToWheel: function() {
        this.wheelRestaurants = this.answers.cuisines && this.answers.cuisines.length > 0 && !this.answers.cuisines.includes('any')
            ? this.matchRestaurants()
            : this.restaurants.slice();
        
        if (this.wheelRestaurants.length === 0) {
            this.wheelRestaurants = this.restaurants.slice();
        }
        
        this.showScreen('wheel-screen');
        setTimeout(() => this.initWheel(), 100);
    },

    initWheel: function() {
        const canvas = document.getElementById('wheel-canvas');
        const ctx = canvas.getContext('2d');
        
        const size = 350;
        canvas.width = size;
        canvas.height = size;
        
        const colors = ['#ff006e', '#fb5607', '#ffbe0b', '#8ac926', '#3a86ff', '#6c5ce7'];
        
        const numSegments = this.wheelRestaurants.length;
        const anglePerSegment = (2 * Math.PI) / numSegments;
        
        this.wheelRestaurants.forEach((restaurant, i) => {
            const startAngle = i * anglePerSegment;
            const endAngle = startAngle + anglePerSegment;
            
            ctx.beginPath();
            ctx.moveTo(size / 2, size / 2);
            ctx.arc(size / 2, size / 2, size / 2, startAngle, endAngle);
            ctx.closePath();
            ctx.fillStyle = colors[i % colors.length];
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.stroke();
            
            ctx.save();
            ctx.translate(size / 2, size / 2);
            ctx.rotate(startAngle + anglePerSegment / 2);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
            ctx.fillText(restaurant.name, size / 3, 5);
            ctx.restore();
        });
        
        canvas.style.transform = 'rotate(0deg)';
    },

    spinWheel: function() {
        if (this.isSpinning) return;
        
        this.isSpinning = true;
        const button = document.querySelector('.spin-button');
        button.disabled = true;
        
        const canvas = document.getElementById('wheel-canvas');
        const randomIndex = Math.floor(Math.random() * this.wheelRestaurants.length);
        
        const anglePerSegment = 360 / this.wheelRestaurants.length;
        const targetAngle = 360 - (randomIndex * anglePerSegment + anglePerSegment / 2);
        const totalRotation = 360 * 5 + targetAngle;
        
        let currentRotation = 0;
        const duration = 3000;
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeOut = 1 - Math.pow(1 - progress, 3);
            currentRotation = totalRotation * easeOut;
            
            canvas.style.transform = `rotate(${currentRotation}deg)`;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.isSpinning = false;
                button.disabled = false;
                setTimeout(() => {
                    this.showCelebration(this.wheelRestaurants[randomIndex]);
                }, 500);
            }
        };
        
        animate();
    },

    showCelebration: function(restaurant) {
        const card = document.querySelector('#celebration-screen .restaurant-card');
        card.querySelector('.restaurant-name').textContent = restaurant.name;
        
        const tagsContainer = card.querySelector('.restaurant-tags');
        tagsContainer.innerHTML = '';
        
        const tags = [
            ...restaurant.cuisines,
            restaurant.budget === 'low' ? '<$150' : restaurant.budget === 'mid' ? '$150–250' : '$250+',
            restaurant.dineIn && restaurant.takeout ? '內用/外帶' : restaurant.dineIn ? '內用' : '外帶'
        ];
        
        tags.forEach(tag => {
            const tagEl = document.createElement('span');
            tagEl.className = 'tag';
            tagEl.textContent = tag;
            tagsContainer.appendChild(tagEl);
        });
        
        card.querySelector('.maps-button').href = restaurant.mapsUrl;
        
        this.showScreen('celebration-screen');
    },

    backToHome: function() {
        this.showScreen('home-screen');
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
