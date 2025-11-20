import { Projectile } from './projectile.js';
import { Beam } from './beam.js';
import { checkCollision } from './utils.js';

export class Player {
    constructor(game) {
        this.game = game;
        this.width = 64;
        this.height = 64;
        this.x = 0;
        this.y = 0;
        this.speed = 300; // pixels per second

        this.image = new Image();
        this.image.src = 'assets/player.png';

        this.maxHp = 100;
        this.hp = this.maxHp;

        // Weapon Levels
        this.shotLevel = 1;
        this.auraLevel = 0; // 0 = locked
        this.beamLevel = 0;
        this.missileLevel = 0;

        // Timers
        this.shotTimer = 0;
        this.shotInterval = 500;

        this.beamTimer = 0;
        this.beamInterval = 2000;

        this.missileTimer = 0;
        this.missileInterval = 1500;

        // Area Attack Props
        this.areaAttackRadius = 100;
        this.areaAttackMaxDamage = 0.5;
    }

    upgrade(type) {
        switch (type) {
            case 'SHOT':
                this.shotLevel++;
                if (this.shotLevel > 3) this.shotLevel = 3; // Max level
                if (this.shotLevel === 3) this.shotInterval = 300; // Faster fire
                this.game.showDamage(this.x, this.y - 50, "SHOT UP!");
                break;
            case 'AURA':
                this.auraLevel++;
                this.areaAttackRadius = 150 + (this.auraLevel * 50);
                this.areaAttackMaxDamage = 0.5 + (this.auraLevel * 0.5);
                this.game.showDamage(this.x, this.y - 50, "AURA UP!");
                break;
            case 'BEAM':
                this.beamLevel++;
                this.game.showDamage(this.x, this.y - 50, "BEAM UP!");
                break;
            case 'MISSILE':
                this.missileLevel++;
                this.game.showDamage(this.x, this.y - 50, "MISSILE UP!");
                break;
        }
    }

    update(deltaTime) {
        // Movement
        const speed = this.speed * (deltaTime / 1000);

        if (this.game.autoMode) {
            this.updateAutoMovement(speed);
        } else {
            if (this.game.input.keys.includes('ArrowUp') || this.game.input.keys.includes('w')) this.y -= speed;
            if (this.game.input.keys.includes('ArrowDown') || this.game.input.keys.includes('s')) this.y += speed;
            if (this.game.input.keys.includes('ArrowLeft') || this.game.input.keys.includes('a')) this.x -= speed;
            if (this.game.input.keys.includes('ArrowRight') || this.game.input.keys.includes('d')) this.x += speed;
        }

        // Shot Attack
        if (this.shotTimer > this.shotInterval) {
            this.shoot();
            this.shotTimer = 0;
        } else {
            this.shotTimer += deltaTime;
        }

        // Beam Attack
        if (this.beamLevel > 0) {
            if (this.beamTimer > this.beamInterval) {
                this.shootBeam();
                this.beamTimer = 0;
            } else {
                this.beamTimer += deltaTime;
            }
        }

        // Missile Attack
        if (this.missileLevel > 0) {
            if (this.missileTimer > this.missileInterval) {
                this.shootMissile();
                this.missileTimer = 0;
            } else {
                this.missileTimer += deltaTime;
            }
        }

        // Area Attack Logic
        if (this.auraLevel > 0) {
            this.game.enemies.forEach(enemy => {
                const dx = enemy.x - this.x;
                const dy = enemy.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < this.areaAttackRadius + enemy.width / 2) {
                    const proximityFactor = Math.max(0, 1 - distance / this.areaAttackRadius);
                    const damage = this.areaAttackMaxDamage * proximityFactor;

                    enemy.hp -= damage;

                    if (Math.random() < 0.1 && damage > 0.1) {
                        this.game.showDamage(enemy.x, enemy.y - 20, damage * 10);
                    }

                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        this.game.soundManager.playEnemyDie();
                        this.game.score += enemy.isBoss ? 100 : 10;
                    }
                }
            });
        }
    }

    updateAutoMovement(speed) {
        // Repulsion Field Logic
        let moveX = 0;
        let moveY = 0;
        let enemiesInSight = 0;

        this.game.enemies.forEach(enemy => {
            const dx = this.x - enemy.x;
            const dy = this.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            // Influence range: 300px
            if (distance < 300) {
                // Force is inversely proportional to distance (closer = stronger repulsion)
                const force = 1000 / (distance + 1);
                moveX += (dx / distance) * force;
                moveY += (dy / distance) * force;
                enemiesInSight++;
            }
        });

        // Stay within bounds (soft boundary)
        const centerX = this.game.width / 2;
        const centerY = this.game.height / 2;
        const dxCenter = centerX - this.x;
        const dyCenter = centerY - this.y;
        const distToCenter = Math.sqrt(dxCenter * dxCenter + dyCenter * dyCenter);

        // Gentle pull to center if no enemies or if too far out
        if (enemiesInSight === 0 || distToCenter > 600) {
            moveX += dxCenter * 0.01;
            moveY += dyCenter * 0.01;
        }

        // Normalize and apply speed
        const length = Math.sqrt(moveX * moveX + moveY * moveY);
        if (length > 0) {
            this.x += (moveX / length) * speed;
            this.y += (moveY / length) * speed;
        }
    }

    draw(ctx) {
        if (this.auraLevel > 0) {
            this.drawAreaAttack(ctx);
        }
        this.drawAura(ctx);
        if (this.image.complete) {
            ctx.drawImage(this.image, this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        } else {
            // Fallback if image not loaded
            ctx.fillStyle = 'blue';
            ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        }
    }

    drawAreaAttack(ctx) {
        ctx.save();
        // Radial gradient for effect
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.areaAttackRadius);
        gradient.addColorStop(0, 'rgba(255, 255, 0, 0.5)'); // Center: Strong Yellow
        gradient.addColorStop(1, 'rgba(255, 255, 0, 0.0)'); // Edge: Transparent

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.areaAttackRadius, 0, Math.PI * 2);
        ctx.fill();

        // Outer ring
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }

    drawAura(ctx) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#4facfe';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.width / 2 + 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    getNearestEnemy() {
        let nearestEnemy = null;
        let minDistance = Infinity;

        this.game.enemies.forEach(enemy => {
            const dx = enemy.x - this.x;
            const dy = enemy.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < minDistance) {
                minDistance = distance;
                nearestEnemy = enemy;
            }
        });
        return nearestEnemy;
    }

    shoot() {
        const nearestEnemy = this.getNearestEnemy();

        if (nearestEnemy) {
            // Level 1: Basic Shot
            this.game.projectiles.push(new Projectile(this.game, this.x, this.y, nearestEnemy, 'normal'));
            this.game.soundManager.playShoot();

            // Level 2: Double Shot
            if (this.shotLevel >= 2) {
                setTimeout(() => {
                    if (!nearestEnemy.markedForDeletion) {
                        this.game.projectiles.push(new Projectile(this.game, this.x, this.y, nearestEnemy, 'normal'));
                    }
                }, 100);
            }

            // Level 3: Triple Shot
            if (this.shotLevel >= 3) {
                setTimeout(() => {
                    if (!nearestEnemy.markedForDeletion) {
                        this.game.projectiles.push(new Projectile(this.game, this.x, this.y, nearestEnemy, 'normal'));
                    }
                }, 200);
            }
        }
    }

    shootBeam() {
        const nearestEnemy = this.getNearestEnemy();
        if (nearestEnemy) {
            // Calculate beam end point (extended past enemy)
            const dx = nearestEnemy.x - this.x;
            const dy = nearestEnemy.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const range = 1000; // Long range

            const endX = this.x + (dx / dist) * range;
            const endY = this.y + (dy / dist) * range;

            const width = 20 + (this.beamLevel * 10);
            const damage = 20 + (this.beamLevel * 10);

            // Visual
            this.game.beams.push(new Beam(this.game, this.x, this.y, endX, endY, width));
            this.game.soundManager.playShoot(); // Use shoot sound for now

            // Damage Logic: Line vs Circle collision
            this.game.enemies.forEach(enemy => {
                // Simple distance check to line segment
                const p1 = { x: this.x, y: this.y };
                const p2 = { x: endX, y: endY };
                const p = { x: enemy.x, y: enemy.y };

                // Distance from point p to line segment p1-p2
                const l2 = (p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2;
                if (l2 == 0) return;
                let t = ((p.x - p1.x) * (p2.x - p1.x) + (p.y - p1.y) * (p2.y - p1.y)) / l2;
                t = Math.max(0, Math.min(1, t));
                const projX = p1.x + t * (p2.x - p1.x);
                const projY = p1.y + t * (p2.y - p1.y);
                const distToLine = Math.sqrt((p.x - projX) ** 2 + (p.y - projY) ** 2);

                if (distToLine < width / 2 + enemy.width / 2) {
                    enemy.hp -= damage;
                    this.game.showDamage(enemy.x, enemy.y, damage);
                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        this.game.soundManager.playEnemyDie();
                        this.game.score += enemy.isBoss ? 100 : 10;
                    }
                }
            });
        }
    }

    shootMissile() {
        const nearestEnemy = this.getNearestEnemy();
        if (nearestEnemy) {
            const missile = new Projectile(this.game, this.x, this.y, nearestEnemy, 'missile');
            // Upgrade missile stats
            missile.damage += this.missileLevel * 10;
            missile.blastRadius += this.missileLevel * 20;
            this.game.projectiles.push(missile);
            this.game.soundManager.playShoot();
        }
    }

    checkCollision(enemy) {
        const rect1 = { x: this.x - this.width / 2, y: this.y - this.height / 2, width: this.width, height: this.height };
        const rect2 = { x: enemy.x - enemy.width / 2, y: enemy.y - enemy.height / 2, width: enemy.width, height: enemy.height };
        return checkCollision(rect1, rect2);
    }

    takeDamage(amount) {
        this.hp -= amount;
        if (this.hp < 0) this.hp = 0;
    }
}
