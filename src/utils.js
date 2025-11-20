export function checkCollision(rect1, rect2) {
    return (
        rect1.x < rect2.x + rect2.width &&
        rect1.x + rect1.width > rect2.x &&
        rect1.y < rect2.y + rect2.height &&
        rect1.y + rect1.height > rect2.y
    );
}

export function getDistance(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
}

export function getRandom(min, max) {
    return Math.random() * (max - min) + min;
}

export function removeWhiteBackground(image) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const width = canvas.width;
    const height = canvas.height;

    // Flood fill algorithm to remove only outer white pixels
    // Stack for pixels to visit: [x, y]
    const stack = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
    const visited = new Set();

    while (stack.length > 0) {
        const [x, y] = stack.pop();
        const key = `${x},${y}`;

        if (visited.has(key)) continue;
        visited.add(key);

        if (x < 0 || x >= width || y < 0 || y >= height) continue;

        const i = (y * width + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Check if pixel is white-ish
        if (r > 240 && g > 240 && b > 240) {
            data[i + 3] = 0; // Make transparent

            // Add neighbors
            stack.push([x + 1, y]);
            stack.push([x - 1, y]);
            stack.push([x, y + 1]);
            stack.push([x, y - 1]);
        }
    }

    ctx.putImageData(imageData, 0, 0);

    const newImage = new Image();
    newImage.src = canvas.toDataURL();
    return newImage;
}
