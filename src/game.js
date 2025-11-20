import { Player } from './player.js';
import { Enemy } from './enemy.js';
import { Projectile } from './projectile.js';
import { removeWhiteBackground } from './utils.js';
import { FloatingText } from './floatingText.js';
import { SoundManager } from './soundManager.js';
import { Item } from './item.js';
import { Explosion } from './explosion.js';
import { Beam } from './beam.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;

        this.soundManager = new SoundManager();
        this.soundManager.init();

        this.sprite = new Image();
        this.sprite.src = 'assets/player.png';
        this.spriteLoaded = false;
        this.sprite.onload = () => {
            this.sprite = removeWhiteBackground(this.sprite);
            this.spriteLoaded = true;
            this.player.image = this.sprite;
        };

        this.player = new Player(this);
        this.enemies = [];
        this.projectiles = [];
        this.floatingTexts = [];
        this.items = [];
        this.explosions = [];
        this.beams = [];

        this.score = 0;
        this.gameTime = 0;
        this.gameOver = false;

        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 500; // ms (Faster spawn)
        this.lastBossMinute = 0;
        this.autoMode = false;

        this.input = {
            keys: []
        };

        window.addEventListener('keydown', e => {
            if (this.input.keys.indexOf(e.key) === -1) {
                this.input.keys.push(e.key);
            }
        });

        window.addEventListener('keyup', e => {
            const index = this.input.keys.indexOf(e.key);
            if (index > -1) {
                this.input.keys.splice(index, 1);
            }
        });

        document.getElementById('restart-btn').addEventListener('click', () => this.restart());

        // Pause Button
        const pauseBtn = document.getElementById('pause-btn');
        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => this.togglePause());
        }
        const resumeBtn = document.getElementById('resume-btn');
        if (resumeBtn) {
            resumeBtn.addEventListener('click', () => this.togglePause());
        }

        // Auto Mode Toggle
        const autoBtn = document.getElementById('auto-mode-btn');
        if (autoBtn) {
            autoBtn.addEventListener('click', () => {
                this.autoMode = !this.autoMode;
                autoBtn.classList.toggle('active');
                autoBtn.innerText = this.autoMode ? 'Auto Mode: ON' : 'Auto Mode: OFF';
            });
        }

        // Start Button
        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                this.soundManager.playBgm();
                document.getElementById('start-screen').classList.add('hidden');
                this.start();
            });
        }
    }

    start() {
        this.lastTime = 0;
        this.animate(0);
    }

    togglePause() {
        this.paused = !this.paused;
        const pauseScreen = document.getElementById('pause-screen');
        if (this.paused) {
            pauseScreen.classList.remove('hidden');
        } else {
            pauseScreen.classList.add('hidden');
            this.lastTime = performance.now(); // Reset lastTime to avoid huge delta
            this.animate(this.lastTime);
        }
    }

    restart() {
        this.player = new Player(this);
        if (this.spriteLoaded) this.player.image = this.sprite;
        this.enemies = [];
        this.projectiles = [];
        this.floatingTexts = [];
        this.items = [];
        this.explosions = [];
        this.beams = [];
        this.score = 0;
        this.gameTime = 0;
        this.gameOver = false;
        this.paused = false;
        this.enemySpawnTimer = 0;
        this.lastBossMinute = 0;
        document.getElementById('game-over').classList.add('hidden');
        document.getElementById('pause-screen').classList.add('hidden');
        this.animate(0);
    }

    resize(width, height) {
        this.width = width;
        this.height = height;
    }

    animate(timeStamp) {
        if (this.gameOver) return;
        if (this.paused) return;

        const deltaTime = timeStamp - this.lastTime;
        this.lastTime = timeStamp;

        this.ctx.clearRect(0, 0, this.width, this.height);

        this.update(deltaTime);
        this.draw(this.ctx);

        requestAnimationFrame(this.animate.bind(this));
    }

    update(deltaTime) {
        this.gameTime += deltaTime;
        this.updateUI();

        this.player.update(deltaTime);

        // Spawning Enemies
        if (this.enemySpawnTimer > this.enemySpawnInterval) {
            if (this.spriteLoaded) {
                // Difficulty scaling based on time
                // Base HP 1, Increases by 30% every 10 seconds (Exponential)
                const intervals = Math.floor(this.gameTime / 10000);
                const difficultyMultiplier = Math.pow(1.3, intervals);
                const baseHp = 1 * difficultyMultiplier;

                this.enemies.push(new Enemy(this, this.sprite, baseHp));
            }
            this.enemySpawnTimer = 0;
            // Decrease interval slightly over time to increase difficulty
            if (this.enemySpawnInterval > 100) this.enemySpawnInterval -= 2; // Faster decrease
        } else {
            this.enemySpawnTimer += deltaTime;
        }

        // Boss Spawning (Every 60 seconds)
        const currentMinute = Math.floor(this.gameTime / 60000);
        if (currentMinute > 0 && currentMinute > this.lastBossMinute) {
            if (this.spriteLoaded) {
                // Boss HP scales heavily
                const bossHp = 50 * currentMinute;
                this.enemies.push(new Enemy(this, this.sprite, bossHp, true));
                this.lastBossMinute = currentMinute;
            }
        }

        // Update Entities
        this.enemies.forEach(enemy => {
            enemy.update(deltaTime);
            if (this.player.checkCollision(enemy)) {
                this.player.takeDamage(1); // Simple damage
            }
        });

        this.items.forEach((item, index) => {
            item.update(deltaTime);
            if (item.markedForDeletion) {
                this.items.splice(index, 1);
            }
        });

        this.explosions.forEach((explosion, index) => {
            explosion.update(deltaTime);
            if (explosion.markedForDeletion) {
                this.explosions.splice(index, 1);
            }
        });

        this.beams.forEach((beam, index) => {
            beam.update(deltaTime);
            if (beam.markedForDeletion) {
                this.beams.splice(index, 1);
            }
        });

        this.projectiles.forEach((projectile, index) => {
            projectile.update(deltaTime);
            if (projectile.markedForDeletion) {
                this.projectiles.splice(index, 1);
            }
        });

        this.floatingTexts.forEach((text, index) => {
            text.update();
            if (text.markedForDeletion) {
                this.floatingTexts.splice(index, 1);
            }
        });

        // Filter dead enemies and drop items
        this.enemies = this.enemies.filter(enemy => {
            if (enemy.markedForDeletion) {
                enemy.dropItem();
                return false;
            }
            return true;
        });

        if (this.player.hp <= 0) {
            this.gameOver = true;
            document.getElementById('game-over').classList.remove('hidden');
        }
    }

    draw(ctx) {
        // Simple camera follow (center player)
        ctx.save();
        ctx.translate(this.width / 2 - this.player.x, this.height / 2 - this.player.y);

        // Draw background grid (optional, for visual reference of movement)
        this.drawGrid(ctx);

        this.items.forEach(item => item.draw(ctx));
        this.player.draw(ctx);
        this.enemies.forEach(enemy => enemy.draw(ctx));
        this.projectiles.forEach(projectile => projectile.draw(ctx));
        this.beams.forEach(beam => beam.draw(ctx));
        this.explosions.forEach(explosion => explosion.draw(ctx));
        this.floatingTexts.forEach(text => text.draw(ctx));

        ctx.restore();
    }

    drawGrid(ctx) {
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        const gridSize = 100;
        const offsetX = Math.floor(this.player.x / gridSize) * gridSize;
        const offsetY = Math.floor(this.player.y / gridSize) * gridSize;

        // Draw a grid around the player
        for (let x = offsetX - this.width; x < offsetX + this.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, offsetY - this.height);
            ctx.lineTo(x, offsetY + this.height);
            ctx.stroke();
        }
        for (let y = offsetY - this.height; y < offsetY + this.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(offsetX - this.width, y);
            ctx.lineTo(offsetX + this.width, y);
            ctx.stroke();
        }
    }

    updateUI() {
        document.getElementById('score').innerText = `Score: ${this.score}`;
        document.getElementById('timer').innerText = (this.gameTime / 1000).toFixed(1);
        const hpPercent = (this.player.hp / this.player.maxHp) * 100;
        document.getElementById('hp-bar').style.width = `${hpPercent}%`;

        // Weapon Levels
        const levelsDiv = document.getElementById('weapon-levels');
        if (levelsDiv) {
            levelsDiv.innerHTML = `
                Shot: Lv ${this.player.shotLevel}<br>
                Aura: Lv ${this.player.auraLevel}<br>
                Beam: Lv ${this.player.beamLevel}<br>
                Missile: Lv ${this.player.missileLevel}
            `;

        }
    }

    showDamage(x, y, damage, color = 'white') {
        this.floatingTexts.push(new FloatingText(damage, x, y, color));
    }

    nukeEnemies() {
        this.enemies.forEach(enemy => {
            enemy.hp = 0;
            enemy.markedForDeletion = true;
            this.soundManager.playEnemyDie();
            this.score += enemy.isBoss ? 100 : 10;
            this.showDamage(enemy.x, enemy.y, "DEAD", "red");
        });
        // Flash screen white?
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(0, 0, this.width, this.height);
    }
}


