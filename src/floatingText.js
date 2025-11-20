export class FloatingText {
    constructor(value, x, y, color = 'white') {
        this.value = value; // Can be string or number
        this.x = x;
        this.y = y;
        this.color = color;
        this.markedForDeletion = false;
        this.life = 0;
        this.maxLife = 50; // frames
        this.velocity = -1; // move up
        this.alpha = 1;
    }

    update() {
        this.y += this.velocity;
        this.life++;
        if (this.life > this.maxLife) {
            this.markedForDeletion = true;
        }
        // Fade out
        if (this.life > this.maxLife - 20) {
            this.alpha -= 0.05;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.font = '20px Arial';
        ctx.shadowColor = 'black';
        ctx.shadowBlur = 2;
        ctx.fillText(this.value, this.x, this.y);
        ctx.restore();
    }
}
