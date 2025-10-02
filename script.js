document.addEventListener('DOMContentLoaded', () => {
    // 获取DOM元素
    const canvas = document.getElementById('game-board');
    const ctx = canvas.getContext('2d');
    const scoreElement = document.getElementById('score');
    const finalScoreElement = document.getElementById('final-score');
    const startBtn = document.getElementById('start-btn');
    const pauseBtn = document.getElementById('pause-btn');
    const restartBtn = document.getElementById('restart-btn');
    const gameOverElement = document.getElementById('game-over');
    const playAgainBtn = document.getElementById('play-again-btn');

    // 游戏配置
    const gridSize = 20;
    let snake = [];
    let foods = []; // 改为数组，支持多个食物
    let bombs = []; // 炸弹数组
    let direction = 'right';
    let nextDirection = 'right';
    let score = 0;
    let initialGameSpeed = 200; // 初始速度更慢
    let gameSpeed = initialGameSpeed; // 毫秒
    let gameInterval;
    let isPaused = false;
    let isGameOver = false;
    let gameTime = 0; // 游戏时间计数器
    let lastFoodTime = 0; // 上次生成食物的时间
    let lastBombTime = 0; // 上次生成炸弹的时间
    
    // 水果类型及其效果
    const fruitTypes = [
        { type: 'apple', color: '#e74c3c', points: 10, effect: null },
        { type: 'banana', color: '#f1c40f', points: 15, effect: 'speed' },
        { type: 'blueberry', color: '#3498db', points: 20, effect: 'slow' },
        { type: 'orange', color: '#e67e22', points: 25, effect: 'grow' }
    ];

    // 设置画布大小
    function resizeCanvas() {
        const containerWidth = canvas.parentElement.clientWidth;
        canvas.width = Math.floor(containerWidth / gridSize) * gridSize;
        canvas.height = Math.floor(400 / gridSize) * gridSize;
    }

    // 初始化游戏
    function initGame() {
        resizeCanvas();
        resetGame();
        
        // 添加事件监听器
        window.addEventListener('resize', resizeCanvas);
        document.addEventListener('keydown', handleKeyPress);
        startBtn.addEventListener('click', startGame);
        pauseBtn.addEventListener('click', togglePause);
        restartBtn.addEventListener('click', resetGame);
        playAgainBtn.addEventListener('click', resetGame);
        
        // 添加触摸控制
        setupTouchControls();
    }

    // 重置游戏状态
    function resetGame() {
        clearInterval(gameInterval);
        gameOverElement.classList.add('hidden');
        
        // 初始化蛇
        const centerX = Math.floor(canvas.width / gridSize / 2);
        const centerY = Math.floor(canvas.height / gridSize / 2);
        snake = [
            {x: centerX, y: centerY},
            {x: centerX - 1, y: centerY},
            {x: centerX - 2, y: centerY}
        ];
        
        // 初始化食物和炸弹
        foods = [];
        bombs = [];
        createFood();
        
        // 重置游戏状态
        direction = 'right';
        nextDirection = 'right';
        score = 0;
        scoreElement.textContent = score;
        gameSpeed = initialGameSpeed;
        isPaused = false;
        isGameOver = false;
        gameTime = 0;
        lastFoodTime = 0;
        lastBombTime = 0;
        
        // 绘制初始状态
        draw();
    }

    // 开始游戏
    function startGame() {
        if (isGameOver) {
            resetGame();
        }
        
        if (!gameInterval) {
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
    }

    // 暂停/继续游戏
    function togglePause() {
        if (isGameOver) return;
        
        isPaused = !isPaused;
        pauseBtn.textContent = isPaused ? '继续' : '暂停';
        
        if (isPaused) {
            clearInterval(gameInterval);
            gameInterval = null;
        } else {
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
    }

    // 游戏主循环
    function gameLoop() {
        if (isPaused || isGameOver) return;
        
        // 更新游戏时间
        gameTime++;
        
        // 更新方向
        direction = nextDirection;
        
        // 移动蛇
        moveSnake();
        
        // 检查碰撞
        if (checkCollision()) {
            gameOver();
            return;
        }
        
        // 检查是否吃到食物
        let foodEaten = false;
        for (let i = 0; i < foods.length; i++) {
            if (snake[0].x === foods[i].x && snake[0].y === foods[i].y) {
                // 增加分数
                score += foods[i].points;
                scoreElement.textContent = score;
                
                // 应用特殊效果
                applyFruitEffect(foods[i]);
                
                // 移除被吃掉的食物
                foods.splice(i, 1);
                foodEaten = true;
                
                // 立即生成新水果
                createFood();
                
                // 加快游戏速度（基于分数）
                updateGameSpeed();
                
                break;
            }
        }
        
        // 如果没有吃到食物，则删除尾部
        if (!foodEaten) {
            snake.pop();
        }
        
        // 检查是否碰到炸弹
        for (let i = 0; i < bombs.length; i++) {
            if (snake[0].x === bombs[i].x && snake[0].y === bombs[i].y) {
                gameOver();
                return;
            }
        }
        
        // 根据游戏时间生成新的食物
        if (foods.length < Math.min(1 + Math.floor(gameTime / 500), 4) && gameTime - lastFoodTime > 100) {
            createFood();
        }
        
        // 根据游戏时间生成炸弹
        if (gameTime > 300 && bombs.length < Math.min(1 + Math.floor(gameTime / 1000), 3) && gameTime - lastBombTime > 200) {
            createBomb();
        }
        
        // 移除过期的炸弹
        for (let i = bombs.length - 1; i >= 0; i--) {
            if (gameTime - bombs[i].createdAt > bombs[i].duration) {
                bombs.splice(i, 1);
            }
        }
        
        // 绘制游戏
        draw();
    }
    
    // 应用水果特殊效果
    function applyFruitEffect(fruit) {
        switch(fruit.effect) {
            case 'speed':
                // 香蕉：临时加速
                gameSpeed = Math.max(gameSpeed - 30, 50);
                clearInterval(gameInterval);
                gameInterval = setInterval(gameLoop, gameSpeed);
                break;
            case 'slow':
                // 蓝莓：临时减速
                gameSpeed = Math.min(gameSpeed + 30, 200);
                clearInterval(gameInterval);
                gameInterval = setInterval(gameLoop, gameSpeed);
                break;
            case 'grow':
                // 橙子：额外增长
                // 在蛇尾添加两个新段
                const tail = snake[snake.length - 1];
                snake.push({x: tail.x, y: tail.y});
                snake.push({x: tail.x, y: tail.y});
                break;
        }
    }
    
    // 更新游戏速度
    function updateGameSpeed() {
        // 基于分数计算游戏速度
        const newSpeed = Math.max(initialGameSpeed - Math.floor(score / 30) * 5, 60);
        
        // 如果速度有变化，更新游戏循环
        if (newSpeed !== gameSpeed) {
            gameSpeed = newSpeed;
            clearInterval(gameInterval);
            gameInterval = setInterval(gameLoop, gameSpeed);
        }
    }

    // 移动蛇
    function moveSnake() {
        const head = {x: snake[0].x, y: snake[0].y};
        
        switch (direction) {
            case 'up':
                head.y--;
                break;
            case 'down':
                head.y++;
                break;
            case 'left':
                head.x--;
                break;
            case 'right':
                head.x++;
                break;
        }
        
        // 添加新的头部
        snake.unshift(head);
    }

    // 检查碰撞
    function checkCollision() {
        const head = snake[0];
        
        // 检查墙壁碰撞
        if (
            head.x < 0 || 
            head.y < 0 || 
            head.x >= canvas.width / gridSize || 
            head.y >= canvas.height / gridSize
        ) {
            return true;
        }
        
        // 检查自身碰撞（从第二个身体部分开始检查）
        for (let i = 1; i < snake.length; i++) {
            if (head.x === snake[i].x && head.y === snake[i].y) {
                return true;
            }
        }
        
        return false;
    }

    // 创建食物
    function createFood() {
        const maxX = Math.floor(canvas.width / gridSize) - 1;
        const maxY = Math.floor(canvas.height / gridSize) - 1;
        
        // 随机选择一种水果类型
        const fruitIndex = Math.floor(Math.random() * fruitTypes.length);
        const fruitType = fruitTypes[fruitIndex];
        
        // 生成随机位置
        let newFood;
        let foodOnSnake;
        let foodOnExistingFood;
        let foodOnBomb;
        
        do {
            foodOnSnake = false;
            foodOnExistingFood = false;
            foodOnBomb = false;
            
            newFood = {
                x: Math.floor(Math.random() * maxX),
                y: Math.floor(Math.random() * maxY),
                type: fruitType.type,
                color: fruitType.color,
                points: fruitType.points,
                effect: fruitType.effect,
                createdAt: gameTime // 记录创建时间
            };
            
            // 检查食物是否在蛇身上
            for (let segment of snake) {
                if (segment.x === newFood.x && segment.y === newFood.y) {
                    foodOnSnake = true;
                    break;
                }
            }
            
            // 检查食物是否与现有食物重叠
            for (let existingFood of foods) {
                if (existingFood.x === newFood.x && existingFood.y === newFood.y) {
                    foodOnExistingFood = true;
                    break;
                }
            }
            
            // 检查食物是否与炸弹重叠
            for (let bomb of bombs) {
                if (bomb.x === newFood.x && bomb.y === newFood.y) {
                    foodOnBomb = true;
                    break;
                }
            }
        } while (foodOnSnake || foodOnExistingFood || foodOnBomb);
        
        foods.push(newFood);
        lastFoodTime = gameTime;
    }
    
    // 创建炸弹
    function createBomb() {
        const maxX = Math.floor(canvas.width / gridSize) - 1;
        const maxY = Math.floor(canvas.height / gridSize) - 1;
        
        // 生成随机位置
        let newBomb;
        let bombOnSnake;
        let bombOnFood;
        let bombOnExistingBomb;
        
        do {
            bombOnSnake = false;
            bombOnFood = false;
            bombOnExistingBomb = false;
            
            newBomb = {
                x: Math.floor(Math.random() * maxX),
                y: Math.floor(Math.random() * maxY),
                createdAt: gameTime, // 记录创建时间
                duration: 100 + Math.floor(Math.random() * 100) // 炸弹持续时间（随机100-200个游戏周期）
            };
            
            // 检查炸弹是否在蛇身上
            for (let segment of snake) {
                if (segment.x === newBomb.x && segment.y === newBomb.y) {
                    bombOnSnake = true;
                    break;
                }
            }
            
            // 检查炸弹是否与食物重叠
            for (let food of foods) {
                if (food.x === newBomb.x && food.y === newBomb.y) {
                    bombOnFood = true;
                    break;
                }
            }
            
            // 检查炸弹是否与现有炸弹重叠
            for (let existingBomb of bombs) {
                if (existingBomb.x === newBomb.x && existingBomb.y === newBomb.y) {
                    bombOnExistingBomb = true;
                    break;
                }
            }
        } while (bombOnSnake || bombOnFood || bombOnExistingBomb);
        
        bombs.push(newBomb);
        lastBombTime = gameTime;
    }

    // 绘制游戏
    function draw() {
        // 清空画布
        ctx.fillStyle = '#222';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // 绘制蛇
        snake.forEach((segment, index) => {
            const x = segment.x * gridSize;
            const y = segment.y * gridSize;
            const size = gridSize - 1;
            
            if (index === 0) {
                // 绘制蛇头
                ctx.fillStyle = '#2E7D32';
                
                // 根据方向绘制蛇头形状
                ctx.beginPath();
                switch(direction) {
                    case 'up':
                        // 三角形蛇头朝上
                        ctx.moveTo(x + size/2, y);
                        ctx.lineTo(x, y + size);
                        ctx.lineTo(x + size, y + size);
                        break;
                    case 'down':
                        // 三角形蛇头朝下
                        ctx.moveTo(x + size/2, y + size);
                        ctx.lineTo(x, y);
                        ctx.lineTo(x + size, y);
                        break;
                    case 'left':
                        // 三角形蛇头朝左
                        ctx.moveTo(x, y + size/2);
                        ctx.lineTo(x + size, y);
                        ctx.lineTo(x + size, y + size);
                        break;
                    case 'right':
                        // 三角形蛇头朝右
                        ctx.moveTo(x + size, y + size/2);
                        ctx.lineTo(x, y);
                        ctx.lineTo(x, y + size);
                        break;
                }
                ctx.closePath();
                ctx.fill();
                
                // 绘制眼睛
                ctx.fillStyle = 'white';
                
                // 根据方向确定眼睛位置
                let eyeX1, eyeY1, eyeX2, eyeY2;
                const eyeSize = size / 6;
                
                switch(direction) {
                    case 'up':
                        eyeX1 = x + size/3;
                        eyeY1 = y + size/3;
                        eyeX2 = x + size*2/3;
                        eyeY2 = y + size/3;
                        break;
                    case 'down':
                        eyeX1 = x + size/3;
                        eyeY1 = y + size*2/3;
                        eyeX2 = x + size*2/3;
                        eyeY2 = y + size*2/3;
                        break;
                    case 'left':
                        eyeX1 = x + size/3;
                        eyeY1 = y + size/3;
                        eyeX2 = x + size/3;
                        eyeY2 = y + size*2/3;
                        break;
                    case 'right':
                        eyeX1 = x + size*2/3;
                        eyeY1 = y + size/3;
                        eyeX2 = x + size*2/3;
                        eyeY2 = y + size*2/3;
                        break;
                }
                
                ctx.beginPath();
                ctx.arc(eyeX1, eyeY1, eyeSize, 0, Math.PI * 2);
                ctx.arc(eyeX2, eyeY2, eyeSize, 0, Math.PI * 2);
                ctx.fill();
                
                // 绘制瞳孔
                ctx.fillStyle = 'black';
                ctx.beginPath();
                ctx.arc(eyeX1, eyeY1, eyeSize/2, 0, Math.PI * 2);
                ctx.arc(eyeX2, eyeY2, eyeSize/2, 0, Math.PI * 2);
                ctx.fill();
                
                // 绘制舌头
                ctx.fillStyle = '#e74c3c';
                ctx.beginPath();
                
                let tongueX, tongueY, tongueEndX, tongueEndY;
                
                switch(direction) {
                    case 'up':
                        tongueX = x + size/2;
                        tongueY = y;
                        tongueEndX = x + size/2;
                        tongueEndY = y - size/3;
                        break;
                    case 'down':
                        tongueX = x + size/2;
                        tongueY = y + size;
                        tongueEndX = x + size/2;
                        tongueEndY = y + size + size/3;
                        break;
                    case 'left':
                        tongueX = x;
                        tongueY = y + size/2;
                        tongueEndX = x - size/3;
                        tongueEndY = y + size/2;
                        break;
                    case 'right':
                        tongueX = x + size;
                        tongueY = y + size/2;
                        tongueEndX = x + size + size/3;
                        tongueEndY = y + size/2;
                        break;
                }
                
                // 绘制分叉舌头
                ctx.moveTo(tongueX, tongueY);
                ctx.lineTo(tongueEndX, tongueEndY);
                ctx.moveTo(tongueX, tongueY);
                
                // 舌头分叉
                if (direction === 'up' || direction === 'down') {
                    ctx.lineTo(tongueEndX - size/6, tongueEndY);
                    ctx.moveTo(tongueX, tongueY);
                    ctx.lineTo(tongueEndX + size/6, tongueEndY);
                } else {
                    ctx.lineTo(tongueEndX, tongueEndY - size/6);
                    ctx.moveTo(tongueX, tongueY);
                    ctx.lineTo(tongueEndX, tongueEndY + size/6);
                }
                
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#e74c3c';
                ctx.stroke();
                ctx.lineWidth = 1;
                
            } else {
                // 绘制蛇身为椭圆形，增强丝滑感
                const baseColor = index % 2 === 0 ? '#4CAF50' : '#388E3C';
                const highlightColor = '#5CDB5C';
                const shadowColor = '#2E7D32';
                
                // 确定椭圆方向
                let xRadius, yRadius;
                if (index > 0) {
                    // 根据与前一节的位置关系确定椭圆方向
                    const prevSegment = snake[index - 1];
                    const isHorizontal = prevSegment.x !== snake[index].x;
                    
                    if (isHorizontal) {
                        // 水平方向的椭圆
                        xRadius = size/1.5;
                        yRadius = size/2.2;
                    } else {
                        // 垂直方向的椭圆
                        xRadius = size/2.2;
                        yRadius = size/1.5;
                    }
                } else {
                    // 默认椭圆
                    xRadius = size/2;
                    yRadius = size/2;
                }
                
                // 绘制椭圆形蛇身
                ctx.fillStyle = baseColor;
                ctx.beginPath();
                ctx.ellipse(x + size/2, y + size/2, xRadius, yRadius, 0, 0, Math.PI * 2);
                ctx.fill();
                
                // 添加高光效果增强立体感
                ctx.fillStyle = highlightColor;
                ctx.beginPath();
                ctx.ellipse(x + size/2 - xRadius/4, y + size/2 - yRadius/4, xRadius/2, yRadius/2, 0, 0, Math.PI * 2);
                ctx.fill();
                
                // 添加阴影效果
                ctx.fillStyle = shadowColor;
                ctx.beginPath();
                ctx.ellipse(x + size/2 + xRadius/4, y + size/2 + yRadius/4, xRadius/3, yRadius/3, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // 绘制所有食物
        foods.forEach(food => {
            const foodX = food.x * gridSize;
            const foodY = food.y * gridSize;
            const foodSize = gridSize - 1;
            
            switch(food.type) {
                case 'apple':
                    // 绘制苹果 - 更立体的效果
                    // 主体
                    ctx.fillStyle = food.color;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/2, foodSize/2, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 添加渐变效果增强立体感
                    const appleGradient = ctx.createRadialGradient(
                        foodX + foodSize/3, foodY + foodSize/3, foodSize/10,
                        foodX + foodSize/2, foodY + foodSize/2, foodSize/2
                    );
                    appleGradient.addColorStop(0, '#e74c3c');
                    appleGradient.addColorStop(0.7, '#c0392b');
                    appleGradient.addColorStop(1, '#a93226');
                    
                    ctx.fillStyle = appleGradient;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/2, foodSize/2, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 绘制苹果高光 - 更明显
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/3, foodY + foodSize/3, foodSize/5, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 绘制苹果梗 - 更立体
                    const stemGradient = ctx.createLinearGradient(
                        foodX + foodSize/2 - 1, foodY,
                        foodX + foodSize/2 + 1, foodY
                    );
                    stemGradient.addColorStop(0, '#7f8c8d');
                    stemGradient.addColorStop(1, '#34495e');
                    
                    ctx.fillStyle = stemGradient;
                    ctx.fillRect(foodX + foodSize/2 - 1, foodY, 2, foodSize/4);
                    
                    // 绘制苹果叶子 - 更立体
                    const leafGradient = ctx.createRadialGradient(
                        foodX + foodSize/2 + 3, foodY + foodSize/8, 1,
                        foodX + foodSize/2 + 3, foodY + foodSize/8, 3
                    );
                    leafGradient.addColorStop(0, '#2ecc71');
                    leafGradient.addColorStop(1, '#27ae60');
                    
                    ctx.fillStyle = leafGradient;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2 + 3, foodY + foodSize/8, 3, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                    
                case 'banana':
                    // 绘制香蕉 - 更立体
                    const bananaGradient = ctx.createRadialGradient(
                        foodX + foodSize/2, foodY + foodSize/2, foodSize/10,
                        foodX + foodSize/2, foodY + foodSize/2, foodSize/3
                    );
                    bananaGradient.addColorStop(0, '#f1c40f');
                    bananaGradient.addColorStop(0.8, '#f39c12');
                    bananaGradient.addColorStop(1, '#e67e22');
                    
                    ctx.fillStyle = bananaGradient;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/2, foodSize/3, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 绘制香蕉高光 - 更明显
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/3, foodY + foodSize/3, foodSize/6, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 添加香蕉纹理
                    ctx.strokeStyle = '#d35400';
                    ctx.lineWidth = 0.5;
                    ctx.beginPath();
                    ctx.moveTo(foodX + foodSize/3, foodY + foodSize/4);
                    ctx.lineTo(foodX + foodSize*2/3, foodY + foodSize*3/4);
                    ctx.stroke();
                    ctx.lineWidth = 1;
                    break;
                    
                case 'blueberry':
                    // 绘制蓝莓 - 更立体
                    const blueberryGradient = ctx.createRadialGradient(
                        foodX + foodSize/3, foodY + foodSize/3, foodSize/10,
                        foodX + foodSize/2, foodY + foodSize/2, foodSize/2 - 1
                    );
                    blueberryGradient.addColorStop(0, '#3498db');
                    blueberryGradient.addColorStop(0.7, '#2980b9');
                    blueberryGradient.addColorStop(1, '#1f618d');
                    
                    ctx.fillStyle = blueberryGradient;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/2, foodSize/2 - 1, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 绘制蓝莓顶部 - 更立体
                    const stemGradient = ctx.createRadialGradient(
                        foodX + foodSize/2, foodY + foodSize/4, foodSize/12,
                        foodX + foodSize/2, foodY + foodSize/4, foodSize/6
                    );
                    stemGradient.addColorStop(0, '#34495e');
                    stemGradient.addColorStop(1, '#2c3e50');
                    
                    ctx.fillStyle = stemGradient;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/4, foodSize/6, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 绘制蓝莓高光 - 更明显
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/3, foodY + foodSize/3, foodSize/8, 0, Math.PI * 2);
                    ctx.fill();
                    break;
                    
                case 'orange':
                    // 绘制橙子 - 更立体
                    const orangeGradient = ctx.createRadialGradient(
                        foodX + foodSize/3, foodY + foodSize/3, foodSize/10,
                        foodX + foodSize/2, foodY + foodSize/2, foodSize/2
                    );
                    orangeGradient.addColorStop(0, '#f39c12');
                    orangeGradient.addColorStop(0.7, '#e67e22');
                    orangeGradient.addColorStop(1, '#d35400');
                    
                    ctx.fillStyle = orangeGradient;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/2, foodSize/2, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 绘制橙子纹理 - 更明显
                    ctx.strokeStyle = '#d35400';
                    ctx.lineWidth = 0.8;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/2, foodSize/3, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.lineWidth = 1;
                    
                    // 绘制橙子顶部 - 更立体
                    const orangeStemGradient = ctx.createRadialGradient(
                        foodX + foodSize/2, foodY + foodSize/5, foodSize/16,
                        foodX + foodSize/2, foodY + foodSize/5, foodSize/8
                    );
                    orangeStemGradient.addColorStop(0, '#27ae60');
                    orangeStemGradient.addColorStop(1, '#2ecc71');
                    
                    ctx.fillStyle = orangeStemGradient;
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/2, foodY + foodSize/5, foodSize/8, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 添加高光
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                    ctx.beginPath();
                    ctx.arc(foodX + foodSize/3, foodY + foodSize/3, foodSize/6, 0, Math.PI * 2);
                    ctx.fill();
                    break;
            }
        });
        
        // 绘制炸弹
        bombs.forEach(bomb => {
            const bombX = bomb.x * gridSize;
            const bombY = bomb.y * gridSize;
            const bombSize = gridSize - 1;
            
            // 炸弹闪烁效果（基于游戏时间）
            const blinkRate = Math.floor(gameTime / 5) % 2 === 0;
            
            // 炸弹主体
            ctx.fillStyle = blinkRate ? '#2c3e50' : '#34495e';
            ctx.beginPath();
            ctx.arc(bombX + bombSize/2, bombY + bombSize/2, bombSize/2, 0, Math.PI * 2);
            ctx.fill();
            
            // 炸弹引线
            ctx.strokeStyle = '#95a5a6';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bombX + bombSize/2, bombY + bombSize/4);
            ctx.lineTo(bombX + bombSize/2, bombY);
            ctx.stroke();
            ctx.lineWidth = 1;
            
            // 炸弹顶部
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.arc(bombX + bombSize/2, bombY, 3, 0, Math.PI * 2);
            ctx.fill();
            
            // 炸弹高光
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(bombX + bombSize/3, bombY + bombSize/3, bombSize/6, 0, Math.PI * 2);
            ctx.fill();
            
            // 显示炸弹消失倒计时（仅当即将消失时）
            const remainingTime = bomb.duration - (gameTime - bomb.createdAt);
            if (remainingTime < 30) {
                ctx.fillStyle = '#fff';
                ctx.font = '10px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(Math.ceil(remainingTime / 10), bombX + bombSize/2, bombY + bombSize/2 + 3);
            }
        });
    }

    // 处理键盘输入
    function handleKeyPress(event) {
        switch (event.key) {
            case 'ArrowUp':
                if (direction !== 'down') {
                    nextDirection = 'up';
                }
                break;
            case 'ArrowDown':
                if (direction !== 'up') {
                    nextDirection = 'down';
                }
                break;
            case 'ArrowLeft':
                if (direction !== 'right') {
                    nextDirection = 'left';
                }
                break;
            case 'ArrowRight':
                if (direction !== 'left') {
                    nextDirection = 'right';
                }
                break;
            case ' ':  // 空格键
                if (isGameOver) {
                    resetGame();
                    startGame();
                } else {
                    togglePause();
                }
                break;
        }
    }

    // 设置触摸控制
    function setupTouchControls() {
        let touchStartX = 0;
        let touchStartY = 0;
        
        canvas.addEventListener('touchstart', function(e) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            e.preventDefault();
        }, false);
        
        canvas.addEventListener('touchmove', function(e) {
            e.preventDefault();
        }, false);
        
        canvas.addEventListener('touchend', function(e) {
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const dx = touchEndX - touchStartX;
            const dy = touchEndY - touchStartY;
            
            // 确定滑动方向
            if (Math.abs(dx) > Math.abs(dy)) {
                // 水平滑动
                if (dx > 0 && direction !== 'left') {
                    nextDirection = 'right';
                } else if (dx < 0 && direction !== 'right') {
                    nextDirection = 'left';
                }
            } else {
                // 垂直滑动
                if (dy > 0 && direction !== 'up') {
                    nextDirection = 'down';
                } else if (dy < 0 && direction !== 'down') {
                    nextDirection = 'up';
                }
            }
            
            e.preventDefault();
        }, false);
    }

    // 游戏结束
    function gameOver() {
        clearInterval(gameInterval);
        gameInterval = null;
        isGameOver = true;
        
        // 显示游戏结束界面
        finalScoreElement.textContent = score;
        gameOverElement.classList.remove('hidden');
    }

    // 初始化游戏
    initGame();
});