import { getRandom } from './utils.js';
import { Item } from './item.js';

export class Enemy {
    constructor(game, image, hp = 10, isBoss = false) {
        this.game = game;
        this.image = image;
        this.isBoss = isBoss;

        // Speed scaling: +2% every 10 seconds
        const speedIntervals = Math.floor(game.gameTime / 10000);
        const speedMultiplier = 1 + (speedIntervals * 0.02);

        if (this.isBoss) {
            this.width = 120;
            this.height = 120;
            this.speed = 80 * speedMultiplier;
            this.hp = hp * 10; // Boss has much more HP
        } else {
            this.width = 40;
            this.height = 40;
            this.speed = getRandom(50, 150) * speedMultiplier;
            this.hp = hp;
        }

        this.maxHp = this.hp;
        this.markedForDeletion = false;

        // Spawn logic: Spawn outside the viewport
        const angle = Math.random() * Math.PI * 2;
        // Spawn radius should be enough to be off-screen
        const radius = Math.sqrt(game.width * game.width + game.height * game.height) / 2 + 100;

        this.x = game.player.x + Math.cos(angle) * radius;
        this.y = game.player.y + Math.sin(angle) * radius;
    }

    update(deltaTime) {
        // Move towards player
        const dx = this.game.player.x - this.x;
        const dy = this.game.player.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 0) {
            this.x += (dx / distance) * this.speed * (deltaTime / 1000);
            this.y += (dy / distance) * this.speed * (deltaTime / 1000);
        }
    }

    draw(ctx) {
        if (this.image.complete) {
            ctx.drawImage(this.image, this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        } else {
            ctx.fillStyle = this.isBoss ? 'red' : 'green';
            ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        }

        // Draw HP Bar
        const barWidth = this.width;
        const barHeight = 5;
        const barX = this.x - this.width / 2;
        const barY = this.y - this.height / 2 - 10;

        // Background (Red)
        ctx.fillStyle = 'red';
        ctx.fillRect(barX, barY, barWidth, barHeight);

        // Foreground (Green)
        const hpPercent = Math.max(0, this.hp / this.maxHp);
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);
    }

    dropItem() {
        // 20% chance for normal, 100% for boss
        if (this.isBoss || Math.random() < 0.2) {
            const rand = Math.random();
            let type;
            if (rand < 0.01) type = 'NUKE'; // 1%
            else if (rand < 0.02) type = 'INVINCIBLE'; // 1% (cum 2%)
            else if (rand < 0.05) type = 'FLAMETHROWER'; // 3% (cum 5%)
            else if (rand < 0.08) type = 'MAGNET'; // 3% (cum 8%)
            else {
                const commonTypes = ['SHOT', 'AURA', 'BEAM', 'MISSILE', 'POTION'];
                type = commonTypes[Math.floor(Math.random() * commonTypes.length)];
            }
            this.game.items.push(new Item(this.game, this.x, this.y, type));
        }
    }
}
