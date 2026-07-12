class QueueManager {
    constructor() {
        this.queue = [];
        this.isProcessing = false;
    }

    add(operation, data) {
        const item = {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
            operation,
            data,
            timestamp: Date.now(),
            status: 'pending'
        };
        this.queue.push(item);
        return item.id;
    }

    getQueueSize() {
        return this.queue.length;
    }

    getQueue() {
        return this.queue;
    }

    async processQueue(processCallback) {
        if (this.isProcessing || this.queue.length === 0) return;
        this.isProcessing = true;

        const currentBatch = [...this.queue];
        this.queue = []; // clear queue, failed ones will be re-added

        for (const item of currentBatch) {
            try {
                await processCallback(item);
            } catch (err) {
                // If it fails, add back to queue
                item.status = 'failed';
                item.error = err.message;
                this.queue.push(item);
            }
        }
        this.isProcessing = false;
    }
}

module.exports = new QueueManager();
