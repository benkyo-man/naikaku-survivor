export class Beam {
    constructor(game, x, y, targetX, targetY, width) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.targetX = targetX;
        this.targetY = targetY;
        this.width = width;
        this.markedForDeletion = false;
        this.timer = 0;
        this.maxTime = 300; // ms (short flash)
        this.opacity = 1;
    }

    update(deltaTime) {
        this.timer += deltaTime;
        if (this.timer > this.maxTime) {
            this.markedForDeletion = true;
        }
        this.opacity = 1 - (this.timer / this.maxTime);
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.lineWidth = this.width;
        ctx.lineCap = 'round';

        // Outer glow
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.5)';
        ctx.lineWidth = this.width + 10;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.targetX, this.targetY);
        ctx.stroke();

        // Core
        ctx.strokeStyle = 'white';
        ctx.lineWidth = this.width;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.targetX, this.targetY);
        ctx.stroke();

        ctx.restore();
    }
}
