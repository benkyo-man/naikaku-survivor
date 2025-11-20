export class Explosion {
    constructor(game, x, y, radius) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.maxRadius = radius;
        this.markedForDeletion = false;
        this.timer = 0;
        this.maxTime = 500; // ms
        this.opacity = 1;
    }

    update(deltaTime) {
        this.timer += deltaTime;
        if (this.timer > this.maxTime) {
            this.markedForDeletion = true;
        }

        // Expand
        const progress = this.timer / this.maxTime;
        this.radius = 10 + (this.maxRadius - 10) * Math.pow(progress, 0.5); // Fast start, slow end
        this.opacity = 1 - progress;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = 'orange';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'yellow';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}
