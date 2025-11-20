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

        this.image = null; // Set by Game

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

        // Item Effects
        this.invincibleTimer = 0;
        this.flamethrowerTimer = 0;
        this.flamethrowerInterval = 30; // Fast fire rate
        this.flamethrowerAccumulator = 0;

        // Area Attack Props
        this.areaAttackRadius = 100;
    }

    update(deltaTime) {
        // Movement
        let dx = 0;
        let dy = 0;

        if (this.game.autoMode) {
            this.updateAutoMovement(deltaTime);
        } else {
            if (this.game.input.keys.includes('ArrowUp') || this.game.input.keys.includes('w')) dy = -1;
            if (this.game.input.keys.includes('ArrowDown') || this.game.input.keys.includes('s')) dy = 1;
            if (this.game.input.keys.includes('ArrowLeft') || this.game.input.keys.includes('a')) dx = -1;
            if (this.game.input.keys.includes('ArrowRight') || this.game.input.keys.includes('d')) dx = 1;

            if (dx !== 0 || dy !== 0) {
                const length = Math.sqrt(dx * dx + dy * dy);
                dx /= length;
                dy /= length;
                this.x += dx * this.speed * (deltaTime / 1000);
                this.y += dy * this.speed * (deltaTime / 1000);
            }
        }

        // Timers Update
        if (this.invincibleTimer > 0) this.invincibleTimer -= deltaTime;
        if (this.flamethrowerTimer > 0) {
            this.flamethrowerTimer -= deltaTime;
            this.flamethrowerAccumulator += deltaTime;
            if (this.flamethrowerAccumulator > this.flamethrowerInterval) {
                this.shootFlamethrower();
                this.flamethrowerAccumulator = 0;
            }
        }

        // Shooting
        if (this.shotTimer > this.shotInterval) {
            this.shoot();
            this.shotTimer = 0;
        } else {
            this.shotTimer += deltaTime;
        }

        // Beam
        if (this.beamLevel > 0) {
            if (this.beamTimer > this.beamInterval) {
                this.shootBeam();
                this.beamTimer = 0;
            } else {
                this.beamTimer += deltaTime;
            }
        }

        // Missile
        if (this.missileLevel > 0) {
            if (this.missileTimer > this.missileInterval) {
                this.shootMissile();
                this.missileTimer = 0;
            } else {
                this.missileTimer += deltaTime;
            }
        }

        // Holy Aura (Area Attack)
        if (this.auraLevel > 0) {
            this.areaAttackRadius = 100 + (this.auraLevel * 2);
            const baseAuraDamage = 0.5 + (this.auraLevel * 0.05);

            this.game.enemies.forEach(enemy => {
                const dx = enemy.x - this.x;
                const dy = enemy.y - this.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < this.areaAttackRadius) {
                    // Proximity scaling: Closer = more damage
                    const proximityFactor = 1 - (distance / this.areaAttackRadius);
                    const damage = baseAuraDamage * (1 + proximityFactor * 2); // Up to 3x damage

                    enemy.hp -= damage;
                    if (Math.random() < 0.1) this.game.showDamage(enemy.x, enemy.y - 20, Math.floor(damage * 10));

                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        this.game.soundManager.playEnemyDie();
                        this.game.score += enemy.isBoss ? 100 : 10;
                    }
                }
            });
        }

        // Item Pickup
        this.game.items.forEach(item => {
            const dx = item.x - this.x;
            const dy = item.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance < this.width) { // Pickup range
                this.upgrade(item.type);
                item.markedForDeletion = true;
            }
        });
    }

    updateAutoMovement(deltaTime) {
        let moveX = 0;
        let moveY = 0;
        let count = 0;
        const detectionRadius = 300; // Radius to detect enemies

        this.game.enemies.forEach(enemy => {
            const dx = this.x - enemy.x;
            const dy = this.y - enemy.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < detectionRadius) {
                // Repulsion vector: stronger when closer
                const force = (detectionRadius - distance) / detectionRadius;
                moveX += (dx / distance) * force;
                moveY += (dy / distance) * force;
                count++;
            }
        });

        if (count > 0) {
            // Normalize movement vector
            const length = Math.sqrt(moveX * moveX + moveY * moveY);
            if (length > 0) {
                moveX /= length;
                moveY /= length;
                this.x += moveX * this.speed * (deltaTime / 1000);
                this.y += moveY * this.speed * (deltaTime / 1000);
            }
        } else {
            // If no enemies nearby, maybe move towards center or keep moving?
            // For now, just stand still or move slightly to find enemies?
            // Let's just stand still to avoid running into off-screen enemies blindly.
        }
    }

    shoot() {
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

        if (nearestEnemy) {
            // N-way Shot Logic
            const shotCount = 1 + Math.floor(this.shotLevel / 20) * 2;
            const spreadAngle = 0.2; // Radians

            // Calculate base angle to enemy
            const dx = nearestEnemy.x - this.x;
            const dy = nearestEnemy.y - this.y;
            const baseAngle = Math.atan2(dy, dx);

            for (let i = 0; i < shotCount; i++) {
                // Center the spread
                const angleOffset = (i - (shotCount - 1) / 2) * spreadAngle;
                const angle = baseAngle + angleOffset;

                // Create a virtual target for the projectile based on angle
                const target = {
                    x: this.x + Math.cos(angle) * 1000,
                    y: this.y + Math.sin(angle) * 1000
                };

                const p = new Projectile(this.game, this.x, this.y, target, 'normal');
                p.damage = 10 + (this.shotLevel * 1);
                this.game.projectiles.push(p);
            }
            this.game.soundManager.playShoot();
        }
    }

    shootBeam() {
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

        let targetX, targetY;
        if (nearestEnemy) {
            // Calculate direction to nearest enemy
            const dx = nearestEnemy.x - this.x;
            const dy = nearestEnemy.y - this.y;
            const angle = Math.atan2(dy, dx);
            // Extend to a large distance (e.g., 2000px) to cover screen
            const length = 2000;
            targetX = this.x + Math.cos(angle) * length;
            targetY = this.y + Math.sin(angle) * length;
        } else {
            // Random direction if no enemy
            const angle = Math.random() * Math.PI * 2;
            const length = 2000;
            targetX = this.x + Math.cos(angle) * length;
            targetY = this.y + Math.sin(angle) * length;
        }

        const damage = 20 + (this.beamLevel * 2);
        const width = 20 + (this.beamLevel * 0.5);

        // Create visual beam
        this.game.beams.push(new Beam(this.game, this.x, this.y, targetX, targetY, width));

        // Line Collision Logic for Piercing
        // Line segment from (this.x, this.y) to (targetX, targetY)
        const x1 = this.x;
        const y1 = this.y;
        const x2 = targetX;
        const y2 = targetY;

        this.game.enemies.forEach(enemy => {
            // Point-Line Distance
            // |(x2-x1)(y1-y0) - (x1-x0)(y2-y1)| / sqrt((x2-x1)^2 + (y2-y1)^2)
            // where (x0, y0) is enemy center
            const x0 = enemy.x;
            const y0 = enemy.y;

            const numerator = Math.abs((x2 - x1) * (y1 - y0) - (x1 - x0) * (y2 - y1));
            const denominator = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
            const distanceToLine = numerator / denominator;

            // Check if enemy is within beam width (plus enemy radius)
            if (distanceToLine < (width / 2 + enemy.width / 2)) {
                // Also check if enemy is "in front" of the player (dot product > 0)
                // and within the length of the beam (which is huge, so just check dot product)
                const dot = (x0 - x1) * (x2 - x1) + (y0 - y1) * (y2 - y1);
                if (dot > 0) {
                    enemy.hp -= damage;
                    this.game.showDamage(enemy.x, enemy.y - 20, damage, 'cyan');

                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        this.game.soundManager.playEnemyDie();
                        this.game.score += enemy.isBoss ? 100 : 10;
                    }
                }
            }
        });
    }

    shootMissile() {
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

        if (nearestEnemy) {
            const m = new Projectile(this.game, this.x, this.y, nearestEnemy, 'missile');
            m.damage = 30 + (this.missileLevel * 2);
            m.blastRadius = 150 + (this.missileLevel * 2);
            this.game.projectiles.push(m);
            this.game.soundManager.playShoot();
        }
    }

    shootFlamethrower() {
        // Shoot in facing direction or towards nearest enemy? 
        // Let's shoot towards nearest enemy or random if none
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

        let target;
        if (nearestEnemy) {
            target = nearestEnemy;
        } else {
            // Random direction if no enemy
            const angle = Math.random() * Math.PI * 2;
            target = {
                x: this.x + Math.cos(angle) * 100,
                y: this.y + Math.sin(angle) * 100
            };
        }

        // Add some spread
        const angle = Math.atan2(target.y - this.y, target.x - this.x);
        const spread = (Math.random() - 0.5) * 0.5;
        const finalAngle = angle + spread;

        const finalTarget = {
            x: this.x + Math.cos(finalAngle) * 1000,
            y: this.y + Math.sin(finalAngle) * 1000
        };

        const p = new Projectile(this.game, this.x, this.y, finalTarget, 'flame');
        this.game.projectiles.push(p);
    }

    upgrade(type) {
        if (type === 'SHOT') {
            if (this.shotLevel < 99) {
                this.shotLevel++;
                this.shotInterval = Math.max(100, 500 - (this.shotLevel * 2));
            }
        } else if (type === 'AURA') {
            if (this.auraLevel < 99) this.auraLevel++;
        } else if (type === 'BEAM') {
            if (this.beamLevel < 99) this.beamLevel++;
        } else if (type === 'MISSILE') {
            if (this.missileLevel < 99) this.missileLevel++;
        } else if (type === 'POTION') {
            this.hp = Math.min(this.hp + (this.maxHp * 0.5), this.maxHp);
            this.game.showDamage(this.x, this.y - 40, "+HP", "green");
        } else if (type === 'INVINCIBLE') {
            this.invincibleTimer = 10000; // 10 seconds
            this.game.showDamage(this.x, this.y - 60, "INVINCIBLE!", "gold");
        } else if (type === 'FLAMETHROWER') {
            this.flamethrowerTimer = 10000; // 10 seconds
            this.game.showDamage(this.x, this.y - 60, "FLAME ON!", "orange");
        } else if (type === 'NUKE') {
            this.game.nukeEnemies();
            this.game.showDamage(this.x, this.y - 60, "NUKE!", "red");
        } else if (type === 'MAGNET') {
            const upgradeTypes = ['SHOT', 'AURA', 'BEAM', 'MISSILE'];
            this.game.items.forEach(item => {
                if (!item.markedForDeletion && upgradeTypes.includes(item.type)) {
                    item.magnetized = true;
                }
            });
            this.game.showDamage(this.x, this.y - 60, "MAGNET!", "purple");
        }
    }

    draw(ctx) {
        if (this.auraLevel > 0) {
            ctx.save();
            ctx.beginPath();
            const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.areaAttackRadius);
            gradient.addColorStop(0, `rgba(255, 215, 0, 0.5)`);
            gradient.addColorStop(1, `rgba(255, 215, 0, 0.0)`);
            ctx.fillStyle = gradient;
            ctx.arc(this.x, this.y, this.areaAttackRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Invincible Effect
        if (this.invincibleTimer > 0) {
            ctx.save();
            ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 100) * 0.5; // Blinking
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.width, 0, Math.PI * 2);
            ctx.fillStyle = 'white';
            ctx.fill();
            ctx.restore();
        }

        if (this.image) {
            ctx.drawImage(this.image, this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        } else {
            ctx.fillStyle = 'blue';
            ctx.fillRect(this.x - this.width / 2, this.y - this.height / 2, this.width, this.height);
        }
    }

    checkCollision(enemy) {
        const rect1 = { x: this.x - this.width / 2, y: this.y - this.height / 2, width: this.width, height: this.height };
        const rect2 = { x: enemy.x - enemy.width / 2, y: enemy.y - enemy.height / 2, width: enemy.width, height: enemy.height };
        return checkCollision(rect1, rect2);
    }

    takeDamage(amount) {
        if (this.invincibleTimer > 0) return; // No damage if invincible
        this.hp -= amount;
        if (this.hp < 0) this.hp = 0;
    }
}
