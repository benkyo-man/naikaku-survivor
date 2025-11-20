import { getRandom } from './utils.js';
import { Item } from './item.js';

export class Enemy {
    constructor(game, image, hp = 10, isBoss = false) {
        this.game = game;
        this.image = image;
        this.isBoss = isBoss;

        if (this.isBoss) {
            this.width = 120;
            this.height = 120;
            this.speed = 80;
            this.hp = hp * 10; // Boss has much more HP
        } else {
            this.width = 40;
            this.height = 40;
            this.speed = getRandom(50, 150);
            this.hp = hp;
        }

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
    }

    dropItem() {
        // 5% chance for normal, 100% for boss
        if (this.isBoss || Math.random() < 0.05) {
            const types = ['SHOT', 'AURA', 'BEAM', 'MISSILE'];
            const type = types[Math.floor(Math.random() * types.length)];
            this.game.items.push(new Item(this.game, this.x, this.y, type));
        }
    }
}
