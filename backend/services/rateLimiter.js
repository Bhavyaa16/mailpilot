const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Allows at most `limit` units in any rolling window. Callers wait their turn.
class RateLimiter {
    constructor(limit, windowMs = 60_000) {
        this.limit = limit;
        this.windowMs = windowMs;
        this.spent = [];
        this.queue = Promise.resolve();
    }

    take(units) {
        const turn = this.queue.then(() => this.#wait(units));
        this.queue = turn.catch(() => {});
        return turn;
    }

    async #wait(units) {
        for (;;) {
            const now = Date.now();
            this.spent = this.spent.filter((s) => now - s.at < this.windowMs);
            const used = this.spent.reduce((sum, s) => sum + s.units, 0);
            if (used + units <= this.limit || this.spent.length === 0) {
                this.spent.push({ at: now, units });
                return;
            }
            await sleep(this.spent[0].at + this.windowMs - now + 5);
        }
    }
}

module.exports = { RateLimiter, sleep };
