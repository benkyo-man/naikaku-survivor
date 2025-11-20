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
        this.maxTime = 2000; // 2 seconds
    }

    update(deltaTime) {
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
                } else {
                    enemy.hp -= this.damage;
                    this.game.showDamage(enemy.x, enemy.y - 20, this.damage);
                    this.game.soundManager.playHit();
                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        this.game.soundManager.playEnemyDie();
                        this.game.score += enemy.isBoss ? 100 : 10;
                    }
                }
                this.markedForDeletion = true;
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
