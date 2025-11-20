import { checkCollision } from './utils.js';
import { Explosion } from './explosion.js';

export class Projectile {
    constructor(game, x, y, target, type = 'normal') {
        this.game = game;
        this.x = x;
        this.y = y;
        this.type = type;

        this.markedForDeletion = false;

        if (this.type === 'missile') {
            this.width = 15;
            this.height = 15;
            this.speed = 400;
            this.damage = 30; // Direct hit damage
            this.blastRadius = 150;
            this.blastDamage = 20;
        } else if (this.type === 'flame') {
            this.width = 40;
            this.height = 40;
            this.speed = 500;
            this.damage = 5; // Increased damage
            this.maxTime = 800; // Increased range
        } else {
            this.width = 10;
            this.height = 10;
            this.speed = 600;
            this.damage = 10;
        }

        const dx = target.x - x;
        const dy = target.y - y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        this.vx = (dx / distance) * this.speed;
        this.vy = (dy / distance) * this.speed;

        // Life time to prevent infinite projectiles
        this.timer = 0;
        if (!this.maxTime) this.maxTime = 2000; // Default 2 seconds
    }

    update(deltaTime) {
        if (this.type === 'missile') {
            // Homing Logic
            let nearestEnemy = null;
            let minDistance = Infinity;
            this.game.enemies.forEach(enemy => {
                const dx = enemy.x - this.x;
                const dy = enemy.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < minDistance) {
                    minDistance = dist;
                    nearestEnemy = enemy;
                }
            });

            if (nearestEnemy) {
                const dx = nearestEnemy.x - this.x;
                const dy = nearestEnemy.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // Desired velocity
                const desiredVx = (dx / dist) * this.speed;
                const desiredVy = (dy / dist) * this.speed;

                // Steer towards desired (turn rate)
                const turnRate = 5; // How fast it turns
                this.vx += (desiredVx - this.vx) * turnRate * (deltaTime / 1000);
                this.vy += (desiredVy - this.vy) * turnRate * (deltaTime / 1000);

                // Normalize speed
                const currentSpeed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
                this.vx = (this.vx / currentSpeed) * this.speed;
                this.vy = (this.vy / currentSpeed) * this.speed;
            }
        }

        this.x += this.vx * (deltaTime / 1000);
        this.y += this.vy * (deltaTime / 1000);

        this.timer += deltaTime;
        if (this.timer > this.maxTime) {
            this.markedForDeletion = true;
        }

        // Check collision with enemies
        this.game.enemies.forEach(enemy => {
            if (this.checkCollision(enemy)) {
                if (this.type === 'missile') {
                    this.explode();
                    this.markedForDeletion = true;
                } else if (this.type === 'flame') {
                    enemy.hp -= this.damage;
                    // Don't delete flame on hit (piercing)
                    // But maybe add a hit timer per enemy to avoid instant kill? 
                    // For simplicity, just let it burn. Low damage handles it.
                    if (Math.random() < 0.2) this.game.showDamage(enemy.x, enemy.y - 20, this.damage, 'orange');

                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        this.game.soundManager.playEnemyDie();
                        this.game.score += enemy.isBoss ? 100 : 10;
                    }
                } else {
                    enemy.hp -= this.damage;
                    this.game.showDamage(enemy.x, enemy.y - 20, this.damage);
                    this.game.soundManager.playHit();
                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        this.game.soundManager.playEnemyDie();
                        this.game.score += enemy.isBoss ? 100 : 10;
                    }
                    this.markedForDeletion = true;
                }
            }
        });
    }

    explode() {
        // Visual
        this.game.explosions.push(new Explosion(this.game, this.x, this.y, this.blastRadius));
        this.game.soundManager.playEnemyDie(); // Reuse explosion sound

        // Area Damage
        this.game.enemies.forEach(enemy => {
            const dx = enemy.x - this.x;
            const dy = enemy.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < this.blastRadius) {
                enemy.hp -= this.blastDamage;
                this.game.showDamage(enemy.x, enemy.y - 20, this.blastDamage);
                if (enemy.hp <= 0) {
                    enemy.markedForDeletion = true;
                    this.game.score += enemy.isBoss ? 100 : 10;
                }
            }
        });
    }

    draw(ctx) {
        if (this.type === 'missile') {
            ctx.fillStyle = '#ff44ff';
            ctx.beginPath();
            ctx.moveTo(this.x, this.y - 5);
            ctx.lineTo(this.x + 10, this.y);
            ctx.lineTo(this.x, this.y + 5);
            ctx.lineTo(this.x - 5, this.y);
            ctx.fill();
        } else if (this.type === 'flame') {
            ctx.fillStyle = `rgba(255, 100, 0, ${1 - this.timer / this.maxTime})`; // Fade out
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.width / 2 + Math.random() * 5, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = 'yellow';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.width / 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    checkCollision(enemy) {
        const rect1 = { x: this.x - this.width / 2, y: this.y - this.height / 2, width: this.width, height: this.height };
        const rect2 = { x: enemy.x - enemy.width / 2, y: enemy.y - enemy.height / 2, width: enemy.width, height: enemy.height };
        return checkCollision(rect1, rect2);
    }
}
