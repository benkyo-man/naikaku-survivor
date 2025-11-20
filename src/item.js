import { checkCollision } from './utils.js';

export class Item {
    constructor(game, x, y, type) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.type = type; // 'SHOT', 'AURA', 'BEAM', 'MISSILE'
        this.width = 30;
        this.height = 30;
        this.markedForDeletion = false;

        // Float animation
        this.angle = 0;
        this.baseY = y;
    }

    update(deltaTime) {
        if (this.magnetized) {
            const dx = this.game.player.x - this.x;
            const dy = this.game.player.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance > 0) {
                this.x += (dx / distance) * 800 * (deltaTime / 1000); // Fast speed
                this.y += (dy / distance) * 800 * (deltaTime / 1000);
            }
        } else {
            this.angle += deltaTime * 0.005;
            this.y = this.baseY + Math.sin(this.angle) * 5;
        }

        // Check collision with player
        if (this.checkCollision(this.game.player)) {
            this.game.player.upgrade(this.type);
            this.markedForDeletion = true;
            // Play pickup sound (using hit sound for now or add new one later)
            // this.game.soundManager.playPickup(); 
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Draw background glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'white';

        // Draw shape based on type
        switch (this.type) {
            case 'SHOT':
                ctx.fillStyle = '#ff4444'; // Red
                ctx.fillRect(-15, -15, 30, 30);
                ctx.fillStyle = 'white';
                ctx.font = '20px Arial';
                ctx.fillText('S', -7, 7);
                break;
            case 'AURA':
                ctx.fillStyle = '#ffff44'; // Yellow
                ctx.beginPath();
                ctx.arc(0, 0, 15, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'black';
                ctx.font = '20px Arial';
                ctx.fillText('A', -7, 7);
                break;
            case 'BEAM':
                ctx.fillStyle = '#44ffff'; // Cyan
                ctx.beginPath();
                ctx.moveTo(0, -15);
                ctx.lineTo(15, 15);
                ctx.lineTo(-15, 15);
                ctx.fill();
                ctx.fillStyle = 'black';
                ctx.font = '20px Arial';
                ctx.fillText('B', -7, 7);
                break;
            case 'MISSILE':
                ctx.fillStyle = '#ff44ff'; // Magenta
                ctx.beginPath();
                ctx.moveTo(-15, -15);
                ctx.lineTo(15, 0);
                ctx.lineTo(-15, 15);
                ctx.fill();
                ctx.fillStyle = 'white';
                ctx.font = '20px Arial';
                ctx.fillText('M', -8, 7);
                break;
            case 'POTION':
                ctx.fillStyle = '#44ff44'; // Green
                ctx.beginPath();
                ctx.arc(0, 0, 15, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'white';
                ctx.font = '24px Arial';
                ctx.fillText('+', -7, 8);
                break;
            case 'INVINCIBLE':
                ctx.fillStyle = 'gold';
                ctx.beginPath();
                ctx.moveTo(0, -15);
                ctx.lineTo(4, -5);
                ctx.lineTo(15, -5);
                ctx.lineTo(6, 2);
                ctx.lineTo(9, 15);
                ctx.lineTo(0, 8);
                ctx.lineTo(-9, 15);
                ctx.lineTo(-6, 2);
                ctx.lineTo(-15, -5);
                ctx.lineTo(-4, -5);
                ctx.closePath();
                ctx.fill();
                break;
            case 'FLAMETHROWER':
                ctx.fillStyle = 'orange';
                ctx.fillRect(-15, -15, 30, 30);
                ctx.fillStyle = 'red';
                ctx.font = '20px Arial';
                ctx.fillText('F', -6, 7);
                break;
            case 'NUKE':
                ctx.fillStyle = 'black';
                ctx.beginPath();
                ctx.arc(0, 0, 15, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'red';
                ctx.font = '20px Arial';
                ctx.fillText('☢', -8, 7);
                break;
            case 'MAGNET':
                ctx.fillStyle = 'blue';
                ctx.beginPath();
                ctx.arc(0, 0, 15, Math.PI, 0); // Semi-circle
                ctx.lineTo(15, 15);
                ctx.lineTo(5, 15);
                ctx.lineTo(5, 0);
                ctx.arc(0, 0, 5, 0, Math.PI, true); // Inner arch
                ctx.lineTo(-5, 15);
                ctx.lineTo(-15, 15);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = 'white'; // Tips
                ctx.fillRect(-15, 10, 10, 5);
                ctx.fillRect(5, 10, 10, 5);
                break;
        }
        ctx.restore();
    }

    checkCollision(player) {
        const rect1 = { x: this.x - this.width / 2, y: this.y - this.height / 2, width: this.width, height: this.height };
        const rect2 = { x: player.x - player.width / 2, y: player.y - player.height / 2, width: player.width, height: player.height };
        return checkCollision(rect1, rect2);
    }
}
